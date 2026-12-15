import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { z } from 'zod';
import {
  buscarCredenciaisPorEmail,
  criarUsuario,
} from '../repositories/usuarios.repository.js';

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
    .trim()
    .transform((valor) => valor.replace(/[.\-\s]/g, ''))
    .refine(cpfValido, 'CPF inválido.'),
  dataNascimento: z
    .string()
    .refine(dataNascimentoValida, 'Data de nascimento inválida.'),
  email: z.string().trim().email().transform((valor) => valor.toLowerCase()),
  senha: z
    .string()
    .min(12, 'A senha precisa ter pelo menos 12 caracteres.')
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
  return new SignJWT({})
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
    sexo: usuario.sexo,
    data_nascimento: usuario.data_nascimento,
    email: usuario.email,
    papel: usuario.papel,
    criado_em: usuario.criado_em,
  };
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

  const chave = obterChaveJwt();
  const {
    nome,
    sexo,
    cpf,
    dataNascimento,
    email,
    senha,
  } = validacao.data;

  const senhaHash = await bcrypt.hash(senha, 12);

  let usuario;

  try {
    usuario = await criarUsuario({
      nome,
      sexo,
      cpf,
      dataNascimento,
      email,
      senhaHash,
    });
  } catch (erro) {
    if (erro.code === '23505') {
      throw criarErro(409, 'E-mail ou CPF já cadastrado.');
    }

    throw erro;
  }

  return {
    token: await gerarToken(usuario, chave),
    usuario: usuarioPublico(usuario),
  };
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

  const chave = obterChaveJwt();
  const { email, senha } = validacao.data;
  const usuario = await buscarCredenciaisPorEmail(email);

  if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
    throw criarErro(401, 'E-mail ou senha inválidos.');
  }

  return {
    token: await gerarToken(usuario, chave),
    usuario: usuarioPublico(usuario),
  };
}