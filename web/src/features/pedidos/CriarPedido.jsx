// Estudo: Formulário de compra, limite por conta, resumo e instruções do Pix.
import { useEffect, useId, useRef, useState } from 'react';
import { api } from '../../lib/api.js';
import DadosPix from './DadosPix.jsx';
import PassosPagamento from './PassosPagamento.jsx';
import ReferenciaPedido from './ReferenciaPedido.jsx';

const TIPOS = [
  { valor: 'entrada', nome: 'Entrada' },
  { valor: 'combo', nome: 'Entrada + open bar' },
];

const LIMITE_INGRESSOS_POR_CONTA = 5;
const STATUS_CONSUMEM_LIMITE = new Set([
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

function novoIngresso() {
  return {
    id: crypto.randomUUID(),
    nome: '',
    dataNascimento: '',
    tipo: 'entrada',
  };
}

export default function CriarPedido({ precos = [], onVerPedidos }) {
  const tituloId = useId();
  const resultadoRef = useRef(null);
  const [ingressosAtivos, setIngressosAtivos] = useState(null);
  const [carregandoLimite, setCarregandoLimite] = useState(true);
  const [erroLimite, setErroLimite] = useState('');
  const [tentativaLimite, setTentativaLimite] = useState(0);
  const [ingressos, setIngressos] = useState([novoIngresso()]);
  const [aceitePolitica, setAceitePolitica] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [pedidoCriado, setPedidoCriado] = useState(null);

  const valores = Object.fromEntries(
    precos.map(({ item, valor }) => [item, Number(valor)]),
  );

  const precosConfigurados = ['entrada', 'open_bar', 'combo'].every(
    (item) => Number.isFinite(valores[item]) && valores[item] > 0,
  );

  const total = ingressos.reduce(
    (soma, ingresso) => soma + (valores[ingresso.tipo] || 0),
    0,
  );
  const ingressosRestantes = ingressosAtivos === null
    ? null
    : Math.max(0, LIMITE_INGRESSOS_POR_CONTA - ingressosAtivos);

  useEffect(() => {
    let ativo = true;

    async function consultarLimite() {
      setCarregandoLimite(true);
      setErroLimite('');

      try {
        const pedidos = await api('/pedidos/meus');
        const quantidade = pedidos.reduce((totalAtivo, pedido) => {
          if (
            pedido.upgrade_ingresso_id ||
            !STATUS_CONSUMEM_LIMITE.has(pedido.status)
          ) {
            return totalAtivo;
          }

          return totalAtivo + (Array.isArray(pedido.ingressos)
            ? pedido.ingressos.length
            : 0);
        }, 0);

        if (ativo) setIngressosAtivos(quantidade);
      } catch (falha) {
        if (ativo) setErroLimite(falha.message);
      } finally {
        if (ativo) setCarregandoLimite(false);
      }
    }

    consultarLimite();

    return () => {
      ativo = false;
    };
  }, [tentativaLimite]);

  useEffect(() => {
    if (pedidoCriado) resultadoRef.current?.focus();
  }, [pedidoCriado]);

  function atualizarIngresso(id, campo, valor) {
    setIngressos((atuais) =>
      atuais.map((ingresso) =>
        ingresso.id === id
          ? { ...ingresso, [campo]: valor }
          : ingresso,
      ),
    );
  }

  function adicionarIngresso() {
    if (ingressos.length < Math.min(5, ingressosRestantes || 0)) {
      setIngressos((atuais) => [...atuais, novoIngresso()]);
    }
  }

  function removerIngresso(id) {
    if (ingressos.length > 1) {
      setIngressos((atuais) =>
        atuais.filter((ingresso) => ingresso.id !== id),
      );
    }
  }

  async function enviarPedido(evento) {
    evento.preventDefault();
    setErro('');
    setCarregando(true);

    try {
      const resultado = await api('/pedidos', {
        method: 'POST',
        body: JSON.stringify({
          ingressos: ingressos.map(({ nome, dataNascimento, tipo }) => ({
            nome,
            dataNascimento,
            tipo,
          })),
          aceitePolitica,
        }),
      });

      setPedidoCriado(resultado);
    } catch (falha) {
      const mensagens = falha.detalhes
        ?.map((detalhe) => detalhe.mensagem)
        .filter(Boolean);

      setErro(mensagens?.length ? mensagens.join(' ') : falha.message);
    } finally {
      setCarregando(false);
    }
  }

  if (pedidoCriado) {
    const { pedido, pagamento } = pedidoCriado;

    return (
      <section
        ref={resultadoRef}
        tabIndex={-1}
        className="dashboard-panel purchase-success mt-6 space-y-4"
        aria-labelledby={tituloId}
      >
        <div className="success-heading">
          <span className="success-icon" aria-hidden="true">✓</span>
          <div>
            <h2 id={tituloId}>Pedido criado</h2>
            <p role="status" aria-live="polite">
              Falta fazer o Pix e avisar pelo site para iniciar a conferência.
            </p>
          </div>
        </div>

        <ReferenciaPedido pedidoId={pedido.id} />

        <div className="purchase-summary" aria-label="Resumo do pedido">
          <p>
            Valor total <strong>{formatarPreco.format(Number(pedido.valor_total))}</strong>
          </p>
          <p>
            Prazo para pagamento <strong>{formatarData(pedido.expira_em)}</strong>
          </p>
        </div>

        <DadosPix
          recebedor={pagamento.recebedor}
          banco={pagamento.banco}
          chave={pagamento.chavePix}
        />
        <PassosPagamento expiraEm={pedido.expira_em} />

        {onVerPedidos && (
          <button
            type="button"
            className="button-primary"
            onClick={onVerPedidos}
          >
            Ir para Meus pedidos
          </button>
        )}
      </section>
    );
  }

  if (carregandoLimite || erroLimite || ingressosRestantes === 0) {
    return (
      <section className="dashboard-panel purchase-limit-panel mt-6 space-y-3">
        <span className="section-kicker">COMPRA</span>
        <h2>Comprar ingressos</h2>

        {carregandoLimite && (
          <p role="status">Conferindo quantos ingressos sua conta ainda pode pedir…</p>
        )}

        {erroLimite && !carregandoLimite && (
          <>
            <p role="alert" aria-live="assertive" className="notice-error">
              Não foi possível conferir seu limite de ingressos. Tente novamente
              antes de preencher o pedido.
            </p>
            <button
              type="button"
              className="button-outline"
              onClick={() => setTentativaLimite((valor) => valor + 1)}
            >
              Tentar novamente
            </button>
          </>
        )}

        {ingressosRestantes === 0 && !carregandoLimite && !erroLimite && (
          <>
            <p className="order-guidance">
              Sua conta já atingiu o limite de cinco ingressos ativos. Pedidos
              aprovados, em análise ou aguardando pagamento contam para esse
              limite.
            </p>
            {onVerPedidos && (
              <button
                type="button"
                className="button-primary"
                onClick={onVerPedidos}
              >
                Ir para Meus pedidos
              </button>
            )}
          </>
        )}
      </section>
    );
  }

  return (
    <section className="dashboard-panel purchase-panel mt-6 space-y-4">
      <header className="purchase-heading">
        <div>
          <span className="section-kicker">COMPRA</span>
          <h2>Comprar ingressos</h2>
        </div>
        <p>
          {ingressosRestantes} {ingressosRestantes === 1 ? 'ingresso disponível' : 'ingressos disponíveis'}
        </p>
      </header>

      <p className="purchase-intro">
        Você já tem {ingressosAtivos} de {LIMITE_INGRESSOS_POR_CONTA} ingressos
        ativos. Preencha os dados de cada participante. Todos os tipos incluem
        entrada; o open bar é opcional.
      </p>

      <form
        onSubmit={enviarPedido}
        className="purchase-form space-y-4"
        aria-describedby={erro ? 'compra-erro' : undefined}
      >
        {ingressos.map((ingresso, indice) => {
          const nomeId = `ingresso-${ingresso.id}-nome`;
          const nascimentoId = `ingresso-${ingresso.id}-nascimento`;
          const tipoId = `ingresso-${ingresso.id}-tipo`;

          return (
            <fieldset
              key={ingresso.id}
              className="ticket-fieldset space-y-3 rounded border p-4"
            >
              <legend className="px-1 font-medium">
                Participante {indice + 1}
              </legend>

              <label htmlFor={nomeId} className="flex flex-col gap-1">
                Nome completo
                <input
                  id={nomeId}
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="off"
                  value={ingresso.nome}
                  onChange={(evento) =>
                    atualizarIngresso(ingresso.id, 'nome', evento.target.value)
                  }
                  className="rounded border p-3"
                />
              </label>

              <label htmlFor={nascimentoId} className="flex flex-col gap-1">
                Data de nascimento
                <input
                  id={nascimentoId}
                  type="date"
                  required
                  autoComplete="off"
                  value={ingresso.dataNascimento}
                  onChange={(evento) =>
                    atualizarIngresso(
                      ingresso.id,
                      'dataNascimento',
                      evento.target.value,
                    )
                  }
                  className="rounded border p-3"
                />
              </label>

              <label htmlFor={tipoId} className="flex flex-col gap-1">
                Tipo de ingresso
                <select
                  id={tipoId}
                  value={ingresso.tipo}
                  onChange={(evento) =>
                    atualizarIngresso(ingresso.id, 'tipo', evento.target.value)
                  }
                  className="rounded border p-3"
                >
                  {TIPOS.map((tipo) => (
                    <option key={tipo.valor} value={tipo.valor}>
                      {tipo.nome}
                      {valores[tipo.valor]
                        ? ` — ${formatarPreco.format(valores[tipo.valor])}`
                        : ''}
                    </option>
                  ))}
                </select>
              </label>

              <p className="field-hint">
                O open bar também pode ser adicionado depois que a entrada for
                aprovada. É permitido somente para maiores de 18 anos na data
                da festa e depende do prazo e da disponibilidade.
              </p>

              {ingressos.length > 1 && (
                <button
                  type="button"
                  onClick={() => removerIngresso(ingresso.id)}
                  className="text-sm underline"
                  aria-label={`Remover participante ${indice + 1}`}
                >
                  Remover participante
                </button>
              )}
            </fieldset>
          );
        })}

        {ingressos.length < Math.min(5, ingressosRestantes) && (
          <button
            type="button"
            onClick={adicionarIngresso}
            className="button-outline"
          >
            + Adicionar participante
          </button>
        )}

        <label className="policy-accept flex items-start gap-2">
          <input
            type="checkbox"
            required
            checked={aceitePolitica}
            onChange={(evento) => setAceitePolitica(evento.target.checked)}
          />
          <span>
            Aceito a política de compra. Entendo que o ingresso será emitido
            depois da confirmação do pagamento. Desistências não geram
            reembolso, exceto quando exigido por lei.
          </span>
        </label>

        <div className="purchase-summary" aria-live="polite">
          <p>
            {ingressos.length} {ingressos.length === 1 ? 'participante' : 'participantes'}
          </p>
          <p>
            Total <strong>{formatarPreco.format(total)}</strong>
          </p>
        </div>

        {!precosConfigurados && (
          <p role="alert" className="notice-error">
            Os preços não estão disponíveis no momento. Tente novamente mais
            tarde.
          </p>
        )}

        {erro && (
          <p id="compra-erro" role="alert" aria-live="assertive" className="notice-error">
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={carregando || !precosConfigurados}
          className="button-primary purchase-submit disabled:opacity-60"
        >
          {carregando ? 'Criando seu pedido…' : 'Criar pedido e ver Pix'}
        </button>
      </form>
    </section>
  );
}
