
import HTTP_STATUS from "../constants/httpStatusCodes.js";
import ERROR_MESSAGES from "../constants/errorMessages.js";

const errorMiddleware = (err, req, res, next) => {
  let statusCode = err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let message = err.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR;

  // Hide unexpected internal errors in production
  if (
    statusCode >= HTTP_STATUS.INTERNAL_SERVER_ERROR &&
    process.env.NODE_ENV === "production"
  ) {
    message = ERROR_MESSAGES.INTERNAL_SERVER_ERROR;
  }

  const response = {
    success: false,
    message,
    errors: err.errors || [],
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
    }),
  };

  res.status(statusCode).json(response);
};

export default errorMiddleware;
