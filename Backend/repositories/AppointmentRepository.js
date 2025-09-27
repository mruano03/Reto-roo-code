import { pgPool } from '../config/database.js';
import { ConflictError, NotFoundError, BusinessRuleError, ERROR_MESSAGES } from '../middleware/errors.js';
import { BUSINESS_HOURS, SLOT_DURATION, isValidStatusTransition } from '../middleware/validation.js';

export class AppointmentRepository {
  constructor() {
    this.db = pgPool;
  }

  async findAll(filters = {}, pagination = {}) {
    const { date, status, client_name, page = 1, limit = 20, sort = 'date_asc' } = { ...filters, ...pagination };
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT id, client_name, client_email, client_phone, date, time, 
             service_type, status, notes, created_at, updated_at
      FROM appointments 
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 0;

    if (date) {
      query += ` AND date = $${++paramCount}`;
      params.push(date);
    }
    
    if (status) {
      query += ` AND status = $${++paramCount}`;
      params.push(status);
    }
    
    if (client_name) {
      query += ` AND client_name ILIKE $${++paramCount}`;
      params.push(`%${client_name}%`);
    }

    // Add sorting
    const sortMap = {
      'date_asc': 'date ASC, time ASC',
      'date_desc': 'date DESC, time DESC',
      'created_asc': 'created_at ASC',
      'created_desc': 'created_at DESC'
    };
    
    query += ` ORDER BY ${sortMap[sort] || sortMap['date_asc']}`;
    query += ` LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    params.push(limit, offset);

    const result = await this.db.query(query, params);
    
    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) 
      FROM appointments 
      WHERE 1=1
    `;
    
    const countParams = [];
    let countParamCount = 0;

    if (date) {
      countQuery += ` AND date = $${++countParamCount}`;
      countParams.push(date);
    }
    
    if (status) {
      countQuery += ` AND status = $${++countParamCount}`;
      countParams.push(status);
    }
    
    if (client_name) {
      countQuery += ` AND client_name ILIKE $${++countParamCount}`;
      countParams.push(`%${client_name}%`);
    }

    const countResult = await this.db.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);
    
    return {
      appointments: result.rows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async findById(id) {
    const query = `
      SELECT id, client_name, client_email, client_phone, date, time,
             service_type, status, notes, created_at, updated_at
      FROM appointments 
      WHERE id = $1
    `;
    
    const result = await this.db.query(query, [id]);
    return result.rows[0] || null;
  }

  async create(appointmentData) {
    const {
      client_name, client_email, client_phone, date, time,
      service_type, notes
    } = appointmentData;

    // Check for time slot conflicts
    await this.checkTimeSlotAvailability(date, time);

    const query = `
      INSERT INTO appointments (client_name, client_email, client_phone, date, time, service_type, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    try {
      const result = await this.db.query(query, [
        client_name, client_email, client_phone, date, time, service_type, notes
      ]);

      return result.rows[0];
    } catch (error) {
      if (error.code === '23505') { // Unique constraint violation
        const conflictingAppointment = await this.findConflictingAppointment(date, time);
        const suggestions = await this.getSuggestedAlternatives(date, time);
        
        throw new ConflictError(ERROR_MESSAGES.SLOT_UNAVAILABLE, {
          conflicting_appointment: conflictingAppointment,
          suggested_alternatives: suggestions
        });
      }
      throw error;
    }
  }

  async update(id, updateData) {
    const appointment = await this.findById(id);
    if (!appointment) {
      throw new NotFoundError(ERROR_MESSAGES.APPOINTMENT_NOT_FOUND, { id });
    }

    // If date or time is being updated, check availability
    if ((updateData.date && updateData.date !== appointment.date) || 
        (updateData.time && updateData.time !== appointment.time)) {
      const newDate = updateData.date || appointment.date;
      const newTime = updateData.time || appointment.time;
      await this.checkTimeSlotAvailability(newDate, newTime, id);
    }

    // If status is being updated, validate transition
    if (updateData.status && updateData.status !== appointment.status) {
      if (!isValidStatusTransition(appointment.status, updateData.status)) {
        throw new BusinessRuleError(
          ERROR_MESSAGES.INVALID_STATUS_TRANSITION
            .replace('{current}', appointment.status)
            .replace('{requested}', updateData.status),
          {
            current_status: appointment.status,
            requested_status: updateData.status,
            valid_transitions: require('../middleware/validation.js').VALID_STATUS_TRANSITIONS[appointment.status]
          }
        );
      }
    }

    const fields = [];
    const values = [];
    let paramCount = 0;

    Object.entries(updateData).forEach(([key, value]) => {
      if (value !== undefined && key !== 'id') {
        fields.push(`${key} = $${++paramCount}`);
        values.push(value);
      }
    });

    if (fields.length === 0) {
      return appointment; // No changes
    }

    const query = `
      UPDATE appointments 
      SET ${fields.join(', ')}, updated_at = NOW()
      WHERE id = $${++paramCount}
      RETURNING *
    `;

    values.push(id);
    
    try {
      const result = await this.db.query(query, values);
      return result.rows[0];
    } catch (error) {
      if (error.code === '23505') { // Unique constraint violation
        const conflictingAppointment = await this.findConflictingAppointment(
          updateData.date || appointment.date, 
          updateData.time || appointment.time, 
          id
        );
        const suggestions = await this.getSuggestedAlternatives(
          updateData.date || appointment.date, 
          updateData.time || appointment.time
        );
        
        throw new ConflictError(ERROR_MESSAGES.SLOT_UNAVAILABLE, {
          conflicting_appointment: conflictingAppointment,
          suggested_alternatives: suggestions
        });
      }
      throw error;
    }
  }

  async updateStatus(id, status) {
    const appointment = await this.findById(id);
    if (!appointment) {
      throw new NotFoundError(ERROR_MESSAGES.APPOINTMENT_NOT_FOUND, { id });
    }

    if (!isValidStatusTransition(appointment.status, status)) {
      throw new BusinessRuleError(
        ERROR_MESSAGES.INVALID_STATUS_TRANSITION
          .replace('{current}', appointment.status)
          .replace('{requested}', status),
        {
          current_status: appointment.status,
          requested_status: status,
          valid_transitions: require('../middleware/validation.js').VALID_STATUS_TRANSITIONS[appointment.status]
        }
      );
    }

    const query = `
      UPDATE appointments 
      SET status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;

    const result = await this.db.query(query, [status, id]);
    return result.rows[0];
  }

  async delete(id) {
    const appointment = await this.findById(id);
    if (!appointment) {
      throw new NotFoundError(ERROR_MESSAGES.APPOINTMENT_NOT_FOUND, { id });
    }

    // Soft delete by setting status to cancelled
    const query = `
      UPDATE appointments 
      SET status = 'cancelled', updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;

    const result = await this.db.query(query, [id]);
    return result.rows[0];
  }

  async checkTimeSlotAvailability(date, time, excludeId = null) {
    const conflict = await this.findConflictingAppointment(date, time, excludeId);
    
    if (conflict) {
      const suggestions = await this.getSuggestedAlternatives(date, time);
      
      throw new ConflictError(ERROR_MESSAGES.SLOT_UNAVAILABLE, {
        conflicting_appointment: conflict,
        suggested_alternatives: suggestions
      });
    }
    
    return true;
  }

  async findConflictingAppointment(date, time, excludeId = null) {
    let query = `
      SELECT id, client_name, date, time, status
      FROM appointments 
      WHERE date = $1 AND time = $2 AND status != 'cancelled'
    `;
    
    const params = [date, time];
    
    if (excludeId) {
      query += ` AND id != $3`;
      params.push(excludeId);
    }

    const result = await this.db.query(query, params);
    return result.rows[0] || null;
  }

  async getAvailableSlots(date) {
    // Get booked slots for the date
    const query = `
      SELECT time 
      FROM appointments 
      WHERE date = $1 AND status != 'cancelled'
      ORDER BY time
    `;

    const result = await this.db.query(query, [date]);
    const bookedSlots = result.rows.map(row => row.time);

    // Generate all possible slots (9:00 AM to 5:00 PM, 30-min intervals)
    const allSlots = [];
    for (let hour = 9; hour < 17; hour++) {
      allSlots.push(`${hour.toString().padStart(2, '0')}:00:00`);
      if (hour < 16) { // Don't add 5:30 PM slot
        allSlots.push(`${hour.toString().padStart(2, '0')}:30:00`);
      }
    }

    // Filter out past slots if date is today
    const today = new Date();
    const appointmentDate = new Date(date);
    let availableSlots = allSlots;
    
    if (appointmentDate.toDateString() === today.toDateString()) {
      const currentTime = today.toTimeString().split(' ')[0];
      availableSlots = allSlots.filter(slot => slot > currentTime);
    }

    // Remove booked slots
    availableSlots = availableSlots.filter(slot => !bookedSlots.includes(slot));
    
    return {
      date,
      business_hours: BUSINESS_HOURS,
      slot_duration: SLOT_DURATION,
      available_slots: availableSlots,
      booked_slots: bookedSlots
    };
  }

  async getSuggestedAlternatives(requestedDate, requestedTime) {
    // Get available slots for the same day
    const sameDay = await this.getAvailableSlots(requestedDate);
    
    // Get next available day
    const nextDay = new Date(requestedDate);
    nextDay.setDate(nextDay.getDate() + 1);
    
    // Skip weekends
    while (nextDay.getDay() === 0 || nextDay.getDay() === 6) {
      nextDay.setDate(nextDay.getDate() + 1);
    }
    
    const nextDaySlots = await this.getAvailableSlots(nextDay.toISOString().split('T')[0]);
    
    return {
      same_day: sameDay.available_slots.slice(0, 3), // Show 3 alternatives same day
      next_available_day: {
        date: nextDay.toISOString().split('T')[0],
        slots: nextDaySlots.available_slots.slice(0, 3)
      }
    };
  }

  async getCalendarView(year, month) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    
    const query = `
      SELECT date, COUNT(*) as appointment_count,
             COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
             COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_count,
             COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count,
             COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_count
      FROM appointments 
      WHERE date BETWEEN $1 AND $2
      GROUP BY date
      ORDER BY date
    `;

    const result = await this.db.query(query, [
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    ]);

    return {
      year,
      month,
      days: result.rows
    };
  }

  async getServiceTypes() {
    const query = `
      SELECT id, name, duration_minutes, description, active
      FROM service_types 
      WHERE active = true
      ORDER BY name
    `;

    const result = await this.db.query(query);
    return result.rows;
  }
}

export default AppointmentRepository;