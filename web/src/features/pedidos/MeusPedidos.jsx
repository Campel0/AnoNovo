// Estudo: Acompanha estados de pedidos, ingressos, pagamento e upgrades.
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import DadosPix from './DadosPix.jsx';
import PassosPagamento from './PassosPagamento.jsx';
import ReferenciaPedido from './ReferenciaPedido.jsx';
import UpgradeOpenBar from './UpgradeOpenBar.jsx';

const STATUS_PEDIDO = {
  AGUARDANDO_PAGAMENTO: {
    nome: 'Aguardando Pix',
    classe: 'status-pending',
    orientacao: 'Faça o Pix e depois avise pelo botão abaixo. O pedido ainda não está aprovado.',
  },
  EM_ANALISE: {
    nome: 'Pagamento em conferência',
    classe: 'status-review',
    orientacao: 'Recebemos seu aviso. O pagamento está sendo conferido manualmente; o pedido permanece reservado durante a análise.',
  },
  APROVADO: {
    nome: 'Aprovado',
    classe: 'status-approved',
    orientacao: 'Pagamento confirmado. Apresente o código de cada participante na portaria; cada código vale uma entrada.',
  },
  RECUSADO: {
    nome: 'Pagamento não confirmado',
    classe: 'status-rejected',
    orientacao: 'A conferência não confirmou o pagamento. Veja o motivo abaixo. Se você já transferiu, fale com o suporte antes de pagar novamente.',
  },
  EXPIRADO: {
    nome: 'Pedido expirado',
    classe: 'status-expired',
    orientacao: 'O prazo terminou e este pedido não pode ser reativado. Se você já fez o Pix, fale com o suporte antes de criar outro. Se não pagou, pode fazer um novo pedido enquanto as vendas estiverem abertas.',
  },
  CANCELADO: {
    nome: 'Cancelado',
    classe: 'status-expired',
    orientacao: 'Este pedido foi cancelado. Se precisar de ajuda, fale com o suporte.',
  },
  REEMBOLSADO: {
    nome: 'Reembolsado',
    classe: 'status-expired',
    orientacao: 'O reembolso deste pedido foi registrado.',
  },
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

  return new Date(data).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  });
}

export default function MeusPedidos({ precoOpenBar }) {
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviandoId, setEnviandoId] = useState(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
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

  async function atualizarPedidos() {
    setCarregando(true);
    setErro('');
    setAviso('');

    try {
      const resultado = await api('/pedidos/meus');
      setPedidos(resultado);
      setAviso('Seus pedidos foram atualizados.');
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setCarregando(false);
    }
  }

  async function avisarPagamento(pedidoId) {
    setEnviandoId(pedidoId);
    setErro('');
    setAviso('');

    try {
      await api(`/pedidos/${pedidoId}/pagamento`, {
        method: 'POST',
      });

      setAviso('Aviso enviado. O pagamento será conferido manualmente; acompanhe o status deste pedido.');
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
    <section className="dashboard-panel mt-6 space-y-4" aria-labelledby="meus-pedidos-titulo">
      <div className="panel-toolbar flex items-center justify-between gap-3">
        <div>
          <span className="section-kicker">ACOMPANHAMENTO</span>
          <h2 id="meus-pedidos-titulo" className="text-xl font-semibold">Meus pedidos</h2>
        </div>
        <button
          type="button"
          onClick={atualizarPedidos}
          disabled={carregando}
          className="button-outline disabled:opacity-60"
        >
          {carregando ? 'Atualizando…' : 'Atualizar pedidos'}
        </button>
      </div>

      {carregando && <p role="status">Carregando seus pedidos…</p>}

      {erro && (
        <p role="alert" aria-live="assertive" className="notice-error">
          {erro}
        </p>
      )}

      {aviso && (
        <p role="status" aria-live="polite" className="success-feedback">
          {aviso}
        </p>
      )}

      {!carregando && !erro && pedidos.length === 0 && (
        <div className="empty-state">
          <h3>Você ainda não tem pedidos</h3>
          <p>Quando fizer uma compra, ela aparecerá aqui para você acompanhar.</p>
        </div>
      )}

      <div className="order-list">
        {pedidos.map((pedido) => {
          const status = STATUS_PEDIDO[pedido.status] || {
            nome: pedido.status,
            classe: 'status-expired',
            orientacao: 'Consulte o suporte se precisar de ajuda com este pedido.',
          };
          const upgrade = Boolean(pedido.upgrade_ingresso_id);

          return (
            <article key={pedido.id} className="order-card">
              <header className="order-header">
                <div>
                  <p className="order-eyebrow">{upgrade ? 'Adicional de open bar' : 'Pedido'}</p>
                  <ReferenciaPedido pedidoId={pedido.id} compact />
                </div>
                <span
                  className={`status-badge ${status.classe}`}
                  aria-label={`Status do pedido: ${status.nome}`}
                >
                  {status.nome}
                </span>
              </header>

              <div className="order-facts">
                <p>
                  <span>Valor total</span>
                  <strong>{formatarPreco.format(Number(pedido.valor_total))}</strong>
                </p>
                <p>
                  <span>Criado em</span>
                  <strong>{formatarData(pedido.criado_em)}</strong>
                </p>
              </div>

              <p className="order-guidance">{status.orientacao}</p>

              {pedido.status === 'AGUARDANDO_PAGAMENTO' && (
                <div className="payment-panel">
                  <p className="payment-expiration">
                    Pague e informe até <strong>{formatarData(pedido.expira_em)}</strong>.
                  </p>
                  <DadosPix
                    recebedor={pedido.recebedor_pix}
                    banco={pedido.banco_pix}
                    chave={pedido.chave_pix}
                  />
                  <PassosPagamento expiraEm={pedido.expira_em} naTelaDePedidos />
                  <button
                    type="button"
                    onClick={() => avisarPagamento(pedido.id)}
                    disabled={enviandoId === pedido.id}
                    className="button-primary payment-confirm-button disabled:opacity-60"
                  >
                    {enviandoId === pedido.id
                      ? 'Enviando aviso…'
                      : 'Já fiz o Pix — avisar para conferência'}
                  </button>
                </div>
              )}

              {pedido.status === 'EM_ANALISE' && pedido.pagamento_informado_em && (
                <p className="field-hint">
                  Aviso enviado em {formatarData(pedido.pagamento_informado_em)}.
                </p>
              )}

              {pedido.status === 'RECUSADO' && pedido.motivo_decisao && (
                <p className="notice-error">
                  <strong>Motivo informado:</strong> {pedido.motivo_decisao}
                </p>
              )}

              {['RECUSADO', 'CANCELADO', 'EXPIRADO'].includes(pedido.status) && (
                <a
                  className="support-link"
                  href={`https://wa.me/5561992308433?text=${encodeURIComponent(`Olá, preciso de ajuda com o pedido ${pedido.id.slice(0, 8)}.`)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Falar com o suporte no WhatsApp
                </a>
              )}

              <section className="order-tickets" aria-label="Ingressos deste pedido">
                <h4>{upgrade ? 'Ingresso relacionado' : 'Participantes'}</h4>
                {pedido.ingressos.map((ingresso) => (
                  <article key={ingresso.id} className="ticket-summary">
                    <div>
                      <p className="ticket-holder">{ingresso.nome}</p>
                      <p className="ticket-type">
                        Entrada{ingresso.openBar ? ' + open bar' : ''}
                      </p>
                    </div>

                    {pedido.status === 'APROVADO' && (
                      <div className="ticket-code-block">
                        <span>Código de acesso</span>
                        {ingresso.codigo ? (
                          <code className="ticket-code">{ingresso.codigo}</code>
                        ) : (
                          <span className="field-hint">Ainda sendo emitido</span>
                        )}
                      </div>
                    )}

                    {ingresso.usadoEm && (
                      <p className="ticket-used" role="status">
                        Entrada utilizada em {formatarData(ingresso.usadoEm)}.
                      </p>
                    )}
                  </article>
                ))}
              </section>

              {pedido.status === 'APROVADO' && !upgrade && pedido.ingressos.map((ingresso) => (
                !ingresso.openBar && !temUpgradeAtivo(ingresso.id) && (
                  <UpgradeOpenBar
                    key={`upgrade-${ingresso.id}`}
                    ingresso={ingresso}
                    preco={precoOpenBar}
                    onCriado={() => setAtualizacao((valor) => valor + 1)}
                  />
                )
              ))}
            </article>
          );
        })}
      </div>
    </section>
  );
}
