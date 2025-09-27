import { ERROR_MESSAGES } from '../config/constants.js';

// Custom Error Classes
export class AppointmentError extends Error {
  constructor(code, message, statusCode = 400, details = null) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    this.name = 'AppointmentError';
  }
}

export class ValidationError extends AppointmentError {
  constructor(message, details) {
    super('VALIDATION_ERROR', message, 400, details);
    this.name = 'ValidationError';
  }
}

export class ConflictError extends AppointmentError {
  constructor(message, details) {
    super('CONFLICT_ERROR', message, 409, details);
    this.name = 'ConflictError';
  }
}

export class BusinessRuleError extends AppointmentError {
  constructor(message, details) {
    super('BUSINESS_RULE_VIOLATION', message, 422, details);
    this.name = 'BusinessRuleError';
  }
}

export class NotFoundError extends AppointmentError {
  constructor(message, details) {
    super('RESOURCE_NOT_FOUND', message, 404, details);
    this.name = 'NotFoundError';
  }
}

// Format error for response
export const formatError = (err) => {
  // Handle known appointment errors
 if (err instanceof AppointmentError) {
    return {
      status: err.statusCode,
      error: {
        code: err.code,
        message: err.message,
        details: err.details
      }
    };
  }

  // Handle validation errors from express-validator
  if (err.name === 'ValidationError' || (err.errors && Array.isArray(err.errors))) {
    return {
      status: 400,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: err.errors || err.details
      }
    };
  }

  // Handle database errors
 if (err.code === '23505') { // PostgreSQL unique violation
    return {
      status: 409,
      error: {
        code: 'CONFLICT_ERROR',
        message: ERROR_MESSAGES.SLOT_UNAVAILABLE,
        details: {
          constraint: err.constraint
        }
      }
    };
  }

  // Handle other database errors
  if (err.code && err.code.startsWith('23')) {
    return {
      status: 400,
      error: {
        code: 'DATABASE_CONSTRAINT_ERROR',
        message: 'Database constraint violation',
        details: {
          constraint: err.constraint
        }
      }
    };
  }

  // Default to internal server error
 console.error('Unhandled error:', err);
  return {
    status: 500,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred. Please try again later.',
      request_id: `req_${Date.now()}`
    }
  };
};

// Global Error Handler Middleware
export const globalErrorHandler = (err, req, res, next) => {
  // Log error for debugging
  console.error(`[${new Date().toISOString()}] Error:`, {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    body: req.body,
    params: req.params,
    query: req.query
  });

  // Format and send error response
  const errorResponse = formatError(err);
  
  res.status(errorResponse.status).json({
    success: false,
    error: errorResponse.error
  });
};

// Async error wrapper
export const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};