# API Test Examples

Here are practical examples to test the Appointment Management API endpoints:

## 🔧 Setup

First, make sure your server is running:
```bash
npm run dev
```

The API will be available at: `http://localhost:3000/api/v1`

## 🧪 API Endpoint Tests

### 1. Health Check
```bash
curl -X GET http://localhost:3000/health
```

Expected Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-10T10:00:00.000Z",
  "version": "1.0.0",
  "environment": "development",
  "database": "connected"
}
```

### 2. Get Service Types
```bash
curl -X GET http://localhost:3000/api/v1/service-types
```

### 3. Check Availability for a Date
```bash
curl -X GET "http://localhost:3000/api/v1/appointments/availability?date=2024-01-15"
```

### 4. Create an Appointment
```bash
curl -X POST http://localhost:3000/api/v1/appointments \
  -H "Content-Type: application/json" \
  -d '{
    "client_name": "María García",
    "client_email": "maria.garcia@example.com",
    "client_phone": "+502 1234-5678",
    "date": "2024-01-15",
    "time": "10:00:00",
    "service_type": "Consulta",
    "notes": "Primera consulta"
  }'
```

### 5. Get All Appointments
```bash
curl -X GET "http://localhost:3000/api/v1/appointments?page=1&limit=10"
```

### 6. Get Appointments with Filters
```bash
curl -X GET "http://localhost:3000/api/v1/appointments?status=confirmed&date=2024-01-15"
```

### 7. Get Specific Appointment
```bash
curl -X GET http://localhost:3000/api/v1/appointments/{appointment-id}
```

### 8. Update an Appointment
```bash
curl -X PUT http://localhost:3000/api/v1/appointments/{appointment-id} \
  -H "Content-Type: application/json" \
  -d '{
    "client_name": "María García López",
    "notes": "Actualizado: Primera consulta importante"
  }'
```

### 9. Update Appointment Status
```bash
curl -X PATCH http://localhost:3000/api/v1/appointments/{appointment-id}/status \
  -H "Content-Type: application/json" \
 -d '{
    "status": "confirmed"
  }'
```

### 10. Cancel an Appointment
```bash
curl -X DELETE http://localhost:3000/api/v1/appointments/{appointment-id}
```

### 11. Get Calendar View
```bash
curl -X GET http://localhost:3000/api/v1/appointments/calendar/2024/1
```

### 12. Get Appointment Statistics
```bash
curl -X GET "http://localhost:3000/api/v1/appointments/stats?date=2024-01-15"
```

## 🚨 Error Response Examples

### Time Slot Conflict
```bash
curl -X POST http://localhost:3000/api/v1/appointments \
  -H "Content-Type: application/json" \
  -d '{
    "client_name": "Test Client",
    "date": "2024-01-15",
    "time": "10:00:00",  // Already booked
    "service_type": "Consulta"
  }'
```

Response:
```json
{
  "success": false,
  "error": {
    "code": "CONFLICT_ERROR",
    "message": "The selected time slot is already booked",
    "details": {
      "conflicting_appointment": {
        "id": "existing-appointment-id",
        "client_name": "Existing Client",
        "date": "2024-01-15",
        "time": "10:00:00"
      },
      "suggested_alternatives": {
        "same_day": ["09:30:00", "10:30:00", "11:00:00"],
        "next_available_day": {
          "date": "2024-01-16",
          "slots": ["09:00:00", "09:30:00", "10:00:00"]
        }
      }
    }
  }
}
```

### Validation Error
```bash
curl -X POST http://localhost:3000/api/v1/appointments \
  -H "Content-Type: application/json" \
  -d '{
    "client_name": "123",  // Invalid - only numbers
    "date": "2023-01-01",  // Past date
    "time": "08:0:00",    // Outside business hours
    "service_type": "Invalid Service"
  }'
```

Response:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      {
        "field": "client_name",
        "value": "123",
        "message": "Client name must contain only letters, spaces, hyphens, and apostrophes"
      },
      {
        "field": "date",
        "value": "2023-01-01",
        "message": "Date must be a future weekday"
      },
      {
        "field": "time", 
        "value": "08:00:00",
        "message": "Time must be within business hours (9:00 AM - 5:00 PM)"
      },
      {
        "field": "service_type",
        "value": "Invalid Service",
        "message": "Service type must be one of: Consulta, Revisión, Evaluación"
      }
    ]
  }
}
```

## 📋 Testing Checklist

- [ ] Health check endpoint works
- [ ] Service types endpoint returns data
- [ ] Availability endpoint works with valid dates
- [ ] Appointment creation with valid data
- [ ] Appointment creation fails with invalid data
- [ ] Appointment creation fails with duplicate time slots
- [ ] Appointment retrieval works
- [ ] Appointment filtering works
- [ ] Appointment updates work
- [ ] Status updates follow business rules
- [ ] Appointment cancellation works
- [ ] Calendar view returns data
- [ ] Statistics endpoint works

## 🧠 Business Logic Verification

### Time Slot Validation
- [ ] Only 30-minute intervals allowed (9:00, 9:30, 10:00, etc.)
- [ ] Business hours enforcement (9:00 AM - 5:00 PM)
- [ ] Weekday-only enforcement
- [ ] No past date bookings
- [ ] No bookings more than 6 months in advance

### Status Transitions
- [ ] pending → confirmed ✓
- [ ] pending → cancelled ✓
- [ ] confirmed → completed ✓
- [ ] confirmed → cancelled ✓
- [ ] completed → (no transitions) ✓
- [ ] cancelled → (no transitions) ✓

### Duplicate Prevention
- [ ] Same date and time cannot be booked twice
- [ ] Alternative suggestions provided on conflict
- [ ] Cancelled appointments don't block slots

## 🚀 Production Deployment Notes

1. Update CORS origins in `app.js` for production
2. Set `NODE_ENV=production` in environment
3. Configure proper logging for production
4. Set up SSL for production environment
5. Configure proper error reporting