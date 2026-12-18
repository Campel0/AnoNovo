// Estudo: Valida código e traduz o resultado da consulta/baixa da portaria.
import {
  baixarIngressoPorCodigo,
  buscarIngressoPorCodigo,
} from '../repositories/portaria.repository.js';

function criarErro(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

function normalizarCodigo(codigo) {
  if (typeof codigo !== 'string') {
    throw criarErro(400, 'Informe um código válido.');
  }

  const codigoNormalizado = codigo.trim().toUpperCase();

  if (!/^[2-9A-HJ-NP-Z]{6}$/.test(codigoNormalizado)) {
    throw criarErro(400, 'O código deve ter seis caracteres válidos.');
  }

  return codigoNormalizado;
}

export async function consultarIngresso(codigo) {
  const codigoNormalizado = normalizarCodigo(codigo);
  const ingresso = await buscarIngressoPorCodigo(codigoNormalizado);

  if (!ingresso) {
    throw criarErro(404, 'Ingresso aprovado não encontrado.');
  }

  return {
    ...ingresso,
    jaUtilizado: Boolean(ingresso.usado_em),
  };
}

export async function darBaixaIngresso(codigo, usuarioPortariaId) {
  const codigoNormalizado = normalizarCodigo(codigo);
  const resultado = await baixarIngressoPorCodigo(
    codigoNormalizado,
    usuarioPortariaId,
  );

  if (!resultado) {
    throw criarErro(404, 'Ingresso aprovado não encontrado.');
  }

  if (!resultado.baixado) {
    throw criarErro(409, 'Este ingresso já foi utilizado.');
  }

  return resultado.ingresso;
}