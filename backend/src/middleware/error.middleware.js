import { ApiError } from '../utils/api-error.js';
import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, next) {
  logger.error({
    method: req.method,
    url: req.originalUrl,
    message: err.message,
    errors: err.errors,
  }, 'Operational / Request Error');

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors,
    });
  }

  // Mongoose duplicate key error (E11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'entry';
    return res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists`,
      errors: err.keyValue,
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error occurred',
    errors: process.env.NODE_ENV === 'development' ? [err.message] : [],
  });
}
