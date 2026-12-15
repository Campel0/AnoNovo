import pg from 'pg';

export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: true,
  },
  max: 10,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
});

db.on('error', (erro) => {
  console.error('Erro em cliente PostgreSQL ocioso.', {
    codigo: erro.code || 'SEM_CODIGO',
  });
});
