El sistema debe manejar citas para un único profesional y debe cumplir con los siguientes
requisitos funcionales:
1. Modelo de Datos: Una tabla o entidad principal llamada Appointment (Cita) con
los siguientes campos:
○ id (Identificador único).
○ client_name (Nombre del cliente).
○ date (Fecha de la cita).
○ time (Hora de la cita).
○ service_type (Tipo de servicio, ej. "Consulta", "Revisión").
2. Validación Clave: El sistema debe prevenir que se cree una nueva cita si ya existe
una cita en la misma date y time (Gestión de Horarios Duplicados).
3. Tecnologías Base :
○ Backend: Node.js con Express.
○ Base de Datos: la base de datos que se creó en Supabase, (posgres).
○ Frontend: Nextjs