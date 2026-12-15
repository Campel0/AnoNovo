import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';

const NOMES_STATUS = {
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  EM_ANALISE: 'Pagamento em análise',
  APROVADO: 'Aprovado',
  RECUSADO: 'Recusado',
  EXPIRADO: 'Expirado',
  CANCELADO: 'Cancelado',
  REEMBOLSADO: 'Reembolsado',
};

const formatarPreco = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

function formatarData(data) {
  if (!data) return '—';

  return new Date(data).toLocaleString('pt-BR');
}

export default function MeusPedidos() {
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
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

  return (
    <section className="mt-8 space-y-4">
      <div className="flex items-center justify-between gap-3">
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
                Pedido {pedido.id.slice(0, 8)}
              </h3>
              <strong>
                {NOMES_STATUS[pedido.status] || pedido.status}
              </strong>
            </header>

            <p>
              Total: <strong>{formatarPreco.format(Number(pedido.valor_total))}</strong>
            </p>
            <p className="text-sm">
              Criado em: {formatarData(pedido.criado_em)}
            </p>

            {pedido.status === 'AGUARDANDO_PAGAMENTO' && (
              <div className="space-y-1 rounded bg-gray-50 p-3">
                <p>O pagamento deve ser feito até {formatarData(pedido.expira_em)}.</p>
                <p>Recebedor: {pedido.recebedor_pix}</p>
                <p className="break-all font-mono">{pedido.chave_pix}</p>
              </div>
            )}

            {pedido.status === 'EM_ANALISE' && (
              <p>O pagamento informado aguarda conferência.</p>
            )}

            <ul className="space-y-2">
              {pedido.ingressos.map((ingresso) => (
                <li key={ingresso.id} className="rounded border p-3">
                  <p>{ingresso.nome}</p>
                  <p>{ingresso.openBar ? 'Inclui open bar' : 'Entrada'}</p>
                  {ingresso.codigo && (
                    <p>
                      Código do ingresso:{' '}
                      <code className="font-bold">{ingresso.codigo}</code>
                    </p>
                  )}
                  {ingresso.usadoEm && (
                    <p className="text-sm">Entrada utilizada.</p>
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