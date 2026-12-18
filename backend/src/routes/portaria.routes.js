// Estudo: Rotas protegidas para consultar códigos e registrar check-in.
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  consultar,
  darBaixa,
} from '../controllers/portaria.controller.js';
import { exigirLogin } from '../middlewares/auth.js';
import { exigirPapel } from '../middlewares/papel.js';

const router = Router();

const limitarTentativas = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler(_req, res) {
    return res.status(429).json({
      erro: 'Muitas consultas de ingresso. Tente novamente mais tarde.',
    });
  },
});

router.use(exigirLogin, exigirPapel('portaria'));

router.get('/ingressos/:codigo', limitarTentativas, consultar);
router.post(
  '/ingressos/:codigo/baixa',
  limitarTentativas,
  darBaixa,
);

export default router;
