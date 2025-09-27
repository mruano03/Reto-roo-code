import { createClient } from '@supabase/supabase-js';
import pkg from 'pg';
import dotenv from 'dotenv';

const { Pool } = pkg;

// Load environment variables
dotenv.config();

// Supabase client for auth and real-time features
export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Direct PostgreSQL connection for complex queries
export const pgPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  },
  max: 20,                    // Maximum connections in pool
  idleTimeoutMillis: 30000,   // Close idle connections after 30s
  connectionTimeoutMillis: 200, // Return error after 2s if no connection,
});

// Test database connection
export const testConnection = async () => {
  try {
    const client = await pgPool.connect();
    console.log('✅ Database connection successful');
    client.release();
    return true;
 } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
};

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Closing database connections...');
  pgPool.end(() => {
    console.log('Database pool has ended');
    process.exit(0);
  });
});