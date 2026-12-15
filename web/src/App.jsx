import { useEffect, useState } from 'react';
import Login from './features/auth/Login.jsx';
import {
  api,
  limparSessao,
  obterToken,
} from './lib/api.js';

export default function App() {
  const [autenticado, setAutenticado] = useState(
    () => Boolean(obterToken()),
  );
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(
    () => Boolean(obterToken()),
  );
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!autenticado) {
      setUsuario(null);
      setCarregando(false);
      return;
    }

    let ativo = true;

    api('/me')
      .then((dados) => {
        if (ativo) setUsuario(dados);
      })
      .catch((falha) => {
        if (!ativo) return;

        if (falha.status === 401) {
          limparSessao();
          setAutenticado(false);
          setUsuario(null);
          return;
        }

        setErro(falha.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [autenticado]);

  function concluirLogin(dadosUsuario) {
    setUsuario(dadosUsuario);
    setErro('');
    setCarregando(false);
    setAutenticado(true);
  }

  function sair() {
    limparSessao();
    setUsuario(null);
    setErro('');
    setAutenticado(false);
  }

  if (!autenticado) {
    return <Login onAutenticado={concluirLogin} />;
  }

  if (carregando) {
    return <main className="p-4">Carregando sua conta...</main>;
  }

  return (
    <main className="p-4">
      {erro ? (
        <p role="alert" className="text-red-700">
          {erro}
        </p>
      ) : (
        <p>
          {usuario
            ? `Você entrou como ${usuario.nome} (${usuario.email}).`
            : 'Não foi possível carregar sua conta.'}
        </p>
      )}

      <button onClick={sair} className="mt-3 underline">
        Sair
      </button>
    </main>
  );
}