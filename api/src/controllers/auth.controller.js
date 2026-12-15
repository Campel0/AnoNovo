import {
  cadastrar as cadastrarUsuario,
  entrar as autenticarUsuario,
  reenviarVerificacao as reenviarVerificacaoService,
  verificarEmail as verificarEmailService,
} from '../services/auth.service.js';

export async function cadastro(req, res) {
  const resultado = await cadastrarUsuario(req.body);
  return res.status(202).json(resultado);
}

export async function login(req, res) {
  const resultado = await autenticarUsuario(req.body);
  return res.status(200).json(resultado);
}

export async function reenviarVerificacao(req, res) {
  const resultado = await reenviarVerificacaoService(req.body);
  return res.status(202).json(resultado);
}

export async function verificarEmail(req, res) {
  const resultado = await verificarEmailService(req.body);
  return res.status(200).json(resultado);
}
