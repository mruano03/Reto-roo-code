import { body, param, query, validationResult } from 'express-validator';
import { ValidationError, BusinessRuleError, ERROR_MESSAGES } from './errors.js';
import { BUSINESS_CONSTANTS, STATUS_TRANSITIONS, SORT_OPTIONS } from '../config/constants.js';

// Helper functions using centralized constants
export const isWeekday = (date) => {
  const dayOfWeek = new Date(date).getDay();
  return BUSINESS_CONSTANTS.HOURS.days.includes(dayOfWeek === 0 ? 7 : dayOfWeek);
};

export const isBusinessHours = (time) => {
  return time >= BUSINESS_CONSTANTS.HOURS.start && time < BUSINESS_CONSTANTS.HOURS.end;
};

export const isThirtyMinuteInterval = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return minutes === 0 || minutes === 30;
};

export const isFutureDate = (date) => {
 const today = new Date();
  const appointmentDate = new Date(date);
  today.setHours(0, 0, 0, 0);
  appointmentDate.setHours(0, 0, 0, 0);
  return appointmentDate > today;
};

export const isWithinAdvanceLimit = (date) => {
  const today = new Date();
  const appointmentDate = new Date(date);
  const diffTime = appointmentDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays <= BUSINESS_CONSTANTS.APPOINTMENT.MAX_ADVANCE_DAYS;
};

export const isValidStatusTransition = (currentStatus, newStatus) => {
  return STATUS_TRANSITIONS[currentStatus]?.includes(newStatus) || false;
};

// Custom validators
export const validateAppointmentDate = (value) => {
  if (!isFutureDate(value)) {
    throw new Error(ERROR_MESSAGES.INVALID_DATE);
  }
  if (!isWeekday(value)) {
    throw new Error(ERROR_MESSAGES.INVALID_DATE);
  }
  if (!isWithinAdvanceLimit(value)) {
    throw new Error(ERROR_MESSAGES.APPOINTMENT_TOO_FAR);
  }
 return true;
};

export const validateAppointmentTime = (value) => {
  if (!isBusinessHours(value)) {
    throw new Error(ERROR_MESSAGES.INVALID_TIME);
  }
  if (!isThirtyMinuteInterval(value)) {
    throw new Error(ERROR_MESSAGES.INVALID_TIME_SLOT);
  }
  return true;
};

// Validation rules
export const createAppointmentValidation = [
  body('client_name')
    .trim()
    .isLength({ min: 2, max: BUSINESS_CONSTANTS.VALIDATIONS.MAX_NAME_LENGTH })
    .withMessage(`Client name must be between 2 and ${BUSINESS_CONSTANTS.VALIDATIONS.MAX_NAME_LENGTH} characters`)
    .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\-']+$/)
    .withMessage(ERROR_MESSAGES.INVALID_CLIENT_NAME),

  body('client_email')
    .optional()
    .isEmail()
    .withMessage(ERROR_MESSAGES.INVALID_EMAIL)
    .normalizeEmail(),

  body('client_phone')
    .optional()
    .matches(BUSINESS_CONSTANTS.VALIDATIONS.PHONE_REGEX)
    .withMessage(ERROR_MESSAGES.INVALID_PHONE),

  body('date')
    .isISO8601({ strict: true })
    .withMessage('Date must be in YYYY-MM-DD format')
    .custom(validateAppointmentDate),

  body('time')
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/)
    .withMessage('Time must be in HH:MM:SS format')
    .custom(validateAppointmentTime),

  body('service_type')
    .isIn(BUSINESS_CONSTANTS.APPOINTMENT.SERVICE_TYPES)
    .withMessage(ERROR_MESSAGES.INVALID_SERVICE_TYPE),

  body('notes')
    .optional()
    .isLength({ max: BUSINESS_CONSTANTS.VALIDATIONS.MAX_NOTES_LENGTH })
    .withMessage(`Notes cannot exceed ${BUSINESS_CONSTANTS.VALIDATIONS.MAX_NOTES_LENGTH} characters`)
    .trim()
];

export const updateAppointmentValidation = [
  param('id')
    .isUUID()
    .withMessage('Invalid appointment ID format'),

  body('client_name')
    .optional()
    .trim()
    .isLength({ min: 2, max: BUSINESS_CONSTANTS.VALIDATIONS.MAX_NAME_LENGTH })
    .withMessage(`Client name must be between 2 and ${BUSINESS_CONSTANTS.VALIDATIONS.MAX_NAME_LENGTH} characters`)
    .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\-']+$/)
    .withMessage(ERROR_MESSAGES.INVALID_CLIENT_NAME),

  body('client_email')
    .optional()
    .isEmail()
    .withMessage(ERROR_MESSAGES.INVALID_EMAIL)
    .normalizeEmail(),

  body('client_phone')
    .optional()
    .matches(BUSINESS_CONSTANTS.VALIDATIONS.PHONE_REGEX)
    .withMessage(ERROR_MESSAGES.INVALID_PHONE),

  body('date')
    .optional()
    .isISO8601({ strict: true })
    .withMessage('Date must be in YYYY-MM-DD format')
    .custom(validateAppointmentDate),

  body('time')
    .optional()
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/)
    .withMessage('Time must be in HH:MM:SS format')
    .custom(validateAppointmentTime),

  body('service_type')
    .optional()
    .isIn(BUSINESS_CONSTANTS.APPOINTMENT.SERVICE_TYPES)
    .withMessage(ERROR_MESSAGES.INVALID_SERVICE_TYPE),

  body('notes')
    .optional()
    .isLength({ max: BUSINESS_CONSTANTS.VALIDATIONS.MAX_NOTES_LENGTH })
    .withMessage(`Notes cannot exceed ${BUSINESS_CONSTANTS.VALIDATIONS.MAX_NOTES_LENGTH} characters`)
    .trim()
];

export const updateStatusValidation = [
  param('id')
    .isUUID()
    .withMessage('Invalid appointment ID format'),

  body('status')
    .isIn(BUSINESS_CONSTANTS.APPOINTMENT.STATUSES)
    .withMessage('Invalid status. Must be one of: pending, confirmed, completed, cancelled')
];

export const appointmentParamsValidation = [
  param('id')
    .isUUID()
    .withMessage('Invalid appointment ID format')
];

export const queryValidation = [
  query('date')
    .optional()
    .isISO8601({ strict: true })
    .withMessage('Date must be in YYYY-MM-DD format'),

  query('status')
    .optional()
    .isIn(BUSINESS_CONSTANTS.APPOINTMENT.STATUSES)
    .withMessage('Invalid status filter'),

  query('client_name')
    .optional()
    .trim()
    .isLength({ min: 1, max: BUSINESS_CONSTANTS.VALIDATIONS.MAX_NAME_LENGTH })
    .withMessage(`Client name filter must be between 1 and ${BUSINESS_CONSTANTS.VALIDATIONS.MAX_NAME_LENGTH} characters`),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),

  query('sort')
    .optional()
    .isIn(Object.keys(SORT_OPTIONS))
    .withMessage('Invalid sort option')
];

export const availabilityValidation = [
  query('date')
    .isISO8601({ strict: true })
    .withMessage('Date must be in YYYY-MM-DD format')
    .custom((value) => {
      if (!isWeekday(value)) {
        throw new Error('Date must be a weekday');
      }
      return true;
    }),

  query('duration')
    .optional()
    .isInt({ min: 15, max: 120 })
    .withMessage('Duration must be between 15 and 120 minutes')
    .toInt()
];

export const calendarValidation = [
  param('year')
    .isInt({ min: 2024, max: 2030 })
    .withMessage('Year must be between 2024 and 2030')
    .toInt(),

  param('month')
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12')
    .toInt()
];

// Validation result handler
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.path || error.param,
      value: error.value,
      message: error.msg
    }));

    throw new ValidationError('Invalid input data', formattedErrors);
  }
  
  next();
};

// Middleware to check validation results
export const validate = (validations) => {
  return [
    ...validations,
    handleValidationErrors
  ];
};