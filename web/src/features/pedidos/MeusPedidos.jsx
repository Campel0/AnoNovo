import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import DadosPix from './DadosPix.jsx';
import UpgradeOpenBar from './UpgradeOpenBar.jsx';

const NOMES_STATUS = {
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  EM_ANALISE: 'Pagamento em análise',
  APROVADO: 'Aprovado',
  RECUSADO: 'Recusado',
  EXPIRADO: 'Expirado',
  CANCELADO: 'Cancelado',
  REEMBOLSADO: 'Reembolsado',
};

const UPGRADE_ATIVO = new Set([
  'AGUARDANDO_PAGAMENTO',
  'EM_ANALISE',
  'APROVADO',
]);

const formatarPreco = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

function formatarData(data) {
  if (!data) return '—';

  return new Date(data).toLocaleString('pt-BR');
}

export default function MeusPedidos({ precoOpenBar }) {
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviandoId, setEnviandoId] = useState(null);
  const [erro, setErro] = useState('');
  const [atualizacao, setAtualizacao] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function carregarPedidos() {
      setCarregando(true);
      setErro('');

      try {
        const resultado = await api('/pedidos/meus');

        if (ativo) setPedidos(resultado);
      } catch (falha) {
        if (ativo) setErro(falha.message);
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    carregarPedidos();

    return () => {
      ativo = false;
    };
  }, [atualizacao]);

  async function avisarPagamento(pedidoId) {
    setEnviandoId(pedidoId);
    setErro('');

    try {
      await api(`/pedidos/${pedidoId}/pagamento`, {
        method: 'POST',
      });

      setAtualizacao((valor) => valor + 1);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setEnviandoId(null);
    }
  }

  function temUpgradeAtivo(ingressoId) {
    return pedidos.some(
      (pedido) =>
        pedido.upgrade_ingresso_id === ingressoId &&
        UPGRADE_ATIVO.has(pedido.status),
    );
  }

  return (
    <section className="dashboard-panel mt-6 space-y-4">
      <div className="panel-toolbar flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Meus pedidos</h2>
        <button
          type="button"
          onClick={() => setAtualizacao((valor) => valor + 1)}
          disabled={carregando}
          className="rounded border px-3 py-2 disabled:opacity-60"
        >
          Atualizar
        </button>
      </div>

      {carregando && <p>Carregando seus pedidos...</p>}

      {erro && (
        <p role="alert" className="text-red-700">
          {erro}
        </p>
      )}

      {!carregando && !erro && pedidos.length === 0 && (
        <p>Você ainda não tem pedidos.</p>
      )}

      <div className="space-y-4">
        {pedidos.map((pedido) => (
          <article key={pedido.id} className="space-y-3 rounded border p-4">
            <header className="flex flex-wrap justify-between gap-2">
              <h3 className="font-semibold">
                {pedido.upgrade_ingresso_id ? 'Upgrade' : 'Pedido'}{' '}
                {pedido.id.slice(0, 8)}
              </h3>
              <strong>
                {NOMES_STATUS[pedido.status] || pedido.status}
              </strong>
            </header>

            <p>
              Total:{' '}
              <strong>
                {formatarPreco.format(Number(pedido.valor_total))}
              </strong>
            </p>
            <p className="text-sm">
              Criado em: {formatarData(pedido.criado_em)}
            </p>

            {pedido.status === 'AGUARDANDO_PAGAMENTO' && (
              <div className="space-y-2 rounded bg-gray-50 p-3">
                <p>
                  O pagamento deve ser feito até{' '}
                  {formatarData(pedido.expira_em)}.
                </p>
                <DadosPix
                  recebedor={pedido.recebedor_pix}
                  banco={pedido.banco_pix}
                  chave={pedido.chave_pix}
                />
                <p className="text-sm">
                  Avise somente depois de realizar a transferência. O aviso não
                  aprova o pedido; o pagamento será conferido manualmente.
                </p>
                <button
                  type="button"
                  onClick={() => avisarPagamento(pedido.id)}
                  disabled={enviandoId === pedido.id}
                  className="rounded bg-black px-4 py-2 text-white disabled:opacity-60"
                >
                  {enviandoId === pedido.id
                    ? 'Enviando aviso...'
                    : 'Já fiz o Pix'}
                </button>
              </div>
            )}

            {pedido.status === 'EM_ANALISE' && (
              <p>O pagamento informado aguarda conferência.</p>
            )}

            <ul className="space-y-2">
              {pedido.ingressos.map((ingresso) => (
                <li key={ingresso.id} className="rounded border p-3">
                  <p>{ingresso.nome}</p>
                  <p>Entrada incluída</p>
                  {ingresso.openBar && <p>Open bar incluído</p>}

                  {ingresso.codigo && (
                    <p>
                      Código do ingresso:{' '}
                      <code className="font-bold">{ingresso.codigo}</code>
                    </p>
                  )}

                  {ingresso.usadoEm && (
                    <p className="text-sm">Entrada utilizada.</p>
                  )}

                  {pedido.status === 'APROVADO' &&
                    !ingresso.openBar &&
                    !temUpgradeAtivo(ingresso.id) && (
                      <UpgradeOpenBar
                        ingresso={ingresso}
                        preco={precoOpenBar}
                        onCriado={() =>
                          setAtualizacao((valor) => valor + 1)
                        }
                      />
                    )}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
