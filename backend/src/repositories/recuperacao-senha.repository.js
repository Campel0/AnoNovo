// Estudo: Armazena tokens de redefinição como hash e invalida sessões antigas.
import { db } from '../config/db.js';
import { criarGerenciadorTransacao } from './transacao.js';

export async function buscarUsuarioElegivelParaRecuperacao(email) {
  const resultado = await db.query(
    `select id, nome, email
     from public.usuarios
     where email = $1
       and email_verificado_em is not null
     limit 1`,
    [email],
  );

  return resultado.rows[0] ?? null;
}

export async function renovarTokenRecuperacaoSenha(usuarioId, tokenHash) {
  const resultado = await db.query(
    `insert into public.recuperacoes_senha as atual (
       usuario_id,
       token_hash,
       criado_em,
       expira_em
     )
     values ($1, $2, now(), now() + interval '1 hour')
     on conflict (usuario_id) do update
       set token_hash = excluded.token_hash,
           criado_em = now(),
           expira_em = now() + interval '1 hour'
       where atual.criado_em <= now() - interval '1 minute'
     returning usuario_id`,
    [usuarioId, tokenHash],
  );

  return resultado.rowCount === 1;
}

export async function redefinirSenhaPorToken(tokenHash, senhaHash) {
  const conexao = await db.connect();
  const transacao = criarGerenciadorTransacao(conexao);

  try {
    await transacao.iniciar();

    const resultadoToken = await conexao.query(
      `select usuario_id
       from public.recuperacoes_senha
       where token_hash = $1
         and expira_em > now()
       for update`,
      [tokenHash],
    );

    const recuperacao = resultadoToken.rows[0];

    if (!recuperacao) {
      await transacao.confirmar();
      return false;
    }

    await conexao.query(
      `update public.usuarios
       set senha_hash = $1,
           sessao_versao = sessao_versao + 1
       where id = $2`,
      [senhaHash, recuperacao.usuario_id],
    );

    await conexao.query(
      'delete from public.recuperacoes_senha where usuario_id = $1',
      [recuperacao.usuario_id],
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
