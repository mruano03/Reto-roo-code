import AppointmentRepository from '../repositories/AppointmentRepository.js';
import { asyncHandler } from '../middleware/errors.js';

const appointmentRepository = new AppointmentRepository();

// GET /api/v1/appointments
export const getAllAppointments = asyncHandler(async (req, res) => {
  const filters = {
    date: req.query.date,
    status: req.query.status,
    client_name: req.query.client_name
  };

  const pagination = {
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 20,
    sort: req.query.sort || 'date_asc'
  };

  const result = await appointmentRepository.findAll(filters, pagination);

  res.status(200).json({
    success: true,
    data: result.appointments,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages
    },
    message: 'Appointments retrieved successfully'
  });
});

// GET /api/v1/appointments/:id
export const getAppointmentById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const appointment = await appointmentRepository.findById(id);
  
  if (!appointment) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'RESOURCE_NOT_FOUND',
        message: 'Appointment not found',
        resource: {
          type: 'appointment',
          id
        }
      }
    });
  }

  res.status(200).json({
    success: true,
    data: appointment,
    message: 'Appointment retrieved successfully'
  });
});

// POST /api/v1/appointments
export const createAppointment = asyncHandler(async (req, res) => {
  const appointmentData = {
    client_name: req.body.client_name,
    client_email: req.body.client_email || null,
    client_phone: req.body.client_phone || null,
    date: req.body.date,
    time: req.body.time,
    service_type: req.body.service_type,
    notes: req.body.notes || null
  };

  const appointment = await appointmentRepository.create(appointmentData);

  res.status(201).json({
    success: true,
    data: appointment,
    message: 'Appointment created successfully'
  });
});

// PUT /api/v1/appointments/:id
export const updateAppointment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const updateData = {};
  
  // Only include provided fields
  if (req.body.client_name !== undefined) updateData.client_name = req.body.client_name;
  if (req.body.client_email !== undefined) updateData.client_email = req.body.client_email;
  if (req.body.client_phone !== undefined) updateData.client_phone = req.body.client_phone;
  if (req.body.date !== undefined) updateData.date = req.body.date;
  if (req.body.time !== undefined) updateData.time = req.body.time;
  if (req.body.service_type !== undefined) updateData.service_type = req.body.service_type;
  if (req.body.status !== undefined) updateData.status = req.body.status;
  if (req.body.notes !== undefined) updateData.notes = req.body.notes;

  const appointment = await appointmentRepository.update(id, updateData);

  res.status(200).json({
    success: true,
    data: appointment,
    message: 'Appointment updated successfully'
  });
});

// PATCH /api/v1/appointments/:id/status
export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const appointment = await appointmentRepository.updateStatus(id, status);

  res.status(200).json({
    success: true,
    data: {
      id: appointment.id,
      status: appointment.status,
      updated_at: appointment.updated_at
    },
    message: 'Appointment status updated successfully'
  });
});

// DELETE /api/v1/appointments/:id
export const deleteAppointment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  await appointmentRepository.delete(id);

  res.status(204).json({
    success: true,
    message: 'Appointment cancelled successfully'
  });
});

// GET /api/v1/appointments/availability
export const getAvailability = asyncHandler(async (req, res) => {
  const { date, duration = 30 } = req.query;

  const availability = await appointmentRepository.getAvailableSlots(date);

  res.status(200).json({
    success: true,
    data: availability,
    message: 'Availability retrieved successfully'
  });
});

// GET /api/v1/appointments/calendar/:year/:month
export const getCalendarView = asyncHandler(async (req, res) => {
  const { year, month } = req.params;

  const calendar = await appointmentRepository.getCalendarView(
    parseInt(year), 
    parseInt(month)
  );

  res.status(200).json({
    success: true,
    data: calendar,
    message: 'Calendar view retrieved successfully'
  });
});

// GET /api/v1/service-types
export const getServiceTypes = asyncHandler(async (req, res) => {
  const serviceTypes = await appointmentRepository.getServiceTypes();

  res.status(200).json({
    success: true,
    data: serviceTypes,
    message: 'Service types retrieved successfully'
  });
});

// GET /api/v1/appointments/stats
export const getAppointmentStats = asyncHandler(async (req, res) => {
  const { date } = req.query;
  
  // If no date provided, use today
  const targetDate = date || new Date().toISOString().split('T')[0];
  
  const filters = { date: targetDate };
  const result = await appointmentRepository.findAll(filters, { page: 1, limit: 100 });
  
  const stats = {
    date: targetDate,
    total: result.total,
    by_status: {
      pending: result.appointments.filter(apt => apt.status === 'pending').length,
      confirmed: result.appointments.filter(apt => apt.status === 'confirmed').length,
      completed: result.appointments.filter(apt => apt.status === 'completed').length,
      cancelled: result.appointments.filter(apt => apt.status === 'cancelled').length
    },
    by_service_type: {}
  };

  // Count by service type
  result.appointments.forEach(apt => {
    if (!stats.by_service_type[apt.service_type]) {
      stats.by_service_type[apt.service_type] = 0;
    }
    stats.by_service_type[apt.service_type]++;
  });

  res.status(200).json({
    success: true,
    data: stats,
    message: 'Appointment statistics retrieved successfully'
  });
});