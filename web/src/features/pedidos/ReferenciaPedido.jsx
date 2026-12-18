// Estudo: Exibe e copia a referência curta do pedido.
import { useId, useState } from 'react';

export default function ReferenciaPedido({ pedidoId, compact = false }) {
  const referenciaId = useId();
  const [mensagem, setMensagem] = useState('');
  const referencia = `#${pedidoId.slice(0, 8)}`;

  async function copiarReferencia() {
    try {
      await navigator.clipboard.writeText(referencia);
      setMensagem('Referência copiada.');
    } catch {
      setMensagem('Não foi possível copiar. Selecione a referência para copiá-la.');
    }
  }

  return (
    <div className={compact ? 'order-reference order-reference-compact' : 'order-reference'}>
      <div>
        <span id={referenciaId}>Referência do pedido</span>
        <code className="order-reference-code select-all">{referencia}</code>
      </div>
      <button
        type="button"
        className="button-outline"
        onClick={copiarReferencia}
        aria-label={`Copiar referência ${referencia}`}
        aria-describedby={referenciaId}
      >
        Copiar
      </button>
      {mensagem && (
        <span className="copy-feedback" role="status" aria-live="polite">
          {mensagem}
        </span>
      )}
      {!compact && (
        <p className="field-hint">
          Use esta referência se precisar falar com o suporte sobre o pedido.
        </p>
      )}
    </div>
  );
}
