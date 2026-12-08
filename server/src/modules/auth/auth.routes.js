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

const router = Router();

router.post("/register", validate(registerSchema), register);

router.post("/login", validate(loginSchema), login);

router.post("/logout", logout);

router.get("/me", authenticate, getCurrentUser);

router.post("/refresh", refreshTokens);

router.post(
  "/forgot-password",
  validate(forgotPasswordSchema),
  forgotPasswordController,
);

router.post(
  "/reset-password",
  validate(resetPasswordSchema),
  resetPasswordController
);

export default router;
