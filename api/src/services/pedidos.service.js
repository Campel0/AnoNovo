import { z } from 'zod';
import { criarPedido as gravarPedido } from '../repositories/pedidos.repository.js';

export const VERSAO_POLITICA = '2026-12-14-v1';

function criarErro(status, mensagem, detalhes) {
  const erro = new Error(mensagem);
  erro.status = status;

  if (detalhes) erro.detalhes = detalhes;

  return erro;
}

function hojeEmSaoPaulo() {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const valores = Object.fromEntries(
    partes.map(({ type, value }) => [type, value]),
  );

  return `${valores.year}-${valores.month}-${valores.day}`;
}

function dataNascimentoValida(data) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
  if (!partes) return false;

  const ano = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);

  if (ano < 1900) return false;

  const dataCalculada = new Date(Date.UTC(ano, mes - 1, dia));
  const dataNormalizada = [
    String(dataCalculada.getUTCFullYear()).padStart(4, '0'),
    String(dataCalculada.getUTCMonth() + 1).padStart(2, '0'),
    String(dataCalculada.getUTCDate()).padStart(2, '0'),
  ].join('-');

  return dataNormalizada === data && data <= hojeEmSaoPaulo();
}

function maiorDeDezoitoNaFesta(dataNascimento) {
  // A festa acontece em 31/12/2026.
  return dataNascimento <= '2008-12-31';
}

const esquemaPedido = z.object({
  ingressos: z
    .array(
      z.object({
        nome: z.string().trim().min(2).max(120),
        dataNascimento: z
          .string()
          .refine(dataNascimentoValida, 'Data de nascimento inválida.'),
        tipo: z.enum(['entrada', 'open_bar', 'combo']),
      }),
    )
    .min(1, 'O pedido precisa ter pelo menos um ingresso.')
    .max(5, 'Cada pedido pode ter no máximo cinco ingressos.'),
  aceitePolitica: z.literal(true, {
    error: 'É necessário aceitar a política de compra.',
  }),
});

function detalhesValidacao(erro) {
  return erro.issues.map((item) => ({
    campo: item.path.join('.'),
    mensagem: item.message,
  }));
}

export async function criarPedido({ compradorId, dados }) {
  const validacao = esquemaPedido.safeParse(dados);

  if (!validacao.success) {
    throw criarErro(
      400,
      'Confira os dados do pedido.',
      detalhesValidacao(validacao.error),
    );
  }

  const temOpenBarParaMenor = validacao.data.ingressos.some(
    (ingresso) =>
      ingresso.tipo !== 'entrada' &&
      !maiorDeDezoitoNaFesta(ingresso.dataNascimento),
  );

  if (temOpenBarParaMenor) {
    throw criarErro(
      400,
      'Open bar exige 18 anos completos na data da festa.',
    );
  }

  return gravarPedido({
    compradorId,
    ingressos: validacao.data.ingressos,
    versaoPolitica: VERSAO_POLITICA,
  });
}