// Estudo: Valida a decisão admin; depois do commit tenta enviar os ingressos por e-mail.
import { z } from 'zod';
import {
  decidirPedido as gravarDecisao,
} from '../repositories/admin-decisao.repository.js';
import {
  enviarIngressosAprovados,
} from './email-ingressos.service.js';

function criarErro(status, mensagem, detalhes) {
  const erro = new Error(mensagem);
  erro.status = status;

  if (detalhes) erro.detalhes = detalhes;

  return erro;
}

const esquemaDecisao = z.object({
  decisao: z.enum(['aprovar', 'recusar']),
  motivo: z.string().trim().max(500).optional(),
});

function detalhesValidacao(erro) {
  return erro.issues.map((item) => ({
    campo: item.path.join('.'),
    mensagem: item.message,
  }));
}

export async function decidirPedido({
  pedidoId,
  adminId,
  dados,
}) {
  const validacao = esquemaDecisao.safeParse(dados);

  if (!validacao.success) {
    throw criarErro(
      400,
      'Informe uma decisão válida.',
      detalhesValidacao(validacao.error),
    );
  }

  const idValidado = z.string().uuid().safeParse(pedidoId);

  if (!idValidado.success) {
    throw criarErro(400, 'Identificador de pedido inválido.');
  }

  const { decisao, motivo } = validacao.data;

  if (decisao === 'recusar' && !motivo) {
    throw criarErro(400, 'Informe o motivo da recusa.');
  }

  const pedido = await gravarDecisao({
    pedidoId: idValidado.data,
    adminId,
    decisao: decisao === 'aprovar' ? 'APROVAR' : 'RECUSAR',
    motivo: decisao === 'recusar' ? motivo : null,
  });

  if (!pedido) {
    throw criarErro(404, 'Pedido não encontrado.');
  }

  const statusEsperado = decisao === 'aprovar' ? 'APROVADO' : 'RECUSADO';

  if (pedido.status !== statusEsperado) {
    throw criarErro(
      409,
      'O pedido não está mais disponível para decisão.',
    );
  }

  if (decisao === 'recusar') {
    return pedido;
  }

  // O pedido já está aprovado no banco: SMTP indisponível é tratado como reenvio pendente.
  let emailEnviado = false;

  try {
    await enviarIngressosAprovados(pedido.id);
    emailEnviado = true;
  } catch {
    console.error(`Falha no envio do e-mail do pedido ${pedido.id}.`);
  }

  return {
    ...pedido,
    emailEnviado,
  };
}
