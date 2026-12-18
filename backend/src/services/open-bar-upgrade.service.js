// Estudo: Valida titularidade, elegibilidade e aceite antes de pedir upgrade.
import { z } from 'zod';
import { criarUpgradeOpenBar as gravarUpgrade } from '../repositories/open-bar-upgrade.repository.js';
import { VERSAO_POLITICA } from './pedidos.service.js';

function criarErro(status, mensagem, detalhes) {
  const erro = new Error(mensagem);
  erro.status = status;

  if (detalhes) erro.detalhes = detalhes;

  return erro;
}

const esquemaAceite = z.object({
  aceitePolitica: z.literal(true, {
    error: 'É necessário aceitar a política de compra.',
  }),
});

export async function criarUpgradeOpenBar({
  compradorId,
  ingressoId,
  dados,
}) {
  const validacaoAceite = esquemaAceite.safeParse(dados);

  if (!validacaoAceite.success) {
    throw criarErro(
      400,
      'É necessário aceitar a política de compra.',
      validacaoAceite.error.issues.map((item) => ({
        campo: item.path.join('.'),
        mensagem: item.message,
      })),
    );
  }

  const validacaoId = z.string().uuid().safeParse(ingressoId);

  if (!validacaoId.success) {
    throw criarErro(400, 'Identificador de ingresso inválido.');
  }

  return gravarUpgrade({
    compradorId,
    ingressoId: validacaoId.data,
    versaoPolitica: VERSAO_POLITICA,
  });
}