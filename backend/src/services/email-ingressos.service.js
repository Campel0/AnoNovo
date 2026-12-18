// Estudo: Monta e envia o e-mail com códigos individuais dos ingressos aprovados.
import { enviarEmail } from '../config/email.js';
import {
  buscarDadosEmailIngresso,
  marcarEmailEnviado,
} from '../repositories/ingressos-email.repository.js';

function escaparHtml(valor) {
  return String(valor).replace(/[&<>"']/g, (caractere) => {
    const entidades = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entidades[caractere];
  });
}

function criarErro(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

export async function enviarIngressosAprovados(
  pedidoId,
  { reenviar = false } = {},
) {
  const dados = await buscarDadosEmailIngresso(pedidoId);

  if (!dados) {
    throw criarErro(404, 'Pedido aprovado não encontrado.');
  }

  if (dados.email_enviado_em && !reenviar) {
    return {
      emailEnviado: true,
      jaEnviado: true,
      enviadoEm: dados.email_enviado_em,
    };
  }

  if (
    dados.ingressos.length === 0 ||
    dados.ingressos.some(
      (ingresso) =>
        typeof ingresso.codigo !== 'string' ||
        !/^[2-9A-HJ-NP-Z]{6}$/.test(ingresso.codigo),
    )
  ) {
    throw criarErro(409, 'Os códigos dos ingressos ainda não estão prontos.');
  }

  const listaTexto = dados.ingressos
    .map(
      (ingresso, indice) =>
        `${indice + 1}. ${ingresso.nome} — entrada incluída — código: ${ingresso.codigo}${
          ingresso.openBar ? ' — open bar incluído' : ''
        }`,
    )
    .join('\n');

  const listaHtml = dados.ingressos
    .map(
      (ingresso) => `
        <li>
          <strong>${escaparHtml(ingresso.nome)}</strong>
          — entrada incluída — código:
          <strong>${escaparHtml(ingresso.codigo)}</strong>
          ${ingresso.openBar ? ' — open bar incluído' : ''}
        </li>
      `,
    )
    .join('');

  const pedidoCurto = dados.id.slice(0, 8);
  const nomeComprador = escaparHtml(dados.comprador_nome);

  await enviarEmail({
    para: dados.comprador_email,
    assunto: `Ingressos aprovados — pedido ${pedidoCurto}`,
    texto: [
      `Olá, ${dados.comprador_nome}.`,
      '',
      'Seu pagamento foi conferido e seus ingressos foram aprovados.',
      `Pedido: ${pedidoCurto}`,
      '',
      listaTexto,
      '',
      'Apresente o código correspondente na portaria. Cada código permite uma entrada.',
    ].join('\n'),
    html: `
      <!doctype html>
      <html lang="pt-BR">
        <body>
          <h1>Pagamento aprovado</h1>
          <p>Olá, ${nomeComprador}.</p>
          <p>Seu pagamento foi conferido. Estes são os códigos dos seus ingressos:</p>
          <ul>${listaHtml}</ul>
          <p>Apresente o código correspondente na portaria. Cada código permite uma entrada.</p>
          <p>Pedido: ${escaparHtml(pedidoCurto)}</p>
        </body>
      </html>
    `,
  });

  const registro = await marcarEmailEnviado(dados.id);

  return {
    emailEnviado: true,
    jaEnviado: false,
    enviadoEm: registro?.email_enviado_em ?? null,
  };
}
