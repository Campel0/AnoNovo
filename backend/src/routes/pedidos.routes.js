// Estudo: Rotas autenticadas para criar pedido, listar pedidos e avisar pagamento.
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { informarPagamento } from '../controllers/pedidos-pagamento.controller.js';
import { criarPedido } from '../controllers/pedidos.controller.js';
import {
  listarMeusPedidos,
} from '../controllers/pedidos-consulta.controller.js';
import { exigirLogin } from '../middlewares/auth.js';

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

const limitarCriacao = criarLimitador(
  5,
  'Muitos pedidos em pouco tempo. Tente novamente mais tarde.',
);

const limitarAvisoPagamento = criarLimitador(
  3,
  'Muitos avisos de pagamento. Tente novamente mais tarde.',
);

router.use(exigirLogin);

router.get('/meus', listarMeusPedidos);
router.post('/', limitarCriacao, criarPedido);
router.post('/:id/pagamento', limitarAvisoPagamento, informarPagamento);

export default router;
