
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import HTTP_STATUS from "../constants/httpStatusCodes.js";
import ERROR_MESSAGES from "../constants/errorMessages.js";

import { verifyAccessToken } from "../utils/jwt.js";

const authenticate = async (req, res, next) => {
  try {
    const accessToken = req.cookies?.accessToken;

    if (!accessToken) {
      throw new ApiError(
        HTTP_STATUS.UNAUTHORIZED,
        ERROR_MESSAGES.UNAUTHORIZED
      );
    }

    let decoded;

    try {
      decoded = verifyAccessToken(accessToken);
    } catch {
      throw new ApiError(
        HTTP_STATUS.UNAUTHORIZED,
        ERROR_MESSAGES.UNAUTHORIZED
      );
    }

    const user = await User.findById(decoded.sub)
      .select("+tokenVersion");

    if (!user) {
      throw new ApiError(
        HTTP_STATUS.UNAUTHORIZED,
        ERROR_MESSAGES.UNAUTHORIZED
      );
    }

    if (!user.isActive) {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        ERROR_MESSAGES.ACCOUNT_INACTIVE
      );
    }

    // Reject access tokens issued before token version changed
    if (decoded.tokenVersion !== user.tokenVersion) {
      throw new ApiError(
        HTTP_STATUS.UNAUTHORIZED,
        ERROR_MESSAGES.UNAUTHORIZED
      );
    }

    req.user = user;

    next();
  } catch (error) {
    next(error);
  }
};

export default authenticate;
