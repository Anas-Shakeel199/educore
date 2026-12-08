
import asyncHandler from "../../utils/asyncHandler.js";
import ApiResponse from "../../utils/ApiResponse.js";
import HTTP_STATUS from "../../constants/httpStatusCodes.js";

import { AUTH_MESSAGES } from "./auth.constants.js";
import {
  registerUser,
  loginUser,
  logoutUser,
  refreshUserTokens,
  forgotPassword,
  resetPassword,
} from "./auth.service.js";

import {
  accessCookieOptions,
  refreshCookieOptions,
} from "./auth.cookies.js";

const register = asyncHandler(async (req, res) => {
  const user = await registerUser(req.body);

  const userData = {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
  };

  const response = new ApiResponse(
    HTTP_STATUS.CREATED,
    userData,
    AUTH_MESSAGES.REGISTER_SUCCESS
  );

  return res
    .status(response.statusCode)
    .json(response);
});


const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await loginUser({
    ...req.body,
    userAgent: req.get("user-agent"),
    ipAddress: req.ip,
  });

  const userData = {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    isEmailVerified: user.isEmailVerified,
    lastLoginAt: new Date(),
  };

  const response = new ApiResponse(
    HTTP_STATUS.OK,
    userData,
    AUTH_MESSAGES.LOGIN_SUCCESS
  );

  return res
    .cookie("accessToken", accessToken, accessCookieOptions)
    .cookie("refreshToken", refreshToken, refreshCookieOptions)
    .status(response.statusCode)
    .json(response);
});


const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;

  await logoutUser(refreshToken);

  const response = new ApiResponse(
    HTTP_STATUS.OK,
    null,
    AUTH_MESSAGES.LOGOUT_SUCCESS
  );

  return res
    .clearCookie("accessToken", accessCookieOptions)
    .clearCookie("refreshToken", refreshCookieOptions)
    .status(response.statusCode)
    .json(response);
});


const getCurrentUser = asyncHandler(async (req, res) => {
  const userData = {
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
    avatar: req.user.avatar,
    isEmailVerified: req.user.isEmailVerified,
    lastLoginAt: req.user.lastLoginAt,
  };

  const response = new ApiResponse(
    HTTP_STATUS.OK,
    userData,
    "User profile retrieved successfully"
  );

  return res
    .status(response.statusCode)
    .json(response);
});


const refreshTokens = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;

  const { accessToken, refreshToken: newRefreshToken } =
    await refreshUserTokens(refreshToken);

  const response = new ApiResponse(
    HTTP_STATUS.OK,
    null,
    "Tokens refreshed successfully"
  );

  return res
    .cookie("accessToken", accessToken, accessCookieOptions)
    .cookie("refreshToken", newRefreshToken, refreshCookieOptions)
    .status(response.statusCode)
    .json(response);
});


const forgotPasswordController = asyncHandler(async (req, res) => {
  await forgotPassword(req.body.email);

  const response = new ApiResponse(
    HTTP_STATUS.OK,
    null,
    "If an account exists with this email, a password reset link has been sent."
  );

  return res
    .status(response.statusCode)
    .json(response);
});


const resetPasswordController = asyncHandler(async (req, res) => {
  await resetPassword(req.body);

  const response = new ApiResponse(
    HTTP_STATUS.OK,
    null,
    "Password has been reset successfully. Please log in with your new password."
  );

  return res
    .status(response.statusCode)
    .json(response);
});


export {
  register,
  login,
  logout,
  getCurrentUser,
  refreshTokens,
  forgotPasswordController,
  resetPasswordController,
};



