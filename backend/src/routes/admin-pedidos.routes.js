// Estudo: Rotas do painel admin para fila, decisões, ingressos e reenvio de e-mails.
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  decidirPedido,
} from '../controllers/admin-decisao.controller.js';
import {
  listarPedidosSemEmail,
} from '../controllers/admin-email.controller.js';
import {
  listarIngressosAprovados,
  listarPedidosEmAnalise,
} from '../controllers/admin-pedidos.controller.js';
import {
  reenviarEmail,
} from '../controllers/admin-reenvio-email.controller.js';
import { exigirLogin } from '../middlewares/auth.js';
import { exigirPapel } from '../middlewares/papel.js';

const router = Router();

function criarLimitador(limite, mensagem) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: limite,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler(_req, res) {
      return res.status(429).json({ erro: mensagem });
    },
  });
}

const limitarDecisao = criarLimitador(
  10,
  'Muitas decisões em pouco tempo. Tente novamente mais tarde.',
);

const limitarReenvio = criarLimitador(
  5,
  'Muitos reenvios em pouco tempo. Tente novamente mais tarde.',
);

router.use(exigirLogin, exigirPapel('admin'));

router.get('/', listarPedidosEmAnalise);
router.get('/ingressos-aprovados', listarIngressosAprovados);
router.get('/emails-pendentes', listarPedidosSemEmail);
router.post('/:id/decisao', limitarDecisao, decidirPedido);
router.post('/:id/reenviar-email', limitarReenvio, reenviarEmail);

export default router;
