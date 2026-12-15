import { useState } from 'react';
import { api } from '../../lib/api.js';
import DadosPix from './DadosPix.jsx';

const formatarPreco = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export default function UpgradeOpenBar({ ingresso, preco, onCriado }) {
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
      const resultado = await api(
        `/ingressos/${ingresso.id}/open-bar`,
        {
          method: 'POST',
          body: JSON.stringify({ aceitePolitica }),
        },
      );

      setUpgradeCriado(resultado);
      onCriado?.();
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setCarregando(false);
    }
  }

  if (upgradeCriado) {
    const { pedido, pagamento } = upgradeCriado;

    return (
      <div className="mt-3 space-y-2 rounded bg-gray-50 p-3">
        <p>
          Upgrade criado por{' '}
          <strong>
            {formatarPreco.format(Number(pedido.valor_total))}
          </strong>
          .
        </p>
        <DadosPix
          recebedor={pagamento.recebedor}
          banco={pagamento.banco}
          chave={pagamento.chavePix}
        />
        <p className="text-sm">
          O upgrade aguarda pagamento e conferência. O open bar só será
          habilitado após a aprovação.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3">
      {!aberto ? (
        <div className="space-y-2">
          <p className="text-sm">
            A entrada deste ingresso já foi comprada. Você pode adicionar o
            open bar por{' '}
            {Number.isFinite(Number(preco))
              ? formatarPreco.format(Number(preco))
              : 'o preço atual'}
            . O adicional depende do prazo de venda e da idade mínima de 18 anos
            na data da festa.
          </p>
          <button
            type="button"
            onClick={() => setAberto(true)}
            className="rounded border px-3 py-2"
          >
            Adicionar open bar
          </button>
        </div>
      ) : (
        <form onSubmit={solicitarUpgrade} className="space-y-3 rounded border p-3">
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              required
              checked={aceitePolitica}
              onChange={(evento) =>
                setAceitePolitica(evento.target.checked)
              }
              className="mt-1"
            />
            <span>
              Aceito a política de compra. Entendo que desistências não geram
              reembolso, exceto quando exigido por lei.
            </span>
          </label>

          {erro && (
            <p role="alert" className="text-red-700">
              {erro}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={carregando}
              className="rounded bg-black px-4 py-2 text-white disabled:opacity-60"
            >
              {carregando ? 'Criando upgrade...' : 'Criar upgrade'}
            </button>

            <button
              type="button"
              onClick={() => {
                setAberto(false);
                setErro('');
              }}
              disabled={carregando}
              className="rounded border px-4 py-2 disabled:opacity-60"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
