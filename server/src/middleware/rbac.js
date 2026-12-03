const AppError = require('../utils/AppError');

/**
 * Restrict route access to users holding one of the permitted roles.
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }
  if (!roles.includes(req.user.role)) {
    return next(new AppError('Access denied. You do not have permission to perform this action.', 403));
  }
  next();
};

module.exports = authorize;
