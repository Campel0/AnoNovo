import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { criarPedido } from '../controllers/pedidos.controller.js';
import {
  listarMeusPedidos,
} from '../controllers/pedidos-consulta.controller.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

const limitarCriacao = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler(_req, res) {
    return res.status(429).json({
      erro: 'Muitos pedidos em pouco tempo. Tente novamente mais tarde.',
    });
  },
});

router.use(exigirLogin);

router.get('/meus', listarMeusPedidos);
router.post('/', limitarCriacao, criarPedido);

export default router;