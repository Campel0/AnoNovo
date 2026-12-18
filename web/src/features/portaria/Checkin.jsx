// Estudo: Interface de consulta de código e confirmação de entrada na portaria.
import { useState } from 'react';
import { api } from '../../lib/api.js';

export default function Checkin({ onSair }) {
  const [codigo, setCodigo] = useState('');
  const [ingresso, setIngresso] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [entradaRegistradaAgora, setEntradaRegistradaAgora] = useState(false);

  async function consultar(evento) {
    evento.preventDefault();
    setErro('');
    setMensagem('');
    setEntradaRegistradaAgora(false);
    setIngresso(null);
    setCarregando(true);

    try {
      const resposta = await api(
        `/portaria/ingressos/${encodeURIComponent(codigo)}`,
      );

      setIngresso(resposta.ingresso);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setCarregando(false);
    }
  }

  async function registrarEntrada() {
    setErro('');
    setMensagem('');
    setCarregando(true);

    try {
      const resposta = await api(
        `/portaria/ingressos/${encodeURIComponent(codigo)}/baixa`,
        { method: 'POST' },
      );

      setIngresso({
        ...resposta.ingresso,
      });
      setEntradaRegistradaAgora(true);
      setMensagem('Entrada registrada.');
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setCarregando(false);
    }
  }

  function limparParaProximo() {
    setCodigo('');
    setIngresso(null);
    setErro('');
    setMensagem('');
    setEntradaRegistradaAgora(false);
  }

  return (
    <main className="mx-auto max-w-lg space-y-6 p-4">
      <header className="checkin-header flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Portaria — check-in</h1>
        <button type="button" onClick={onSair} className="underline">
          Sair
        </button>
      </header>

      <form onSubmit={consultar} className="flex flex-col gap-3">
        <label htmlFor="codigo-ingresso" className="font-medium">
          Código do ingresso
        </label>
        <input
          id="codigo-ingresso"
          type="text"
          required
          minLength={6}
          maxLength={6}
          autoCapitalize="characters"
          autoComplete="off"
          autoFocus
          value={codigo}
          onChange={(evento) =>
            setCodigo(evento.target.value.toUpperCase())
          }
          className="rounded border p-3 font-mono text-lg uppercase"
        />
        <button
          type="submit"
          disabled={carregando}
          className="rounded bg-black p-3 text-white disabled:opacity-60"
        >
          {carregando ? 'Consultando...' : 'Consultar ingresso'}
        </button>
      </form>

      {erro && (
        <p role="alert" className="text-red-700">
          {erro}
        </p>
      )}

      {mensagem && (
        <p role="status" className="font-semibold text-green-700">
          {mensagem}
        </p>
      )}

      {ingresso && (
        <section className="space-y-3 rounded border p-4">
          <h2 className="text-xl font-semibold">{ingresso.nome}</h2>
          <p>Entrada incluída</p>
          {ingresso.open_bar && <p>Open bar incluído</p>}

          {entradaRegistradaAgora ? (
            <p className="font-semibold text-green-700">
              Entrada registrada em{' '}
              {new Date(ingresso.usado_em).toLocaleString('pt-BR')}.
            </p>
          ) : ingresso.jaUtilizado || ingresso.usado_em ? (
            <p className="font-semibold text-red-700">
              Ingresso já utilizado em{' '}
              {new Date(ingresso.usado_em).toLocaleString('pt-BR')}.
            </p>
          ) : (
            <button
              type="button"
              onClick={registrarEntrada}
              disabled={carregando}
              className="rounded bg-green-700 p-3 text-white disabled:opacity-60"
            >
              {carregando ? 'Registrando...' : 'Registrar entrada'}
            </button>
          )}

          {(entradaRegistradaAgora || ingresso.jaUtilizado || ingresso.usado_em) && (
            <button
              type="button"
              onClick={limparParaProximo}
              className="rounded border px-4 py-2"
            >
              Próximo ingresso
            </button>
          )}
        </section>
      )}
    </main>
  );
}
