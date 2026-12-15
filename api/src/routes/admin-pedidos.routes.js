import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  decidirPedido,
} from '../controllers/admin-decisao.controller.js';
import {
  listarPedidosEmAnalise,
} from '../controllers/admin-pedidos.controller.js';
import { exigirLogin } from '../middlewares/auth.js';
import { exigirPapel } from '../middlewares/papel.js';

const router = Router();

const limitarDecisao = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler(_req, res) {
    return res.status(429).json({
      erro: 'Muitas decisões em pouco tempo. Tente novamente mais tarde.',
    });
  },
});

router.use(exigirLogin, exigirPapel('admin'));

router.get('/', listarPedidosEmAnalise);
router.post('/:id/decisao', limitarDecisao, decidirPedido);

export default router;