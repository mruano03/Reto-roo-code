import { pgPool } from '../config/database.js';

const sampleAppointments = [
  {
    client_name: 'María García',
    client_email: 'maria.garcia@email.com',
    client_phone: '+502 1234-5678',
    date: '2024-01-15',
    time: '09:00:00',
    service_type: 'Consulta',
    status: 'confirmed',
    notes: 'Primera consulta - evaluación inicial'
  },
  {
    client_name: 'Carlos López',
    client_email: 'carlos.lopez@email.com',
    client_phone: '+502 2345-6789',
    date: '2024-01-15',
    time: '10:30:00',
    service_type: 'Revisión',
    status: 'pending',
    notes: 'Revisión de seguimiento mensual'
  },
  {
    client_name: 'Ana Rodríguez',
    client_email: 'ana.rodriguez@email.com',
    client_phone: '+502 3456-7890',
    date: '2024-01-16',
    time: '14:00:00',
    service_type: 'Evaluación',
    status: 'confirmed',
    notes: 'Evaluación completa'
  },
  {
    client_name: 'José Martínez',
    client_email: null,
    client_phone: '+502 4567-8901',
    date: '2024-01-17',
    time: '11:00:00',
    service_type: 'Consulta',
    status: 'completed',
    notes: null
  },
  {
    client_name: 'Laura Hernández',
    client_email: 'laura.hernandez@email.com',
    client_phone: null,
    date: '2024-01-18',
    time: '15:30:00',
    service_type: 'Revisión',
    status: 'cancelled',
    notes: 'Cancelada por el cliente'
  }
];

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');
    
    // Clear existing appointments (optional - remove in production)
    console.log('🧹 Clearing existing appointments...');
    await pgPool.query('DELETE FROM appointments WHERE client_email LIKE \'%@email.com\'');
    
    // Insert sample appointments
    console.log('📝 Inserting sample appointments...');
    
    const insertQuery = `
      INSERT INTO appointments (client_name, client_email, client_phone, date, time, service_type, status, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, client_name, date, time, status
    `;
    
    for (const appointment of sampleAppointments) {
      try {
        const result = await pgPool.query(insertQuery, [
          appointment.client_name,
          appointment.client_email,
          appointment.client_phone,
          appointment.date,
          appointment.time,
          appointment.service_type,
          appointment.status,
          appointment.notes
        ]);
        
        const created = result.rows[0];
        console.log(`✅ Created appointment: ${created.client_name} - ${created.date} ${created.time} (${created.status})`);
        
      } catch (error) {
        if (error.code === '23505') {
          console.log(`⚠️  Skipped duplicate appointment: ${appointment.client_name} - ${appointment.date} ${appointment.time}`);
        } else {
          throw error;
        }
      }
    }
    
    // Show summary
    const countResult = await pgPool.query('SELECT COUNT(*) as total, status FROM appointments GROUP BY status');
    console.log('\n📊 Database seeding summary:');
    countResult.rows.forEach(row => {
      console.log(`   ${row.status}: ${row.total} appointments`);
    });
    
    console.log('\n🎉 Database seeding completed successfully!');
    
  } catch (error) {
    console.error('💥 Seeding failed:', error);
    process.exit(1);
  } finally {
    await pgPool.end();
    process.exit(0);
  }
}

// Run seeding if this script is executed directly
if (process.argv[1] === new URL(import.meta.url).pathname) {
  seedDatabase();
}

export default seedDatabase;