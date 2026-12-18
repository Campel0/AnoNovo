// Estudo: Entrypoint Vercel: entrega o frontend e exporta a aplicação Express no mesmo domínio.
import express from 'express';
import api from './backend/src/app.js';

const app = express();
app.get('/', (_req, res) => res.redirect('/index.html'));
app.use(api);

export default app;
