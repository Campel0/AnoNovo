// Estudo: Rotas públicas de cadastro, login, confirmação e recuperação de senha.
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  cadastro,
  login,
  redefinirSenha,
  reenviarVerificacao,
  solicitarRecuperacaoSenha,
  verificarEmail,
} from '../controllers/auth.controller.js';

const router = Router();

function criarLimitador(mensagem) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler(_req, res) {
      return res.status(429).json({ erro: mensagem });
    },
  });
}

const limitarCadastro = criarLimitador(
  'Muitas tentativas de cadastro. Tente novamente mais tarde.',
);

const limitarLogin = criarLimitador(
  'Muitas tentativas de login. Tente novamente mais tarde.',
);

const limitarVerificacao = criarLimitador(
  'Muitas tentativas de verificação. Tente novamente mais tarde.',
);

const limitarReenvioVerificacao = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler(_req, res) {
    return res.status(429).json({
      erro: 'Muitas solicitações. Tente novamente mais tarde.',
    });
  },
});

const limitarRecuperacaoSenha = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler(_req, res) {
    return res.status(429).json({
      erro: 'Muitas solicitações. Tente novamente mais tarde.',
    });
  },
});

const limitarRedefinicaoSenha = criarLimitador(
  'Muitas tentativas de redefinição. Tente novamente mais tarde.',
);

router.post('/cadastro', limitarCadastro, cadastro);
router.post('/login', limitarLogin, login);
router.post('/verificar-email', limitarVerificacao, verificarEmail);
router.post(
  '/senha/recuperar',
  limitarRecuperacaoSenha,
  solicitarRecuperacaoSenha,
);
router.post('/senha/redefinir', limitarRedefinicaoSenha, redefinirSenha);
router.post(
  '/verificacao/reenviar',
  limitarReenvioVerificacao,
  reenviarVerificacao,
);

export default router;
