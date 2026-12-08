
import { rateLimit } from "express-rate-limit";

const createAuthRateLimiter = (limit, message) => {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,

    handler: (req, res) => {
      res.status(429).json({
        success: false,
        message,
      });
    },
  });
};

export const loginRateLimiter = createAuthRateLimiter(
  5,
  "Too many login attempts. Please try again after 15 minutes."
);

export const forgotPasswordRateLimiter = createAuthRateLimiter(
  3,
  "Too many password reset requests. Please try again after 15 minutes."
);

export const resetPasswordRateLimiter = createAuthRateLimiter(
  5,
  "Too many password reset attempts. Please try again after 15 minutes."
);
