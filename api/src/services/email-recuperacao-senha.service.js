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

export async function enviarRecuperacaoSenhaEmail({ nome, email, token }) {
  const urlWeb = new URL(
    process.env.WEB_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:5173'),
  );
  urlWeb.hash = `redefinir-senha=${token}`;
  const link = urlWeb.toString();

  await enviarEmail({
    para: email,
    assunto: 'Redefina sua senha — Ingressos Ano Novo',
    texto: [
      `Olá, ${nome}.`,
      '',
      'Recebemos uma solicitação para redefinir a senha da sua conta.',
      'Para escolher uma nova senha, abra o link abaixo:',
      link,
      '',
      'O link expira em 1 hora e só pode ser usado uma vez.',
      'Se você não solicitou a redefinição, ignore esta mensagem.',
    ].join('\n'),
    html: `
      <!doctype html>
      <html lang="pt-BR">
        <body>
          <h1>Redefinição de senha</h1>
          <p>Olá, ${escaparHtml(nome)}.</p>
          <p>Recebemos uma solicitação para redefinir a senha da sua conta.</p>
          <p><a href="${escaparHtml(link)}">Escolher uma nova senha</a></p>
          <p>O link expira em 1 hora e só pode ser usado uma vez.</p>
          <p>Se você não solicitou a redefinição, ignore esta mensagem.</p>
        </body>
      </html>
    `,
  });
}
