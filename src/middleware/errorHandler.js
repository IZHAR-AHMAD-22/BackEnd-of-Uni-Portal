import { ApiError } from "../utils/ApiError.js";

const FALLBACK_MESSAGES = {
  400: "The request could not be understood. Please check the information you provided.",
  401: "Your session has expired. Please log in again.",
  403: "You don't have permission to access this resource.",
  404: "The requested resource could not be found.",
  409: "This action conflicts with existing data.",
  422: "Some fields need your attention.",
  429: "Too many requests. Please wait a moment and try again.",
  500: "Something went wrong on our end. Please try again later.",
};

export function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`No route matches ${req.method} ${req.originalUrl}`));
}

// Centralized error responder. Every route funnels failures here via
// asyncHandler or next(err), so the response shape is always consistent:
// { message, status, details? }
export function errorHandler(err, req, res, _next) {
  let status = err.status || 500;
  let message = err.message || FALLBACK_MESSAGES[status] || FALLBACK_MESSAGES[500];

  // Mongoose validation errors → 422
  if (err.name === "ValidationError") {
    status = 422;
    message = FALLBACK_MESSAGES[422];
  }
  // Mongoose duplicate key → 409
  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0];
    message = field ? `An account with this ${field} already exists.` : FALLBACK_MESSAGES[409];
  }
  // Malformed ObjectId → 404
  if (err.name === "CastError") {
    status = 404;
    message = FALLBACK_MESSAGES[404];
  }
  // JWT errors → 401
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = FALLBACK_MESSAGES[401];
  }

  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({
    message,
    status,
    ...(err.details ? { details: err.details } : {}),
  });
}
