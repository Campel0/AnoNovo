import {
  cadastrar as cadastrarUsuario,
  entrar as autenticarUsuario,
} from '../services/auth.service.js';

export async function cadastro(req, res) {
  const resultado = await cadastrarUsuario(req.body);
  return res.status(201).json(resultado);
}

export async function login(req, res) {
  const resultado = await autenticarUsuario(req.body);
  return res.status(200).json(resultado);
}