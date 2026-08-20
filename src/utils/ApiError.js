export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }

  static badRequest(msg, details) { return new ApiError(400, msg, details); }
  static unauthorized(msg = "Your session has expired. Please log in again.") { return new ApiError(401, msg); }
  static forbidden(msg = "You don't have permission to access this resource.") { return new ApiError(403, msg); }
  static notFound(msg = "The requested resource could not be found.") { return new ApiError(404, msg); }
  static conflict(msg = "This action conflicts with existing data.") { return new ApiError(409, msg); }
  static unprocessable(msg = "Some fields need your attention.", details) { return new ApiError(422, msg, details); }
}
