import { useState } from 'react';
import { api } from '../../lib/api.js';

export default function RedefinirSenha({ token, onConcluido, onCancelar }) {
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function enviarFormulario(evento) {
    evento.preventDefault();
    setErro('');

    if (senha !== confirmacao) {
      setErro('As senhas não coincidem.');
      return;
    }

    setCarregando(true);

    try {
      const resposta = await api('/auth/senha/redefinir', {
        method: 'POST',
        body: JSON.stringify({ token, senha }),
      });

      onConcluido(resposta.mensagem);
    } catch (falha) {
      const mensagens = falha.detalhes
        ?.map((detalhe) => detalhe.mensagem)
        .filter(Boolean);
      setErro(mensagens?.length ? mensagens.join(' ') : falha.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="mx-auto mt-10 w-full max-w-md p-4">
      <form
        onSubmit={enviarFormulario}
        className="flex flex-col gap-4 rounded-lg border p-6 shadow-sm"
      >
        <h1 className="text-2xl font-bold">Criar nova senha</h1>
        <p>Escolha uma senha com pelo menos 12 caracteres.</p>

        <label className="flex flex-col gap-1">
          Nova senha
          <input
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
            value={senha}
            onChange={(evento) => setSenha(evento.target.value)}
            className="rounded border p-3"
          />
        </label>

        <label className="flex flex-col gap-1">
          Confirme a nova senha
          <input
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
            value={confirmacao}
            onChange={(evento) => setConfirmacao(evento.target.value)}
            className="rounded border p-3"
          />
        </label>

        {erro && (
          <p role="alert" className="text-sm text-red-700">
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={carregando}
          className="rounded bg-black p-3 text-white disabled:opacity-60"
        >
          {carregando ? 'Salvando...' : 'Salvar nova senha'}
        </button>

        <button
          type="button"
          onClick={onCancelar}
          disabled={carregando}
          className="text-sm underline disabled:opacity-60"
        >
          Voltar ao login
        </button>
      </form>
    </main>
  );
}
