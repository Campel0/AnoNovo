import { Router } from 'express';
import {
  listarPedidosEmAnalise,
} from '../controllers/admin-pedidos.controller.js';
import { exigirLogin } from '../middlewares/auth.js';
import { exigirPapel } from '../middlewares/papel.js';

const router = Router();

router.use(exigirLogin, exigirPapel('admin'));
router.get('/', listarPedidosEmAnalise);

export default router;