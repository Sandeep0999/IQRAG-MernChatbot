import multer from 'multer';

/**
 * Custom operational error class for clean HTTP error responses.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

/**
 * Fallback middleware for unmatched API routes.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Centralized Express error-handling middleware.
 * Maps known Multer, Mongoose, JWT, and operational errors to safe HTTP responses
 * without leaking stack traces or sensitive configuration details.
 */
export function errorHandler(err, _req, res, _next) {
  // Log server-side details for debugging without exposing them to the client
  if (process.env.NODE_ENV !== 'test') {
    console.error('[Error]', err.message);
  }

  // Multer file upload errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = Number(process.env.MAX_FILE_SIZE_MB) || 100;
      return res.status(413).json({
        success: false,
        message: `File size exceeds the maximum allowed limit of ${maxMb} MB.`,
      });
    }

    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Only one PDF file may be uploaded per request using the "file" field.',
      });
    }

    return res.status(400).json({
      success: false,
      message: err.message || 'File upload error.',
    });
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request payload.',
    });
  }

  // Invalid MongoDB ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'resource'} ID format.`,
    });
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join('. ') || 'Validation failed.',
    });
  }

  // MongoDB duplicate unique field error
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists.',
    });
  }

  // JWT errors
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Your session has expired. Please log in again.',
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token.',
    });
  }

  // Operational AppError thrown by controllers or services
  if (err.isOperational && err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // Generic fallback without exposing internal stack trace
  return res.status(500).json({
    success: false,
    message: 'Internal server error. Please try again later.',
  });
}
