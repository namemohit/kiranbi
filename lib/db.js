import { Pool } from 'pg';

let pool;

export const getPool = (connectionString) => {
  if (pool) {
    // If a new connection string is provided and it differs, recreate the pool
    if (connectionString && pool.options.connectionString !== connectionString) {
      pool.end();
      pool = new Pool({
        connectionString,
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 30000, // Increased to 30s
        ssl: { rejectUnauthorized: false }
      });
    }
    return pool;
  }

  const defaultString = process.env.DATABASE_URL || 'postgresql://readonly_user:Mohit1357@db.pgushjubxliqzzdzqejx.supabase.co:6543/postgres';
  pool = new Pool({
    connectionString: connectionString || defaultString,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 30000, // Increased to 30s
    ssl: { rejectUnauthorized: false }
  });
  return pool;
};

export const query = async (text, params, connectionString) => {
  const currentPool = getPool(connectionString);
  return currentPool.query(text, params);
};
