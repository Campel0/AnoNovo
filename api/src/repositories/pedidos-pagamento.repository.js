import { db } from '../config/db.js';

export async function informarPagamentoDoComprador({
  pedidoId,
  compradorId,
}) {
  const conexao = await db.connect();
  let transacaoAberta = false;

  try {
    await conexao.query('begin');
    transacaoAberta = true;

    const resultadoPedido = await conexao.query(
      `select
         id,
         status,
         expira_em <= now() as expirado
       from public.pedidos
       where id = $1
         and comprador_id = $2
       for update`,
      [pedidoId, compradorId],
    );

    const pedido = resultadoPedido.rows[0];

    if (!pedido) {
      await conexao.query('commit');
      transacaoAberta = false;
      return null;
    }

    if (pedido.status !== 'AGUARDANDO_PAGAMENTO') {
      await conexao.query('commit');
      transacaoAberta = false;

      return {
        id: pedido.id,
        status: pedido.status,
        pagamento_informado_em: null,
      };
    }

    if (pedido.expirado) {
      const resultadoExpiracao = await conexao.query(
        `update public.pedidos
         set status = 'EXPIRADO'
         where id = $1
         returning id, status`,
        [pedidoId],
      );

      await conexao.query('commit');
      transacaoAberta = false;

      return {
        ...resultadoExpiracao.rows[0],
        pagamento_informado_em: null,
      };
    }

    const resultadoAtualizacao = await conexao.query(
      `update public.pedidos
       set status = 'EM_ANALISE',
           pagamento_informado_em = now()
       where id = $1
       returning id, status, pagamento_informado_em`,
      [pedidoId],
    );

    await conexao.query('commit');
    transacaoAberta = false;

    return resultadoAtualizacao.rows[0];
  } catch (erro) {
    if (transacaoAberta) {
      await conexao.query('rollback');
    }

    throw erro;
  } finally {
    conexao.release();
  }
}