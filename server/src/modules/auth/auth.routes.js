import { Router } from "express";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "./auth.validation.js";

import validate from "../../middlewares/validate.middleware.js";
import authenticate from "../../middlewares/auth.middleware.js";

import {
  register,
  login,
  logout,
  getCurrentUser,
  refreshTokens,
  forgotPasswordController,
  resetPasswordController,
} from "./auth.controller.js";
import { forgotPasswordRateLimiter, loginRateLimiter, resetPasswordRateLimiter } from "../../middlewares/authRateLimit.middleware.js";

const router = Router();

router.post("/register", validate(registerSchema), register);

router.post("/login", loginRateLimiter, validate(loginSchema), login);

router.post("/logout", logout);

router.get("/me", authenticate, getCurrentUser);

router.post("/refresh", refreshTokens);

router.post(
  "/forgot-password",
  forgotPasswordRateLimiter,
  validate(forgotPasswordSchema),
  forgotPasswordController,
);

router.post(
  "/reset-password",
  resetPasswordRateLimiter,
  validate(resetPasswordSchema),
  resetPasswordController
);

export default router;
