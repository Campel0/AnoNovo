// Estudo: Cria e lê pedidos de adicional ligados ao ingresso original.
import { db } from '../config/db.js';
import { criarGerenciadorTransacao } from './transacao.js';

function criarErro(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

export async function criarUpgradeOpenBar({
  compradorId,
  ingressoId,
  versaoPolitica,
}) {
  const conexao = await db.connect();
  const transacao = criarGerenciadorTransacao(conexao);

  try {
    await transacao.iniciar();

    const resultadoConfiguracao = await conexao.query(
      `select
         c.chave_pix,
         c.recebedor_pix,
         c.banco_pix,
         c.vendas_ate > now() as vendas_abertas,
         c.data_festa,
         p.valor as preco_open_bar
       from public.configuracao as c
       join public.precos as p on p.item = 'open_bar'
       where c.id is true
       for update of c`,
    );

    const configuracao = resultadoConfiguracao.rows[0];

    if (!configuracao) {
      throw criarErro(503, 'A configuração do open bar não está disponível.');
    }

    if (
      !configuracao.chave_pix
      || !configuracao.recebedor_pix
      || !configuracao.banco_pix
    ) {
      throw criarErro(503, 'O pagamento ainda não está configurado.');
    }

    if (!configuracao.vendas_abertas) {
      throw criarErro(409, 'O prazo para adicionar open bar terminou.');
    }

    const resultadoIngresso = await conexao.query(
      `select
         i.id,
         i.open_bar,
         i.data_nascimento,
         i.data_nascimento <=
           (c.data_festa - interval '18 years')::date as maior_de_idade
       from public.ingressos as i
       join public.pedidos as p on p.id = i.pedido_id
       join public.configuracao as c on c.id is true
       where i.id = $1
         and p.comprador_id = $2
         and p.status = 'APROVADO'
       for update of i, p`,
      [ingressoId, compradorId],
    );

    const ingresso = resultadoIngresso.rows[0];

    if (!ingresso) {
      throw criarErro(404, 'Ingresso aprovado não encontrado.');
    }

    if (ingresso.open_bar) {
      throw criarErro(409, 'Este ingresso já inclui open bar.');
    }

    if (!ingresso.maior_de_idade) {
      throw criarErro(
        400,
        'Open bar exige 18 anos completos na data da festa.',
      );
    }

    await conexao.query(
      `update public.pedidos
       set status = 'EXPIRADO'
       where upgrade_ingresso_id = $1
         and status = 'AGUARDANDO_PAGAMENTO'
         and expira_em <= now()`,
      [ingresso.id],
    );

    const resultadoUpgrade = await conexao.query(
      `insert into public.pedidos (
         comprador_id,
         valor_total,
         aceite_politica_em,
         versao_politica,
         upgrade_ingresso_id
       )
       values ($1, $2, now(), $3, $4)
       returning id, valor_total, status, criado_em, expira_em`,
      [
        compradorId,
        Number(configuracao.preco_open_bar).toFixed(2),
        versaoPolitica,
        ingresso.id,
      ],
    );

    await transacao.confirmar();

    return {
      pedido: resultadoUpgrade.rows[0],
      pagamento: {
        recebedor: configuracao.recebedor_pix,
        chavePix: configuracao.chave_pix,
        banco: configuracao.banco_pix,
      },
    };
  } catch (erro) {
    await transacao.reverter();

    if (erro.code === '23505') {
      throw criarErro(409, 'Já existe um upgrade ativo para este ingresso.');
    }

    throw erro;
  } finally {
    transacao.liberar();
  }
}
