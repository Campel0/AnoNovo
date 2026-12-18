// Estudo: Pool de conexões PostgreSQL com TLS e limites ajustados para o Neon/serverless.
import pg from 'pg';

export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: true,
  },
  // O pooler do Neon atende várias instâncias serverless; mantenha poucas
  // conexões por instância para não esgotar o limite do banco.
  max: 3,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
});

db.on('error', (erro) => {
  console.error('Erro em cliente PostgreSQL ocioso.', {
    codigo: erro.code || 'SEM_CODIGO',
  });
});
