// Estudo: Painel admin para revisar pagamentos, decisões e ingressos aprovados.
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';

const formatarPreco = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

function formatarData(data) {
  if (!data) return '—';

  return new Date(data).toLocaleString('pt-BR');
}

export default function PedidosAdmin() {
  const [pedidos, setPedidos] = useState([]);
  const [emailsPendentes, setEmailsPendentes] = useState([]);
  const [ingressosAprovados, setIngressosAprovados] = useState([]);
  const [valorArrecadado, setValorArrecadado] = useState(0);
  const [motivos, setMotivos] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [enviandoId, setEnviandoId] = useState(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [atualizacao, setAtualizacao] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function carregarPainel() {
      setCarregando(true);
      setErro('');

      try {
        const [filaAnalise, filaEmail, resumoAprovados] = await Promise.all([
          api('/admin/pedidos'),
          api('/admin/pedidos/emails-pendentes'),
          api('/admin/pedidos/ingressos-aprovados'),
        ]);

        if (ativo) {
          setPedidos(filaAnalise);
          setEmailsPendentes(filaEmail);
          setIngressosAprovados(resumoAprovados.ingressos);
          setValorArrecadado(Number(resumoAprovados.total_arrecadado));
        }
      } catch (falha) {
        if (ativo) setErro(falha.message);
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    carregarPainel();

    return () => {
      ativo = false;
    };
  }, [atualizacao]);

  async function decidir(pedidoId, decisao) {
    const motivo = motivos[pedidoId]?.trim() || '';

    if (decisao === 'recusar' && !motivo) {
      setErro('Informe o motivo da recusa.');
      return;
    }

    setEnviandoId(pedidoId);
    setErro('');
    setAviso('');

    try {
      const resposta = await api(`/admin/pedidos/${pedidoId}/decisao`, {
        method: 'POST',
        body: JSON.stringify({
          decisao,
          ...(decisao === 'recusar' ? { motivo } : {}),
        }),
      });

      if (decisao === 'aprovar' && !resposta.pedido.emailEnviado) {
        setAviso(
          'Pedido aprovado, mas o e-mail falhou. Ele aparece na fila de reenvio.',
        );
      }

      setAtualizacao((valor) => valor + 1);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setEnviandoId(null);
    }
  }

  async function reenviarEmail(pedidoId) {
    setEnviandoId(pedidoId);
    setErro('');
    setAviso('');

    try {
      await api(`/admin/pedidos/${pedidoId}/reenviar-email`, {
        method: 'POST',
      });

      setAviso('E-mail dos ingressos reenviado.');
      setAtualizacao((valor) => valor + 1);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setEnviandoId(null);
    }
  }

  return (
    <section className="mt-10 space-y-6 border-t pt-6">
      <div className="panel-toolbar flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Administração de pedidos</h2>
        <button
          type="button"
          onClick={() => setAtualizacao((valor) => valor + 1)}
          disabled={carregando}
          className="rounded border px-3 py-2 disabled:opacity-60"
        >
          Atualizar
        </button>
      </div>

      {carregando && <p>Carregando dados administrativos...</p>}

      {erro && (
        <p role="alert" className="text-red-700">
          {erro}
        </p>
      )}

      {aviso && (
        <p role="status" className="text-green-700">
          {aviso}
        </p>
      )}

      <section className="grid gap-3 sm:grid-cols-2" aria-label="Resumo de vendas">
        <article className="rounded border bg-white p-4">
          <p className="text-sm text-slate-600">Ingressos aprovados</p>
          <strong className="text-2xl">{ingressosAprovados.length}</strong>
        </article>
        <article className="rounded border bg-white p-4">
          <p className="text-sm text-slate-600">
            Total arrecadado em pedidos aprovados
          </p>
          <strong className="text-2xl">
            {formatarPreco.format(valorArrecadado)}
          </strong>
          <p className="mt-1 text-xs text-slate-500">
            Inclui upgrades aprovados de open bar.
          </p>
        </article>
      </section>

      <section className="space-y-4">
        <h3 className="text-lg font-semibold">Pagamentos em análise</h3>
        <p className="text-sm">
          Confira o pagamento no extrato antes de aprovar. A decisão não é
          automática.
        </p>

        {!carregando && !erro && pedidos.length === 0 && (
          <p>Não há pedidos aguardando conferência.</p>
        )}

        {pedidos.map((pedido) => (
          <article key={pedido.id} className="space-y-3 rounded border p-4">
            <header>
              <h4 className="font-semibold">
                Pedido {pedido.id.slice(0, 8)}
              </h4>
              <p>
                Comprador: {pedido.comprador_nome} ({pedido.comprador_email})
              </p>
              <p>
                Total: {formatarPreco.format(Number(pedido.valor_total))}
              </p>
              <p>
                Pagamento informado:{' '}
                {formatarData(pedido.pagamento_informado_em)}
              </p>
            </header>

            <ul className="space-y-2">
              {pedido.ingressos.map((ingresso) => (
                <li key={ingresso.id} className="rounded border p-3">
                  <p>{ingresso.nome}</p>
                  <p>
                    Entrada incluída
                    {ingresso.openBar ? ' + open bar' : ''}
                    {' — '}
                    {formatarPreco.format(Number(ingresso.precoCobrado))}
                  </p>
                </li>
              ))}
            </ul>

            {pedido.ingressos.length === 0 && (
              <p role="alert" className="notice-error">
                Este pedido está sem ingressos associados e não pode ser
                aprovado. Confira o pagamento antes de decidir o que fazer.
              </p>
            )}

            <label className="flex flex-col gap-1">
              Motivo da recusa
              <textarea
                maxLength={500}
                value={motivos[pedido.id] || ''}
                onChange={(evento) =>
                  setMotivos((atuais) => ({
                    ...atuais,
                    [pedido.id]: evento.target.value,
                  }))
                }
                className="rounded border p-3"
                rows={2}
              />
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => decidir(pedido.id, 'aprovar')}
                disabled={enviandoId === pedido.id || pedido.ingressos.length === 0}
                className="rounded bg-green-700 px-4 py-2 text-white disabled:opacity-60"
              >
                {enviandoId === pedido.id
                  ? 'Processando...'
                  : 'Aprovar pagamento'}
              </button>

              <button
                type="button"
                onClick={() => decidir(pedido.id, 'recusar')}
                disabled={enviandoId === pedido.id}
                className="rounded bg-red-700 px-4 py-2 text-white disabled:opacity-60"
              >
                Recusar pedido
              </button>
            </div>
          </article>
        ))}
      </section>

      <section className="space-y-4">
        <h3 className="text-lg font-semibold">E-mails pendentes</h3>

        {!carregando && !erro && emailsPendentes.length === 0 && (
          <p>Não há e-mails de ingresso pendentes.</p>
        )}

        {emailsPendentes.map((pedido) => (
          <article key={pedido.id} className="space-y-3 rounded border p-4">
            <div>
              <h4 className="font-semibold">
                Pedido aprovado {pedido.id.slice(0, 8)}
              </h4>
              <p>
                Comprador: {pedido.comprador_nome} ({pedido.comprador_email})
              </p>
              <p>
                Aprovado em: {formatarData(pedido.decidido_em)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => reenviarEmail(pedido.id)}
              disabled={enviandoId === pedido.id}
              className="rounded bg-black px-4 py-2 text-white disabled:opacity-60"
            >
              {enviandoId === pedido.id
                ? 'Enviando...'
                : 'Reenviar e-mail'}
            </button>
          </article>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold">Ingressos aprovados</h3>
            <p className="text-sm text-slate-600">
              Tipo e valor do comprovante, participante, código e contato do comprador.
            </p>
          </div>
          <strong>{ingressosAprovados.length} ingressos</strong>
        </div>

        {!carregando && !erro && ingressosAprovados.length === 0 && (
          <p>Não há ingressos aprovados no momento.</p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {ingressosAprovados.map((ingresso) => (
            <article key={ingresso.id} className="space-y-2 rounded border p-4">
              <header>
                <h4 className="font-semibold">{ingresso.ingresso_nome}</h4>
                <p className="text-sm text-slate-600">
                  Comprador: {ingresso.comprador_nome}
                </p>
                <p className="break-all text-sm">
                  <a href={`mailto:${ingresso.comprador_email}`}>
                    {ingresso.comprador_email}
                  </a>
                </p>
              </header>
              <p><strong>Tipo:</strong> {ingresso.tipo}</p>
              {Number(ingresso.valor_upgrade) > 0 && (
                <p className="text-sm text-slate-600">
                  Entrada: {formatarPreco.format(Number(ingresso.valor_base))}
                  {' + upgrade open bar: '}
                  {formatarPreco.format(Number(ingresso.valor_upgrade))}
                </p>
              )}
              <p>
                <strong>Valor no comprovante:</strong>{' '}
                {formatarPreco.format(Number(ingresso.valor_comprovante))}
              </p>
              <p>
                Código:{' '}
                {ingresso.codigo
                  ? <code className="font-bold">{ingresso.codigo}</code>
                  : 'ainda não emitido'}
              </p>
              <p className="text-sm text-slate-600">
                Pedido {ingresso.pedido_id.slice(0, 8)} · aprovado em{' '}
                {formatarData(ingresso.decidido_em)}
              </p>
              <p className="text-sm font-medium">
                {ingresso.usado_em
                  ? `Entrada utilizada em ${formatarData(ingresso.usado_em)}`
                  : 'Entrada ainda não utilizada'}
              </p>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
