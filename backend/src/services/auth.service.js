// Estudo: Regras de cadastro, CPF, senha, verificação de e-mail, login e recuperação de senha.
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { SignJWT } from 'jose';
import { z } from 'zod';
import {
  buscarCredenciaisPorEmail,
  buscarUsuarioParaVerificacao,
  confirmarEmailPorToken,
  criarUsuarioComVerificacao,
  renovarTokenVerificacao,
} from '../repositories/usuarios.repository.js';
import {
  buscarUsuarioElegivelParaRecuperacao,
  redefinirSenhaPorToken,
  renovarTokenRecuperacaoSenha,
} from '../repositories/recuperacao-senha.repository.js';
import { enviarVerificacaoEmail } from './email-verificacao.service.js';
import { enviarRecuperacaoSenhaEmail } from './email-recuperacao-senha.service.js';

const MENSAGEM_VERIFICACAO =
  'Se os dados permitirem concluir a operação, enviaremos instruções ao e-mail informado. Se você já tem conta, tente entrar.';

const MENSAGEM_RECUPERACAO_SENHA =
  'Se existir uma conta verificada com esse e-mail, enviaremos um link para redefinir a senha.';

function criarErro(status, mensagem, detalhes) {
  const erro = new Error(mensagem);
  erro.status = status;

  if (detalhes) erro.detalhes = detalhes;

  return erro;
}

function calcularDigito(base, pesos) {
  const soma = [...base].reduce(
    (total, numero, indice) => total + Number(numero) * pesos[indice],
    0,
  );

  const resto = (soma * 10) % 11;
  return resto === 10 ? 0 : resto;
}

function cpfValido(cpf) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) {
    return false;
  }

  const primeiro = calcularDigito(
    cpf.slice(0, 9),
    [10, 9, 8, 7, 6, 5, 4, 3, 2],
  );

  const segundo = calcularDigito(
    cpf.slice(0, 10),
    [11, 10, 9, 8, 7, 6, 5, 4, 3, 2],
  );

  return cpf.slice(-2) === `${primeiro}${segundo}`;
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
  const correspondencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
  if (!correspondencia) return false;

  const ano = Number(correspondencia[1]);
  const mes = Number(correspondencia[2]);
  const dia = Number(correspondencia[3]);

  if (ano < 1900) return false;

  const dataCalculada = new Date(Date.UTC(ano, mes - 1, dia));
  const dataNormalizada = [
    String(dataCalculada.getUTCFullYear()).padStart(4, '0'),
    String(dataCalculada.getUTCMonth() + 1).padStart(2, '0'),
    String(dataCalculada.getUTCDate()).padStart(2, '0'),
  ].join('-');

  return dataNormalizada === data && data <= hojeEmSaoPaulo();
}

const esquemaCadastro = z.object({
  nome: z.string().trim().min(2).max(120),
  sexo: z.enum(['feminino', 'masculino', 'outro', 'nao_informado']),
  cpf: z
    .string()
    .refine(cpfValido, 'CPF inválido.'),
  dataNascimento: z
    .string()
    .refine(dataNascimentoValida, 'Data de nascimento inválida.'),
  email: z.string().trim().email().transform((valor) => valor.toLowerCase()),
  senha: z
    .string()
    .min(6, 'A senha precisa ter pelo menos 6 caracteres.')
    .refine(
      (valor) => Buffer.byteLength(valor, 'utf8') <= 72,
      'A senha excede o limite permitido.',
    ),
});

const esquemaLogin = z.object({
  email: z.string().trim().email().transform((valor) => valor.toLowerCase()),
  senha: z.string().min(1),
});

function obterChaveJwt() {
  const segredo = process.env.JWT_SECRET;

  if (!segredo || Buffer.byteLength(segredo, 'utf8') < 32) {
    throw criarErro(
      500,
      'A configuração de autenticação da API está ausente ou inválida.',
    );
  }

  return new TextEncoder().encode(segredo);
}

async function gerarToken(usuario, chave) {
  return new SignJWT({
    ver: Number(usuario.sessao_versao ?? 0),
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer('ano-novo-api')
    .setAudience('ano-novo-web')
    .setSubject(String(usuario.id))
    .setIssuedAt()
    .setExpirationTime('30m')
    .sign(chave);
}

function usuarioPublico(usuario) {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel,
  };
}

function criarHashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function gerarTokenVerificacao() {
  return randomBytes(32).toString('hex');
}

async function tentarEnviarVerificacao(usuario, token) {
  try {
    await enviarVerificacaoEmail({
      nome: usuario.nome,
      email: usuario.email,
      token,
    });
    console.info('E-mail de verificação aceito pelo transporte SMTP.');
    return true;
  } catch (erro) {
    let mensagem = typeof erro?.message === 'string'
      ? erro.message
      : 'Erro sem mensagem textual.';

    for (const dadoSensivel of [
      usuario.email,
      process.env.SMTP_USER,
      process.env.SMTP_PASS,
    ]) {
      if (dadoSensivel) mensagem = mensagem.replaceAll(dadoSensivel, '[oculto]');
    }

    mensagem = mensagem
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[e-mail oculto]')
      .replace(/\b[a-f0-9]{64}\b/gi, '[token oculto]')
      .slice(0, 300);

    console.error('Falha no envio do e-mail de verificação.', {
      tipo: typeof erro?.name === 'string' ? erro.name : typeof erro,
      codigo: typeof erro?.code === 'string' ? erro.code : 'DESCONHECIDO',
      respostaSmtp: Number.isInteger(erro?.responseCode)
        ? erro.responseCode
        : null,
      mensagem,
    });
    return false;
  }
}

async function tentarEnviarRecuperacaoSenha(usuario, token) {
  try {
    await enviarRecuperacaoSenhaEmail({
      nome: usuario.nome,
      email: usuario.email,
      token,
    });
    console.info('E-mail de recuperação de senha aceito pelo transporte SMTP.');
  } catch (erro) {
    let mensagem = typeof erro?.message === 'string'
      ? erro.message
      : 'Erro sem mensagem textual.';

    for (const dadoSensivel of [
      usuario.email,
      process.env.SMTP_USER,
      process.env.SMTP_PASS,
    ]) {
      if (dadoSensivel) mensagem = mensagem.replaceAll(dadoSensivel, '[oculto]');
    }

    mensagem = mensagem
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[e-mail oculto]')
      .replace(/\b[a-f0-9]{64}\b/gi, '[token oculto]')
      .slice(0, 300);

    console.error('Falha no envio do e-mail de recuperação de senha.', {
      tipo: typeof erro?.name === 'string' ? erro.name : typeof erro,
      codigo: typeof erro?.code === 'string' ? erro.code : 'DESCONHECIDO',
      respostaSmtp: Number.isInteger(erro?.responseCode)
        ? erro.responseCode
        : null,
      mensagem,
    });
  }
}

function detalhesValidacao(erro) {
  return erro.issues.map((item) => ({
    campo: item.path.join('.'),
    mensagem: item.message,
  }));
}

export async function cadastrar(dados) {
  const validacao = esquemaCadastro.safeParse(dados);

  if (!validacao.success) {
    throw criarErro(
      400,
      'Confira os dados do cadastro.',
      detalhesValidacao(validacao.error),
    );
  }

  obterChaveJwt();

  const {
    nome,
    sexo,
    cpf,
    dataNascimento,
    email,
    senha,
  } = validacao.data;

  const senhaHash = await bcrypt.hash(senha, 12);
  const token = gerarTokenVerificacao();

  let usuario;

  try {
    usuario = await criarUsuarioComVerificacao({
      nome,
      sexo,
      cpf,
      dataNascimento,
      email,
      senhaHash,
      tokenHash: criarHashToken(token),
    });
  } catch (erro) {
    if (erro.code === '23505') {
      return { mensagem: MENSAGEM_VERIFICACAO };
    }

    throw erro;
  }

  await tentarEnviarVerificacao(usuario, token);

  return { mensagem: MENSAGEM_VERIFICACAO };
}

export async function reenviarVerificacao(dados) {
  const validacao = z.object({
    email: z.string().trim().email().transform((valor) => valor.toLowerCase()),
  }).safeParse(dados);

  if (!validacao.success) {
    return { mensagem: MENSAGEM_VERIFICACAO };
  }

  const usuario = await buscarUsuarioParaVerificacao(validacao.data.email);

  if (!usuario) {
    console.info('Reenvio de verificação ignorado: conta não encontrada.');
    return { mensagem: MENSAGEM_VERIFICACAO };
  }

  if (usuario.email_verificado_em) {
    console.info('Reenvio de verificação ignorado: conta já verificada.');
    return { mensagem: MENSAGEM_VERIFICACAO };
  }

  const token = gerarTokenVerificacao();
  const renovado = await renovarTokenVerificacao(
    usuario.id,
    criarHashToken(token),
  );

  if (renovado) {
    await tentarEnviarVerificacao(usuario, token);
  } else {
    console.info('Reenvio de verificação ignorado: intervalo mínimo ativo.');
  }

  return { mensagem: MENSAGEM_VERIFICACAO };
}

export async function solicitarRecuperacaoSenha(dados) {
  const validacao = z.object({
    email: z.string().trim().email().transform((valor) => valor.toLowerCase()),
  }).safeParse(dados);

  if (!validacao.success) {
    return { mensagem: MENSAGEM_RECUPERACAO_SENHA };
  }

  const usuario = await buscarUsuarioElegivelParaRecuperacao(
    validacao.data.email,
  );

  if (!usuario) {
    return { mensagem: MENSAGEM_RECUPERACAO_SENHA };
  }

  const token = gerarTokenVerificacao();
  const renovado = await renovarTokenRecuperacaoSenha(
    usuario.id,
    criarHashToken(token),
  );

  if (renovado) {
    await tentarEnviarRecuperacaoSenha(usuario, token);
  }

  return { mensagem: MENSAGEM_RECUPERACAO_SENHA };
}

export async function redefinirSenha(dados) {
  const validacao = z.object({
    token: z.string().regex(/^[a-f0-9]{64}$/i),
    senha: z
      .string()
      .min(6, 'A senha precisa ter pelo menos 6 caracteres.')
      .refine(
        (valor) => Buffer.byteLength(valor, 'utf8') <= 72,
        'A senha excede o limite permitido.',
      ),
  }).safeParse(dados);

  if (!validacao.success) {
    throw criarErro(
      400,
      'Confira o link e a nova senha.',
      detalhesValidacao(validacao.error),
    );
  }

  const senhaHash = await bcrypt.hash(validacao.data.senha, 12);
  const redefinida = await redefinirSenhaPorToken(
    criarHashToken(validacao.data.token.toLowerCase()),
    senhaHash,
  );

  if (!redefinida) {
    throw criarErro(400, 'O link de redefinição é inválido ou expirou.');
  }

  return { mensagem: 'Senha redefinida. Entre com a nova senha.' };
}

export async function verificarEmail(dados) {
  const validacao = z.object({
    token: z.string().regex(/^[a-f0-9]{64}$/i),
  }).safeParse(dados);

  if (!validacao.success) {
    throw criarErro(400, 'O link de confirmação é inválido ou expirou.');
  }

  const confirmado = await confirmarEmailPorToken(
    criarHashToken(validacao.data.token.toLowerCase()),
  );

  if (!confirmado) {
    throw criarErro(400, 'O link de confirmação é inválido ou expirou.');
  }

  return { mensagem: 'E-mail confirmado. Agora entre na sua conta.' };
}

export async function entrar(dados) {
  const validacao = esquemaLogin.safeParse(dados);

  if (!validacao.success) {
    throw criarErro(
      400,
      'Informe um e-mail e uma senha válidos.',
      detalhesValidacao(validacao.error),
    );
  }

  const { email, senha } = validacao.data;
  const usuario = await buscarCredenciaisPorEmail(email);

  if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
    throw criarErro(401, 'E-mail ou senha inválidos.');
  }

  if (!usuario.email_verificado_em) {
    const erro = criarErro(
      403,
      'Confirme seu e-mail antes de entrar. Você pode solicitar um novo link.',
    );
    erro.codigo = 'EMAIL_NAO_VERIFICADO';
    throw erro;
  }

  const chave = obterChaveJwt();

  return {
    token: await gerarToken(usuario, chave),
    usuario: usuarioPublico(usuario),
  };
}
