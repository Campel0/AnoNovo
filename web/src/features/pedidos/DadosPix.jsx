// Estudo: Mostra dados do recebedor e permite copiar a chave Pix.
import { useId, useState } from 'react';

export default function DadosPix({ recebedor, banco, chave }) {
  const tituloId = useId();
  const [statusCopia, setStatusCopia] = useState('');

  async function copiarChave() {
    try {
      await navigator.clipboard.writeText(chave);
      setStatusCopia('Chave Pix copiada.');
    } catch {
      setStatusCopia('Não foi possível copiar. Toque e segure a chave para selecioná-la.');
    }
  }

  return (
    <section className="pix-card" aria-labelledby={tituloId}>
      <h3 id={tituloId}>Dados para o Pix</h3>
      <dl className="pix-data">
        <div>
          <dt>Recebedor</dt>
          <dd>{recebedor}</dd>
        </div>
        <div>
          <dt>Banco</dt>
          <dd>{banco}</dd>
        </div>
        <div>
          <dt>Chave Pix</dt>
          <dd className="pix-key select-all">{chave}</dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={copiarChave}
        className="button-outline"
        aria-label="Copiar chave Pix para a área de transferência"
      >
        Copiar chave Pix
      </button>
      {statusCopia && (
        <p role="status" aria-live="polite" className="copy-feedback">
          {statusCopia}
        </p>
      )}
      <p className="pix-safety-note">
        <strong>Confira antes de pagar:</strong> no aplicativo do banco, confirme
        que o recebedor e o banco correspondem aos dados acima. Se aparecerem
        dados diferentes, não conclua o Pix e fale com o suporte.
      </p>
    </section>
  );
}
