// Estudo: Valida e encaminha o aviso de pagamento feito pelo comprador.
import { z } from 'zod';
import {
  informarPagamentoDoComprador,
} from '../repositories/pedidos-pagamento.repository.js';

function criarErro(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

export async function informarPagamento({ pedidoId, compradorId }) {
  const validacaoId = z.string().uuid().safeParse(pedidoId);

  if (!validacaoId.success) {
    throw criarErro(400, 'Identificador de pedido inválido.');
  }

  const pedido = await informarPagamentoDoComprador({
    pedidoId: validacaoId.data,
    compradorId,
  });

  if (!pedido) {
    throw criarErro(404, 'Pedido não encontrado.');
  }

  if (pedido.status === 'EXPIRADO') {
    throw criarErro(409, 'O prazo para pagamento deste pedido terminou.');
  }

  if (pedido.status !== 'EM_ANALISE') {
    throw criarErro(
      409,
      'Este pedido não pode receber uma informação de pagamento.',
    );
  }

  return pedido;
}