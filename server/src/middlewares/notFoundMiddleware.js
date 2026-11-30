import HTTP_STATUS from "../constants/httpStatusCodes.js";
import ERROR_MESSAGES from "../constants/errorMessages.js";

const notFoundMiddleware = (req, res, next) => {
  res.status(HTTP_STATUS.NOT_FOUND).json({
    success: false,
    message: ERROR_MESSAGES.ROUTE_NOT_FOUND,
    errors: [],
  });
};

export default notFoundMiddleware;
