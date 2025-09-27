// config/constants.js
export const BUSINESS_CONSTANTS = {
  HOURS: {
    start: '09:00:00',
    end: '17:00:00',
    days: [1, 2, 3, 4, 5] // Lunes a Viernes (1=Lunes, 7=Domingo)
  },
  APPOINTMENT: {
    SLOT_DURATION: 30, // minutos
    MAX_ADVANCE_DAYS: 180, // 6 meses
    STATUSES: ['pending', 'confirmed', 'completed', 'cancelled'],
    SERVICE_TYPES: ['Consulta', 'Revisión', 'Evaluación']
  },
  VALIDATIONS: {
    MAX_NAME_LENGTH: 255,
    MAX_NOTES_LENGTH: 1000,
    MAX_PHONE_LENGTH: 20,
    EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    PHONE_REGEX: /^\+502\s?\d{4}-?\d{4}$/
  }
};

export const STATUS_TRANSITIONS = {
 'pending': ['confirmed', 'cancelled'],
  'confirmed': ['completed', 'cancelled'],
  'completed': [],
  'cancelled': []
};

export const ERROR_MESSAGES = {
  INVALID_DATE: 'Date must be a future weekday',
  INVALID_TIME: 'Time must be within business hours (9:00 AM - 5:00 PM)',
  INVALID_TIME_SLOT: 'Time must be in 30-minute intervals',
  SLOT_UNAVAILABLE: 'The selected time slot is already booked',
  INVALID_CLIENT_NAME: 'Client name must contain only letters, spaces, hyphens, and apostrophes',
  INVALID_EMAIL: 'Please provide a valid email address',
  INVALID_PHONE: 'Phone number must be in Guatemala format (+502 XXXX-XXXX)',
  INVALID_SERVICE_TYPE: 'Service type must be one of: Consulta, Revisión, Evaluación',
  INVALID_STATUS_TRANSITION: 'Cannot change status from {current} to {requested}',
  APPOINTMENT_NOT_FOUND: 'Appointment not found',
  APPOINTMENT_TOO_FAR: 'Cannot book appointments more than 6 months in advance'
};

export const SORT_OPTIONS = {
  'date_asc': 'date ASC, time ASC',
  'date_desc': 'date DESC, time DESC',
  'created_asc': 'created_at ASC',
  'created_desc': 'created_at DESC'
};