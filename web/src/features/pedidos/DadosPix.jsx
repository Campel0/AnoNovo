import { useState } from 'react';

export default function DadosPix({ recebedor, banco, chave }) {
  const [statusCopia, setStatusCopia] = useState('');

  async function copiarChave() {
    try {
      await navigator.clipboard.writeText(chave);
      setStatusCopia('Chave Pix copiada.');
    } catch {
      setStatusCopia('Não foi possível copiar automaticamente. Selecione a chave.');
    }
  }

  return (
    <div className="space-y-2 rounded border p-3">
      <p>Recebedor: {recebedor}</p>
      <p>Banco: {banco}</p>
      <div className="space-y-2">
        <p>Chave Pix</p>
        <p className="select-all break-all font-mono">{chave}</p>
        <button
          type="button"
          onClick={copiarChave}
          className="rounded border px-3 py-2 text-sm"
        >
          Copiar chave Pix
        </button>
        {statusCopia && (
          <p role="status" className="text-sm">
            {statusCopia}
          </p>
        )}
      </div>
    </div>
  );
}
