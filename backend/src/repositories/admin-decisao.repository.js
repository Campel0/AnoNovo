// Estudo: Registra decisão, ativa upgrade ou gera códigos numa transação.
// Decide um pagamento de forma atômica e gera códigos apenas quando a aprovação é válida.
import { randomInt } from 'node:crypto';
import { db } from '../config/db.js';
import { criarGerenciadorTransacao } from './transacao.js';

const CARACTERES_CODIGO = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function criarErro(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

function gerarCodigo(usadosNestaTransacao) {
  // Evita caracteres visualmente ambíguos; o conjunto também evita colisão no mesmo lote.
  for (let tentativa = 0; tentativa < 100; tentativa += 1) {
    let codigo = '';

    for (let indice = 0; indice < 6; indice += 1) {
      codigo += CARACTERES_CODIGO[
        randomInt(0, CARACTERES_CODIGO.length)
      ];
    }

    if (!usadosNestaTransacao.has(codigo)) {
      usadosNestaTransacao.add(codigo);
      return codigo;
    }
  }

  throw criarErro(503, 'Não foi possível gerar os códigos dos ingressos.');
}

async function atribuirCodigo(conexao, ingressoId, usadosNestaTransacao) {
  // Savepoint permite tentar outro código se houver colisão com um código já salvo.
  for (let tentativa = 0; tentativa < 10; tentativa += 1) {
    const codigo = gerarCodigo(usadosNestaTransacao);

    await conexao.query('savepoint codigo_ingresso');

    try {
      const resultado = await conexao.query(
        `update public.ingressos
         set codigo = $1
         where id = $2
           and codigo is null
         returning id`,
        [codigo, ingressoId],
      );

      if (resultado.rowCount !== 1) {
        throw new Error('Ingresso sem código disponível para aprovação.');
      }

      await conexao.query('release savepoint codigo_ingresso');
      return;
    } catch (erro) {
      try {
        await conexao.query('rollback to savepoint codigo_ingresso');
        await conexao.query('release savepoint codigo_ingresso');
      } catch {
        throw erro;
      }

      if (erro.code === '23505') {
        continue;
      }

      throw erro;
    }
  }

  throw criarErro(503, 'Não foi possível gerar códigos únicos.');
}

export async function decidirPedido({
  pedidoId,
  adminId,
  decisao,
  motivo,
}) {
  const conexao = await db.connect();
  const transacao = criarGerenciadorTransacao(conexao);

  try {
    await transacao.iniciar();

    // Serializa decisões e criação de pedidos sobre os limites globais do evento.
    const resultadoConfiguracao = await conexao.query(
      `select id
       from public.configuracao
       where id is true
       for update`,
    );

    if (resultadoConfiguracao.rowCount !== 1) {
      throw criarErro(503, 'A configuração da festa não está disponível.');
    }

    const resultadoPedido = await conexao.query(
      `select id, status, upgrade_ingresso_id
       from public.pedidos
       where id = $1
       for update`,
      [pedidoId],
    );

    const pedido = resultadoPedido.rows[0];

    if (!pedido) {
      await transacao.confirmar();
      return null;
    }

    if (pedido.status !== 'EM_ANALISE') {
      await transacao.confirmar();
      return { id: pedido.id, status: pedido.status };
    }

    if (decisao === 'APROVAR') {
      // Upgrade altera o ingresso existente; uma compra normal recebe um código por ingresso.
      if (pedido.upgrade_ingresso_id) {
        const resultadoUpgrade = await conexao.query(
          `update public.ingressos
           set open_bar = true
           where id = $1
             and open_bar = false
           returning id`,
          [pedido.upgrade_ingresso_id],
        );

        if (resultadoUpgrade.rowCount !== 1) {
          throw criarErro(
            409,
            'O ingresso não está mais disponível para upgrade.',
          );
        }
      } else {
        const resultadoIngressos = await conexao.query(
          `select id
           from public.ingressos
           where pedido_id = $1
           order by id
           for update`,
          [pedidoId],
        );

        if (resultadoIngressos.rowCount === 0) {
          throw criarErro(
            409,
            'Este pedido não possui ingressos associados e não pode ser aprovado.',
          );
        }

        const usadosNestaTransacao = new Set();

        for (const ingresso of resultadoIngressos.rows) {
          await atribuirCodigo(
            conexao,
            ingresso.id,
            usadosNestaTransacao,
          );
        }
      }

      const resultadoDecisao = await conexao.query(
        `update public.pedidos
         set status = 'APROVADO',
             decidido_em = now(),
             decidido_por = $2,
             motivo_decisao = null
         where id = $1
         returning id, status, decidido_em`,
        [pedidoId, adminId],
      );

      await transacao.confirmar();
      return resultadoDecisao.rows[0];
    }

    const resultadoDecisao = await conexao.query(
      `update public.pedidos
       set status = 'RECUSADO',
           decidido_em = now(),
           decidido_por = $2,
           motivo_decisao = $3
       where id = $1
       returning id, status, decidido_em, motivo_decisao`,
      [pedidoId, adminId, motivo],
    );

    await transacao.confirmar();
    return resultadoDecisao.rows[0];
  } catch (erro) {
    await transacao.reverter();

    if (erro.code === '23514') {
      throw criarErro(
        409,
        'O ingresso não atende às regras de idade para open bar.',
      );
    }

    throw erro;
  } finally {
    transacao.liberar();
  }
}
