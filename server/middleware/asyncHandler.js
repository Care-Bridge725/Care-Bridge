// Wrap async route handlers so we do not have to write try/catch in every controller.
export const asyncHandler = function (fn) {
  return function (req, res, next) {
    // Call the controller and send any error to Express error middleware.
    Promise.resolve(fn(req, res, next)).catch(function (error) {
      next(error);
    });
  };
};
