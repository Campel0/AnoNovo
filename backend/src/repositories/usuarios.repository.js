// Estudo: Consultas e gravações de usuário, credenciais e verificação de e-mail.
import { db } from '../config/db.js';
import { criarGerenciadorTransacao } from './transacao.js';

export async function buscarCredenciaisPorEmail(email) {
  const resultado = await db.query(
    `select
       id,
       nome,
       sexo,
       cpf,
       data_nascimento,
       email,
       senha_hash,
       papel,
       criado_em,
       email_verificado_em,
       sessao_versao
     from public.usuarios
     where email = $1
     limit 1`,
    [email],
  );

  return resultado.rows[0] ?? null;
}
export async function buscarPorId(id) {
  const resultado = await db.query(
    `select
       id,
       nome,
       email,
       papel,
       criado_em,
       sessao_versao
     from public.usuarios
     where id = $1
     limit 1`,
    [id],
  );

  return resultado.rows[0] ?? null;
}

export async function criarUsuarioComVerificacao({
  nome,
  sexo,
  cpf,
  dataNascimento,
  email,
  senhaHash,
  tokenHash,
}) {
  const conexao = await db.connect();
  const transacao = criarGerenciadorTransacao(conexao);

  try {
    await transacao.iniciar();

    const resultado = await conexao.query(
      `insert into public.usuarios (
         nome,
         sexo,
         cpf,
         data_nascimento,
         email,
         senha_hash
       )
       values ($1, $2, $3, $4, $5, $6)
       returning id, nome, email, papel, criado_em`,
      [nome, sexo, cpf, dataNascimento, email, senhaHash],
    );

    const usuario = resultado.rows[0];

    await conexao.query(
      `insert into public.verificacoes_email (
         usuario_id,
         token_hash,
         expira_em
       )
       values ($1, $2, now() + interval '24 hours')`,
      [usuario.id, tokenHash],
    );

    await transacao.confirmar();
    return usuario;
  } catch (erro) {
    await transacao.reverter();
    throw erro;
  } finally {
    transacao.liberar();
  }
}

export async function buscarUsuarioParaVerificacao(email) {
  const resultado = await db.query(
    `select id, nome, email, email_verificado_em
     from public.usuarios
     where email = $1
     limit 1`,
    [email],
  );

  return resultado.rows[0] ?? null;
}

export async function renovarTokenVerificacao(usuarioId, tokenHash) {
  const resultado = await db.query(
    `insert into public.verificacoes_email as atual (
       usuario_id,
       token_hash,
       criado_em,
       expira_em
     )
     values ($1, $2, now(), now() + interval '24 hours')
     on conflict (usuario_id) do update
       set token_hash = excluded.token_hash,
           criado_em = now(),
           expira_em = now() + interval '24 hours'
       where atual.criado_em <= now() - interval '1 minute'
     returning usuario_id`,
    [usuarioId, tokenHash],
  );

  return resultado.rowCount === 1;
}

export async function confirmarEmailPorToken(tokenHash) {
  const conexao = await db.connect();
  const transacao = criarGerenciadorTransacao(conexao);

  try {
    await transacao.iniciar();

    const resultadoToken = await conexao.query(
      `select usuario_id
       from public.verificacoes_email
       where token_hash = $1
         and expira_em > now()
       for update`,
      [tokenHash],
    );

    const verificacao = resultadoToken.rows[0];

    if (!verificacao) {
      await transacao.confirmar();
      return false;
    }

    await conexao.query(
      `update public.usuarios
       set email_verificado_em = coalesce(email_verificado_em, now())
       where id = $1`,
      [verificacao.usuario_id],
    );

    await conexao.query(
      'delete from public.verificacoes_email where usuario_id = $1',
      [verificacao.usuario_id],
    );

    await transacao.confirmar();
    return true;
  } catch (erro) {
    await transacao.reverter();
    throw erro;
  } finally {
    transacao.liberar();
  }
}
