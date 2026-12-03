const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Collect express-validator errors and forward a 400 AppError if any exist.
 */
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const formatted = result.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));
    return next(new AppError('Validation failed', 400, formatted));
  }
  next();
};

module.exports = validate;
