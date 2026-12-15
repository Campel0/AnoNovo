import { enviarEmail } from '../config/email.js';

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

export async function enviarVerificacaoEmail({ nome, email, token }) {
  const urlWeb = new URL(
    process.env.WEB_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:5173'),
  );
  urlWeb.hash = `verificar-email=${token}`;
  const link = urlWeb.toString();

  await enviarEmail({
    para: email,
    assunto: 'Confirme seu e-mail — Ingressos Ano Novo',
    texto: [
      `Olá, ${nome}.`,
      '',
      'Para confirmar este endereço de e-mail, abra o link abaixo:',
      link,
      '',
      'O link expira em 24 horas. Se você não solicitou o cadastro, ignore esta mensagem.',
    ].join('\n'),
    html: `
      <!doctype html>
      <html lang="pt-BR">
        <body>
          <h1>Confirme seu e-mail</h1>
          <p>Olá, ${escaparHtml(nome)}.</p>
          <p>Confirme este endereço para ativar sua conta:</p>
          <p><a href="${escaparHtml(link)}">Confirmar e-mail</a></p>
          <p>O link expira em 24 horas. Se você não solicitou o cadastro, ignore esta mensagem.</p>
        </body>
      </html>
    `,
  });
}
