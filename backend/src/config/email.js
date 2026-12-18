// Estudo: Transporte SMTP reutilizável; credenciais vêm do ambiente e erros não expõem segredos.
import nodemailer from 'nodemailer';

let transportador;

function obterTransportador() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const porta = Number(process.env.SMTP_PORT || 465);
  const usuario = process.env.SMTP_USER;
  const senha = process.env.SMTP_PASS;

  if (!usuario || !senha) {
    throw new Error('As credenciais SMTP não estão configuradas.');
  }

  if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
    throw new Error('A porta SMTP não está configurada corretamente.');
  }

  if (!transportador) {
    transportador = nodemailer.createTransport({
      host,
      port: porta,
      secure: porta === 465,
      requireTLS: porta === 587,
      auth: {
        user: usuario,
        pass: senha,
      },
    });
  }

  return transportador;
}

export async function enviarEmail({ para, assunto, texto, html }) {
  const usuario = process.env.SMTP_USER;

  if (!usuario || !process.env.SMTP_PASS) {
    throw new Error('As credenciais SMTP não estão configuradas.');
  }

  return obterTransportador().sendMail({
    from: `"Ingressos Ano Novo" <${usuario}>`,
    to: para,
    subject: assunto,
    text: texto,
    html,
  });
}
