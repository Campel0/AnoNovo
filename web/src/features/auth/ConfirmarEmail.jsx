// Estudo: Confirma endereço usando o token recebido no link de e-mail.
import { useState } from 'react';
import { api } from '../../lib/api.js';

export default function ConfirmarEmail({
  token,
  onConcluido,
  onCancelar,
}) {
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function confirmar() {
    setErro('');
    setCarregando(true);

    try {
      const resposta = await api('/auth/verificar-email', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });

      onConcluido(resposta.mensagem);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="mx-auto mt-10 w-full max-w-md space-y-4 p-4">
      <section className="space-y-4 rounded-lg border p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Confirmar e-mail</h1>
        <p>Confirme que você controla o endereço usado no cadastro.</p>

        {erro && (
          <p role="alert" className="text-sm text-red-700">
            {erro}
          </p>
        )}

        <button
          type="button"
          onClick={confirmar}
          disabled={carregando}
          className="w-full rounded bg-black p-3 text-white disabled:opacity-60"
        >
          {carregando ? 'Confirmando...' : 'Confirmar e-mail'}
        </button>

        <button
          type="button"
          onClick={onCancelar}
          disabled={carregando}
          className="w-full text-sm underline disabled:opacity-60"
        >
          Voltar ao login
        </button>
      </section>
    </main>
  );
}
