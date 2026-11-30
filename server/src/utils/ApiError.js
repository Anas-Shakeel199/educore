
import HTTP_STATUS from "../constants/httpStatusCodes.js";
import ERROR_MESSAGES from "../constants/errorMessages.js";

class ApiError extends Error {
  constructor(
    statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    message = ERROR_MESSAGES.INTERNAL_SERVER_ERROR,
    errors = [],
    stack = ""
  ) {
    super(message);

    this.statusCode = statusCode;
    this.success = false;
    this.errors = errors;
    this.data = null;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export default ApiError;
