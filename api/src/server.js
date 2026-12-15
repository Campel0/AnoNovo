import express from 'express';
import cors from 'cors';
import { db } from './config/db.js';
import { exigirLogin } from './middlewares/auth.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.get('/precos', async (req, res) => {
  const resultado = await db.query('select item, valor from precos');
  res.json(resultado.rows);
});

app.get('/me', exigirLogin, (req, res) => {
  res.json({ email: req.usuario.email });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erro: 'Erro interno' });
});

app.listen(3000, () => {
  console.log('API em http://localhost:3000');
});