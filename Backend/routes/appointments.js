import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  getAllAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  updateAppointmentStatus,
  deleteAppointment,
  getAvailability,
  getCalendarView,
  getServiceTypes,
  getAppointmentStats
} from '../controllers/appointmentController.js';
import {
  validate,
  createAppointmentValidation,
  updateAppointmentValidation,
  updateStatusValidation,
  appointmentParamsValidation,
  queryValidation,
  availabilityValidation,
  calendarValidation
} from '../middleware/validation.js';

const router = express.Router();

// Rate limiting configuration
const createAppointmentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs for creating appointments
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many appointment creation requests. Please try again later.',
      retry_after: 900 // 15 minutes in seconds
    }
  }
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please try again later.',
      retry_after: 900
    }
  }
});

// Apply general rate limiting to all routes
router.use(generalLimiter);

// GET /api/v1/appointments - Get all appointments with filtering and pagination
router.get('/', 
  validate(queryValidation),
  getAllAppointments
);

// GET /api/v1/appointments/availability - Check available time slots
router.get('/availability',
  validate(availabilityValidation),
  getAvailability
);

// GET /api/v1/appointments/calendar/:year/:month - Get calendar view
router.get('/calendar/:year/:month',
  validate(calendarValidation),
  getCalendarView
);

// GET /api/v1/appointments/stats - Get appointment statistics
router.get('/stats',
  validate([]),
  getAppointmentStats
);

// GET /api/v1/appointments/:id - Get specific appointment
router.get('/:id',
  validate(appointmentParamsValidation),
  getAppointmentById
);

// POST /api/v1/appointments - Create new appointment
router.post('/',
  createAppointmentLimiter, // Apply stricter rate limiting for creation
  validate(createAppointmentValidation),
  createAppointment
);

// PUT /api/v1/appointments/:id - Update appointment
router.put('/:id',
  validate(updateAppointmentValidation),
  updateAppointment
);

// PATCH /api/v1/appointments/:id/status - Update appointment status only
router.patch('/:id/status',
  validate(updateStatusValidation),
  updateAppointmentStatus
);

// DELETE /api/v1/appointments/:id - Cancel appointment (soft delete)
router.delete('/:id',
  validate(appointmentParamsValidation),
  deleteAppointment
);

export default router;