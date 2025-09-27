# Appointment Management System

A comprehensive RESTful API for managing professional appointments with Supabase PostgreSQL integration.

## 🚀 Features

- **RESTful API**: Full CRUD operations for appointment management
- **Business Logic**: 30-minute time slots, Monday-Friday 9AM-5PM
- **Validation**: Comprehensive input validation with Guatemala-specific formats
- **Status Management**: Appointment status tracking (pending, confirmed, completed, cancelled)
- **Availability Checking**: Real-time slot availability
- **Rate Limiting**: Protection against API abuse
- **Error Handling**: Comprehensive error responses with suggestions

## 🛠️ Tech Stack

- **Backend**: Node.js + Express
- **Database**: PostgreSQL (Supabase)
- **Frontend**: Ready for Next.js integration
- **Authentication**: Supabase Auth (ready to implement)

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL (or Supabase account)
- npm or yarn

## 🚀 Getting Started

### 1. Clone and Install Dependencies

```bash
git clone <your-repo-url>
cd appointment-management-backend
npm install
```

### 2. Environment Configuration

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Update the `.env` file with your Supabase credentials:

```env
# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Database Configuration
DATABASE_URL=postgresql://postgres:[password]@db.[project].supabase.co:5432/postgres

# Server Configuration
PORT=3000
NODE_ENV=development
```

### 3. Database Setup

Run the database migrations:

```bash
npm run migrate
```

Optionally, seed the database with sample data:

```bash
npm run seed
```

### 4. Start the Server

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

## 📡 API Endpoints

### Base URL: `/api/v1`

#### Appointments

- `GET /appointments` - Get all appointments with filtering
- `GET /appointments/:id` - Get specific appointment
- `POST /appointments` - Create new appointment
- `PUT /appointments/:id` - Update appointment
- `PATCH /appointments/:id/status` - Update appointment status
- `DELETE /appointments/:id` - Cancel appointment
- `GET /appointments/availability` - Check available slots
- `GET /appointments/calendar/:year/:month` - Calendar view
- `GET /appointments/stats` - Appointment statistics

#### Service Types

- `GET /service-types` - Get available service types

### Example Requests

#### Create an Appointment

```bash
curl -X POST http://localhost:3000/api/v1/appointments \
  -H "Content-Type: application/json" \
  -d '{
    "client_name": "María García",
    "client_email": "maria@example.com",
    "client_phone": "+502 1234-5678",
    "date": "2024-01-15",
    "time": "10:00:00",
    "service_type": "Consulta",
    "notes": "Consulta inicial"
 }'
```

#### Check Availability

```bash
curl "http://localhost:3000/api/v1/appointments/availability?date=2024-01-15"
```

#### Update Appointment Status

```bash
curl -X PATCH http://localhost:3000/api/v1/appointments/{id}/status \
  -H "Content-Type: application/json" \
  -d '{"status": "confirmed"}'
```

## 📋 Validation Rules

### Business Hours
- Monday to Friday: 9:00 AM - 5:00 PM
- 30-minute time slots only (9:00, 9:30, 10:00, etc.)

### Appointment Constraints
- No duplicate time slots
- Future dates only (up to 6 months in advance)
- Guatemala phone format: `+502 XXXX-XXXX`

### Service Types
- "Consulta" - General consultation
- "Revisión" - Follow-up review
- "Evaluación" - Initial evaluation

## 🛡️ Security Features

- Rate limiting (100 requests/15min per IP)
- Input validation and sanitization
- Helmet.js security headers
- CORS configured for specific origins
- SQL injection prevention

## 📊 Response Format

### Success Response
```json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully"
}
```

### Error Response
```json
{
  "success": false,
 "error": {
    "code": "ERROR_CODE",
    "message": "Error description",
    "details": []
  }
}
```

## 🧪 Testing

Run the integration tests:

```bash
node test/integration-test.js
```

## 🚢 Deployment

### Environment Variables for Production

```env
NODE_ENV=production
PORT=3000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
DATABASE_URL=your-postgres-connection-string
```

## 📄 API Documentation

The API follows REST principles with consistent response formats and comprehensive error handling. All endpoints include validation and business logic enforcement.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support, please open an issue in the repository.

---

Built with ❤️ for efficient appointment management.