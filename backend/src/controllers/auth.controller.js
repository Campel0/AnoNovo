// Estudo: Traduz operações de autenticação para respostas HTTP.
import {
  cadastrar as cadastrarUsuario,
  entrar as autenticarUsuario,
  redefinirSenha as redefinirSenhaService,
  reenviarVerificacao as reenviarVerificacaoService,
  solicitarRecuperacaoSenha as solicitarRecuperacaoSenhaService,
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

export async function solicitarRecuperacaoSenha(req, res) {
  const resultado = await solicitarRecuperacaoSenhaService(req.body);
  return res.status(202).json(resultado);
}

export async function redefinirSenha(req, res) {
  const resultado = await redefinirSenhaService(req.body);
  return res.status(200).json(resultado);
}
