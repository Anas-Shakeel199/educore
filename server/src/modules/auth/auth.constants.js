export const AUTH_MESSAGES = {
  REGISTER_SUCCESS: "Account created successfully",
  LOGIN_SUCCESS: "Logged in successfully",
  LOGOUT_SUCCESS: "Logged out successfully",

  USER_ALREADY_EXISTS: "An account with this email already exists",
  INVALID_CREDENTIALS: "Invalid email or password",
  ACCOUNT_INACTIVE: "Your account has been deactivated",
  PASSWORD_REQUIRED: "Password is required",

  UNAUTHORIZED: "Authentication required",
};

export const AUTH_COOKIE_NAMES = {
  ACCESS_TOKEN: "accessToken",
  REFRESH_TOKEN: "refreshToken",
};

export const AUTH_TOKEN_TYPES = {
  ACCESS: "access",
  REFRESH: "refresh",
};
    