// Estudo: Reserva capacidade e cria pedido/ingressos em transação com preços do banco.
// Persiste a compra; preço, pagamento, limite e capacidade são recalculados no servidor.
import { db } from '../config/db.js';
import { criarGerenciadorTransacao } from './transacao.js';

function criarErro(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  erro.expor = status === 503;
  return erro;
}

function converterParaCentavos(valor) {
  const numero = Number(valor);

  if (!Number.isFinite(numero) || numero <= 0) {
    throw criarErro(503, 'Os preços não estão configurados corretamente.');
  }

  return Math.round(numero * 100);
}

export async function criarPedido({
  compradorId,
  ingressos,
  versaoPolitica,
}) {
  const conexao = await db.connect();
  const transacao = criarGerenciadorTransacao(conexao);

  try {
    await transacao.iniciar();

    // Bloqueia a configuração durante a reserva para serializar compras concorrentes.
    const resultadoConfiguracao = await conexao.query(
      `select
         capacidade,
         chave_pix,
         recebedor_pix,
         banco_pix,
         vendas_ate > now() as vendas_abertas
       from public.configuracao
       where id is true
       for update`,
    );

    const configuracao = resultadoConfiguracao.rows[0];

    if (!configuracao) {
      throw criarErro(503, 'A configuração da festa não está disponível.');
    }

    if (
      !configuracao.chave_pix
      || !configuracao.recebedor_pix
      || !configuracao.banco_pix
    ) {
      throw criarErro(503, 'O pagamento ainda não está configurado.');
    }

    if (!configuracao.vendas_abertas) {
      throw criarErro(409, 'O prazo para compra de ingressos terminou.');
    }

    // O navegador escolhe o tipo, mas nunca determina quanto será cobrado.
    const resultadoPrecos = await conexao.query(
      'select item, valor from public.precos',
    );

    const precos = Object.fromEntries(
      resultadoPrecos.rows.map(({ item, valor }) => [
        item,
        converterParaCentavos(valor),
      ]),
    );

    const ingressosCalculados = ingressos.map((ingresso) => {
      const precoPorTipo = {
        entrada: precos.entrada,
        combo: precos.combo,
      };

      if (!Object.hasOwn(precoPorTipo, ingresso.tipo)) {
        throw criarErro(400, 'Um dos tipos de ingresso é inválido.');
      }

      const precoCentavos = precoPorTipo[ingresso.tipo];

      if (!precoCentavos) {
        throw criarErro(503, 'Os preços não estão configurados corretamente.');
      }

      return {
        nome: ingresso.nome,
        dataNascimento: ingresso.dataNascimento,
        openBar: ingresso.tipo === 'combo',
        preco: (precoCentavos / 100).toFixed(2),
      };
    });

    // Conta compras ainda válidas da mesma conta, incluindo pedidos separados.
    const resultadoIngressosAtivos = await conexao.query(
      `select count(*)::integer as quantidade
       from public.ingressos as i
       join public.pedidos as p on p.id = i.pedido_id
       where p.comprador_id = $1
         and (
           p.status in ('APROVADO', 'EM_ANALISE')
           or (
             p.status = 'AGUARDANDO_PAGAMENTO'
             and p.expira_em > now()
           )
         )`,
      [compradorId],
    );

    const ingressosAtivos = resultadoIngressosAtivos.rows[0].quantidade;
    const quantidadeAposPedido = ingressosAtivos + ingressosCalculados.length;

    if (quantidadeAposPedido > 5) {
      throw criarErro(
        409,
        `Cada conta pode ter no máximo cinco ingressos ativos. Esta conta já possui ${ingressosAtivos}.`,
      );
    }

    const totalCentavos = ingressosCalculados.reduce(
      (total, ingresso) =>
        total + Math.round(Number(ingresso.preco) * 100),
      0,
    );

    // A mesma reserva impede vender mais lugares que a capacidade total da festa.
    const resultadoOcupacao = await conexao.query(
      `select count(*)::integer as quantidade
       from public.ingressos as i
       join public.pedidos as p on p.id = i.pedido_id
       where p.status in ('APROVADO', 'EM_ANALISE')
          or (
            p.status = 'AGUARDANDO_PAGAMENTO'
            and p.expira_em > now()
          )`,
    );

    const vagasOcupadas = resultadoOcupacao.rows[0].quantidade;

    if (vagasOcupadas + ingressosCalculados.length > configuracao.capacidade) {
      throw criarErro(409, 'Não há vagas suficientes para este pedido.');
    }

    const resultadoPedido = await conexao.query(
      `insert into public.pedidos (
         comprador_id,
         valor_total,
         aceite_politica_em,
         versao_politica
       )
       values ($1, $2, now(), $3)
       returning id, valor_total, status, criado_em, expira_em`,
      [
        compradorId,
        (totalCentavos / 100).toFixed(2),
        versaoPolitica,
      ],
    );

    const pedido = resultadoPedido.rows[0];

    for (const ingresso of ingressosCalculados) {
      await conexao.query(
        `insert into public.ingressos (
           pedido_id,
           nome,
           data_nascimento,
           open_bar,
           preco_cobrado
         )
         values ($1, $2, $3, $4, $5)`,
        [
          pedido.id,
          ingresso.nome,
          ingresso.dataNascimento,
          ingresso.openBar,
          ingresso.preco,
        ],
      );
    }

    // Só confirma quando pedido e todos os ingressos foram gravados juntos.
    await transacao.confirmar();

    return {
      pedido,
      pagamento: {
        recebedor: configuracao.recebedor_pix,
        chavePix: configuracao.chave_pix,
        banco: configuracao.banco_pix,
      },
    };
  } catch (erro) {
    await transacao.reverter();

    if (erro.code === '23514') {
      throw criarErro(
        400,
        'Open bar exige 18 anos completos na data da festa.',
      );
    }

    throw erro;
  } finally {
    transacao.liberar();
  }
}
