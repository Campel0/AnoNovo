// Estudo: Rotas autenticadas de upgrade de open bar em um ingresso existente.
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { criarUpgrade } from '../controllers/open-bar-upgrade.controller.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

const limitarUpgrade = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler(_req, res) {
    return res.status(429).json({
      erro: 'Muitas tentativas de upgrade. Tente novamente mais tarde.',
    });
  },
});

router.use(exigirLogin);
router.post('/:id/open-bar', limitarUpgrade, criarUpgrade);

export default router;
