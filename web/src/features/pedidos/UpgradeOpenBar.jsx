// Estudo: Solicita open bar adicional para ingresso já aprovado.
import { useId, useState } from 'react';
import { api } from '../../lib/api.js';

const formatarPreco = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

function formatarData(data) {
  if (!data) return null;

  return new Date(data).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  });
}

export default function UpgradeOpenBar({ ingresso, preco, onCriado }) {
  const tituloId = useId();
  const [aberto, setAberto] = useState(false);
  const [aceitePolitica, setAceitePolitica] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [upgradeCriado, setUpgradeCriado] = useState(null);

  async function solicitarUpgrade(evento) {
    evento.preventDefault();
    setErro('');
    setCarregando(true);

    try {
      const resultado = await api(`/ingressos/${ingresso.id}/open-bar`, {
        method: 'POST',
        body: JSON.stringify({ aceitePolitica }),
      });

      setUpgradeCriado(resultado);
      onCriado?.();
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setCarregando(false);
    }
  }

  if (upgradeCriado) {
    const { pedido } = upgradeCriado;

    return (
      <section className="upgrade-success mt-3 space-y-3" aria-labelledby={tituloId}>
        <div>
          <h4 id={tituloId}>Pedido de open bar criado</h4>
          <p role="status" aria-live="polite">
            Ele já aparece na lista de pedidos. Use aquele pedido para conferir
            os dados do Pix e avisar depois de transferir.
          </p>
        </div>
        <div className="purchase-summary">
          <p>
            Valor do adicional <strong>{formatarPreco.format(Number(pedido.valor_total))}</strong>
          </p>
          {pedido.expira_em && (
            <p>
              Prazo para pagamento <strong>{formatarData(pedido.expira_em)}</strong>
            </p>
          )}
        </div>
        <p className="field-hint">
          O open bar só será liberado depois que o pagamento do adicional for aprovado.
        </p>
      </section>
    );
  }

  return (
    <section className="upgrade-option mt-3" aria-labelledby={tituloId}>
      {!aberto ? (
        <div className="space-y-2">
          <h4 id={tituloId}>Quer adicionar open bar?</h4>
          <p className="field-hint">
            A entrada deste participante já está aprovada. Você pode pedir o
            adicional por{' '}
            {Number.isFinite(Number(preco)) && Number(preco) > 0
              ? formatarPreco.format(Number(preco))
              : 'o preço atual'}
            . Disponível para maiores de 18 anos na data da festa, dentro do
            prazo e sujeito à disponibilidade.
          </p>
          <button
            type="button"
            onClick={() => setAberto(true)}
            className="button-outline"
          >
            Adicionar open bar
          </button>
        </div>
      ) : (
        <form onSubmit={solicitarUpgrade} className="upgrade-form space-y-3">
          <h4 id={tituloId}>Confirmar adicional de open bar</h4>
          <p>
            Valor: <strong>
              {Number.isFinite(Number(preco)) && Number(preco) > 0
                ? formatarPreco.format(Number(preco))
                : 'valor exibido no pedido'}
            </strong>. O adicional é para este ingresso e será liberado após a
            confirmação do pagamento.
          </p>

          <label className="policy-accept flex items-start gap-2">
            <input
              type="checkbox"
              required
              checked={aceitePolitica}
              onChange={(evento) => setAceitePolitica(evento.target.checked)}
            />
            <span>
              Aceito a política de compra. Entendo que desistências não geram
              reembolso, exceto quando exigido por lei.
            </span>
          </label>

          {erro && (
            <p role="alert" aria-live="assertive" className="notice-error">
              {erro}
            </p>
          )}

          <div className="form-actions">
            <button
              type="submit"
              disabled={carregando}
              className="button-primary disabled:opacity-60"
            >
              {carregando ? 'Criando pedido…' : 'Criar pedido de open bar'}
            </button>

            <button
              type="button"
              onClick={() => {
                setAberto(false);
                setErro('');
              }}
              disabled={carregando}
              className="button-outline disabled:opacity-60"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
