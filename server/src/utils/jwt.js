
import jwt from "jsonwebtoken";
import env from "../config/env.js";

const generateAccessToken = (userId, tokenVersion = 0) => {
  return jwt.sign(
    {
      sub: userId.toString(),
      type: "access",
      tokenVersion,
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    }
  );
};

const generateRefreshToken = (userId) => {
  return jwt.sign(
    {
      sub: userId.toString(),
      type: "refresh",
    },
    env.JWT_REFRESH_SECRET,
    {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    }
  );
};

const verifyAccessToken = (token) => {
  const decoded = jwt.verify(
    token,
    env.JWT_ACCESS_SECRET
  );

  if (decoded.type !== "access") {
    throw new Error("Invalid access token");
  }

  return decoded;
};

const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(
    token,
    env.JWT_REFRESH_SECRET
  );

  if (decoded.type !== "refresh") {
    throw new Error("Invalid refresh token");
  }

  return decoded;
};

export {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
