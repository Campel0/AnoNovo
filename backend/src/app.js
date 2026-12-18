// Estudo: Aplicação Express: configura segurança, rotas da API, health checks e respostas de erro.
// Monta o Express: configura proteções globais, registra endpoints e padroniza erros HTTP.
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { db } from './config/db.js';
import { exigirLogin } from './middlewares/auth.js';
import adminPedidosRoutes from './routes/admin-pedidos.routes.js';
import authRoutes from './routes/auth.routes.js';
import ingressosRoutes from './routes/ingressos.routes.js';
import pedidosRoutes from './routes/pedidos.routes.js';
import portariaRoutes from './routes/portaria.routes.js';

const app = express();
// Em produção frontend e API compartilham origem; CORS só é necessário no desenvolvimento local.
const origemWeb = process.env.WEB_URL || 'http://localhost:5173';

app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);
app.use(helmet());
if (process.env.NODE_ENV !== 'production') {
  app.use(cors({ origin: origemWeb }));
}
app.use(express.json({ limit: '10kb' }));

app.get('/health', (_req, res) => {
  // Verifica que o processo responde, sem consultar dependências externas.
  res.json({ ok: true });
});

app.get('/ready', async (_req, res) => {
  try {
    // Readiness inclui a dependência principal: o banco precisa aceitar uma consulta.
    await db.query('select 1');
    return res.status(200).json({ ok: true });
  } catch (erro) {
    const diagnostico = {
      tipo: typeof erro?.name === 'string' ? erro.name : 'Error',
      codigo: typeof erro?.code === 'string' ? erro.code : 'DESCONHECIDO',
    };

    console.error('Falha ao verificar acesso ao Neon.', diagnostico);

    return res.status(503).json(
      process.env.NODE_ENV === 'production'
        ? { ok: false }
        : { ok: false, ...diagnostico },
    );
  }
});

app.use('/auth', authRoutes);
app.use('/pedidos', pedidosRoutes);
app.use('/ingressos', ingressosRoutes);
app.use('/admin/pedidos', adminPedidosRoutes);
app.use('/portaria', portariaRoutes);

app.get('/precos', async (_req, res) => {
  const resultado = await db.query(
    'select item, valor from precos order by item',
  );

  res.json(resultado.rows);
});

app.get('/me', exigirLogin, (req, res) => {
  const { id, nome, email, papel } = req.usuario;
  res.json({ id, nome, email, papel });
});

app.use((erro, _req, res, _next) => {
  // Só erros marcados como seguros podem revelar mensagens de configuração ao cliente.
  const status = Number.isInteger(erro.status)
    ? erro.status
    : Number.isInteger(erro.statusCode)
      ? erro.statusCode
      : 500;

  if (status === 503 && erro.expor === true) {
    return res.status(503).json({ erro: erro.message });
  }

  if (status >= 500) {
    console.error('Erro interno na API.', {
      tipo: typeof erro?.name === 'string' ? erro.name : 'Error',
      codigo: typeof erro?.code === 'string' ? erro.code : 'DESCONHECIDO',
    });
    return res.status(500).json({ erro: 'Erro interno.' });
  }

  const resposta = { erro: erro.message || 'Requisição inválida.' };

  if (typeof erro.codigo === 'string') {
    resposta.codigo = erro.codigo;
  }

  if (Array.isArray(erro.detalhes)) {
    resposta.detalhes = erro.detalhes;
  }

  return res.status(status).json(resposta);
});

export default app;
