// Estudo: Valida o pedido e coordena o reenvio de e-mail após aprovação.
import { z } from 'zod';
import {
  enviarIngressosAprovados,
} from './email-ingressos.service.js';

function criarErro(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

export async function reenviarEmailIngresso(pedidoId) {
  const validacao = z.string().uuid().safeParse(pedidoId);

  if (!validacao.success) {
    throw criarErro(400, 'Identificador de pedido inválido.');
  }

  return enviarIngressosAprovados(validacao.data, {
    reenviar: true,
  });
}