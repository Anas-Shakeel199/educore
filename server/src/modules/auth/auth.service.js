import Session from "../../models/session.model.js";
import bcrypt from "bcrypt";

import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";
import HTTP_STATUS from "../../constants/httpStatusCodes.js";
import { AUTH_MESSAGES } from "./auth.constants.js";
import hashToken from "../../utils/tokenHash.js";

import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../../utils/jwt.js";
import generatePasswordResetToken from "../../utils/passwordResetToken.js";
import env from "../../config/env.js";
import sendEmail from "../../services/emailService.js";

const SALT_ROUNDS = 12;

const registerUser = async ({ name, email, password }) => {
  // 1. Enforce bcrypt's 72-byte password limit
  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Password is too long");
  }

  // 2. Check whether email already exists
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ApiError(HTTP_STATUS.CONFLICT, AUTH_MESSAGES.USER_ALREADY_EXISTS);
  }

  // 3. Hash password
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    // 4. Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    // 5. Return user without password
    return user.toObject({
      transform: (doc, ret) => {
        delete ret.password;
        return ret;
      },
    });
  } catch (error) {
    // Handle duplicate email race condition
    if (error.code === 11000) {
      throw new ApiError(
        HTTP_STATUS.CONFLICT,
        AUTH_MESSAGES.USER_ALREADY_EXISTS,
      );
    }

    throw error;
  }
};


const loginUser = async ({
  email,
  password,
  userAgent,
  ipAddress,
}) => {
  // 1. Find user and include hidden fields
  const user = await User.findOne({ email })
    .select("+password +tokenVersion");

  if (!user || !user.password) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      AUTH_MESSAGES.INVALID_CREDENTIALS
    );
  }

  // 2. Verify password
  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      AUTH_MESSAGES.INVALID_CREDENTIALS
    );
  }

  // 3. Check account status
  if (!user.isActive) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      AUTH_MESSAGES.ACCOUNT_INACTIVE
    );
  }

  // 4. Generate JWT tokens
  const accessToken = generateAccessToken(
    user._id,
    user.tokenVersion
  );

  const refreshToken = generateRefreshToken(user._id);

  // 5. Hash refresh token
  const refreshTokenHash = hashToken(refreshToken);

  // 6. Create session
  await Session.create({
    user: user._id,
    refreshTokenHash,
    userAgent: userAgent || "",
    ipAddress: ipAddress || "",
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  // 7. Update last login
  await User.updateOne(
    { _id: user._id },
    { $set: { lastLoginAt: new Date() } }
  );

  // 8. Return user and tokens
  return {
    user,
    accessToken,
    refreshToken,
  };
};



const logoutUser = async (refreshToken) => {
  if (!refreshToken) {
    return;
  }

  const refreshTokenHash = hashToken(refreshToken);

  await Session.deleteOne({ refreshTokenHash });
};


const refreshUserTokens = async (refreshToken) => {
  if (!refreshToken) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      AUTH_MESSAGES.UNAUTHORIZED
    );
  }

  let decoded;

  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      AUTH_MESSAGES.UNAUTHORIZED
    );
  }

  const userId = decoded.sub;
  const oldTokenHash = hashToken(refreshToken);

  // Find the session containing the current token
  const session = await Session.findOne({
    user: userId,
    refreshTokenHash: oldTokenHash,
  });

  // Check whether this token was already used
  if (!session) {
    const reusedSession = await Session.findOne({
      user: userId,
      usedRefreshTokenHashes: oldTokenHash,
    });

    if (reusedSession) {
      await Session.updateOne(
        { _id: reusedSession._id, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }

    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      AUTH_MESSAGES.UNAUTHORIZED
    );
  }

  // Check session validity
  if (
    session.revokedAt ||
    session.expiresAt <= new Date()
  ) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      AUTH_MESSAGES.UNAUTHORIZED
    );
  }

  // Check user status
 const user = await User.findById(userId)
  .select("+tokenVersion");

  if (!user || !user.isActive) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      AUTH_MESSAGES.UNAUTHORIZED
    );
  }

  // Generate new tokens
  const newAccessToken = generateAccessToken(
  user._id,
  user.tokenVersion
);
  const newRefreshToken = generateRefreshToken(user._id);

  const newTokenHash = hashToken(newRefreshToken);

  // Atomically rotate the refresh token
  const updatedSession = await Session.findOneAndUpdate(
    {
      _id: session._id,
      refreshTokenHash: oldTokenHash,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        refreshTokenHash: newTokenHash,
        lastUsedAt: new Date(),
      },
      $addToSet: {
        usedRefreshTokenHashes: oldTokenHash,
      },
    },
    { new: true }
  );

 
if (!updatedSession) {
  const reusedSession = await Session.findOne({
    _id: session._id,
    usedRefreshTokenHashes: oldTokenHash,
  });

  if (reusedSession) {
    await Session.updateOne(
      {
        _id: reusedSession._id,
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      }
    );
  }

  throw new ApiError(
    HTTP_STATUS.UNAUTHORIZED,
    AUTH_MESSAGES.UNAUTHORIZED
  );
}


  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};


const forgotPassword = async (email) => {
  const user = await User.findOne({ email });

  // Generic response: account existence reveal nahi karni.
  if (!user || user.authProvider !== "local") {
    return;
  }

  const { resetToken, resetTokenHash } =
    generatePasswordResetToken();

  const resetExpiresAt = new Date(
    Date.now() + 15 * 60 * 1000
  );

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        passwordResetTokenHash: resetTokenHash,
        passwordResetExpiresAt: resetExpiresAt,
      },
    }
  );

  const resetUrl =
    `${env.CLIENT_URL}/reset-password?token=${resetToken}`;

  try {
    await sendEmail({
      to: user.email,
      subject: "EduCore - Password Reset",
      html: `
        <h2>Password Reset Request</h2>
        <p>You requested to reset your EduCore password.</p>
        <p>Click the link below to create a new password:</p>
        <a href="${resetUrl}">Reset Password</a>
        <p>This link will expire in 15 minutes.</p>
        <p>If you did not request this, please ignore this email.</p>
      `,
    });
  } catch (error) {
    await User.updateOne(
      { _id: user._id },
      {
        $unset: {
          passwordResetTokenHash: 1,
          passwordResetExpiresAt: 1,
        },
      }
    );

    throw error;
  }
};



const resetPassword = async ({ token, password }) => {
  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      "Password is too long"
    );
  }

  const resetTokenHash = hashToken(token);

  const hashedPassword = await bcrypt.hash(
    password,
    SALT_ROUNDS
  );

  const user = await User.findOneAndUpdate(
    {
      passwordResetTokenHash: resetTokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
      authProvider: "local",
    },
    {
      $set: {
        password: hashedPassword,
      },
      $unset: {
        passwordResetTokenHash: 1,
        passwordResetExpiresAt: 1,
      },
      $inc: {
        tokenVersion: 1,
      },
    },
    { new: true }
  );

  if (!user) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      "Invalid or expired password reset token"
    );
  }

  await Session.updateMany(
    {
      user: user._id,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    }
  );

  return true;
};





export {
  registerUser,
  loginUser,
  logoutUser,
  refreshUserTokens,
  forgotPassword,
  resetPassword,
};

