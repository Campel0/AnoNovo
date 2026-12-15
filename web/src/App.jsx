import { useEffect, useState } from 'react';
import Checkin from './features/portaria/Checkin.jsx';
import ConfirmarEmail from './features/auth/ConfirmarEmail.jsx';
import RedefinirSenha from './features/auth/RedefinirSenha.jsx';
import CriarPedido from './features/pedidos/CriarPedido.jsx';
import MeusPedidos from './features/pedidos/MeusPedidos.jsx';
import PedidosAdmin from './features/admin/PedidosAdmin.jsx';
import Login from './features/auth/Login.jsx';
import {
  api,
  limparSessao,
  obterToken,
} from './lib/api.js';

const NOMES_PRECOS = {
  entrada: 'Entrada',
  open_bar: 'Adicional de open bar após a compra da entrada',
  combo: 'Entrada + open bar',
};

const formatarPreco = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

function obterTokenVerificacaoDaUrl() {
  const hash = window.location.hash.slice(1);
  return new URLSearchParams(hash).get('verificar-email');
}

function obterTokenRedefinicaoDaUrl() {
  const hash = window.location.hash.slice(1);
  return new URLSearchParams(hash).get('redefinir-senha');
}

export default function App() {
  const [tokenVerificacao, setTokenVerificacao] = useState(
    obterTokenVerificacaoDaUrl,
  );
  const [tokenRedefinicao, setTokenRedefinicao] = useState(
    obterTokenRedefinicaoDaUrl,
  );
  const [avisoLogin, setAvisoLogin] = useState('');
  const [autenticado, setAutenticado] = useState(
    () => Boolean(obterToken()),
  );
  const [usuario, setUsuario] = useState(null);
  const [precos, setPrecos] = useState([]);
  const [carregando, setCarregando] = useState(
    () => Boolean(obterToken()),
  );
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!tokenVerificacao || !window.location.hash) return;

    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}`,
    );
  }, [tokenVerificacao]);

  useEffect(() => {
    if (!tokenRedefinicao || !window.location.hash) return;

    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}`,
    );
  }, [tokenRedefinicao]);

  useEffect(() => {
    if (!autenticado) {
      setUsuario(null);
      setPrecos([]);
      setCarregando(false);
      return;
    }

    let ativo = true;

    async function carregarConta() {
      setCarregando(true);
      setErro('');

      try {
        const dadosUsuario = await api('/me');

        if (ativo) setUsuario(dadosUsuario);
      } catch (falha) {
        if (!ativo) return;

        if (falha.status === 401) {
          limparSessao();
          setAutenticado(false);
          setUsuario(null);
          return;
        }

        setErro(falha.message);
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    async function carregarPrecos() {
      try {
        const dadosPrecos = await api('/precos');

        if (ativo) setPrecos(dadosPrecos);
      } catch (falha) {
        if (!ativo) return;

        if (falha.status === 401) {
          limparSessao();
          setAutenticado(false);
          setUsuario(null);
          return;
        }

        setErro(falha.message);
      }
    }

    carregarConta();
    carregarPrecos();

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
    setPrecos([]);
    setErro('');
    setAutenticado(false);
  }

  function concluirVerificacao(mensagem) {
    limparSessao();
    setUsuario(null);
    setPrecos([]);
    setAutenticado(false);
    setTokenVerificacao(null);
    setAvisoLogin(mensagem);
  }

  function concluirRedefinicao(mensagem) {
    limparSessao();
    setUsuario(null);
    setPrecos([]);
    setAutenticado(false);
    setTokenRedefinicao(null);
    setAvisoLogin(mensagem);
  }

  if (tokenRedefinicao) {
    return (
      <RedefinirSenha
        token={tokenRedefinicao}
        onConcluido={concluirRedefinicao}
        onCancelar={() => setTokenRedefinicao(null)}
      />
    );
  }

  if (tokenVerificacao) {
    return (
      <ConfirmarEmail
        token={tokenVerificacao}
        onConcluido={concluirVerificacao}
        onCancelar={() => setTokenVerificacao(null)}
      />
    );
  }

  if (!autenticado) {
    return (
      <Login
        onAutenticado={concluirLogin}
        avisoInicial={avisoLogin}
      />
    );
  }

  if (carregando) {
    return <main className="p-4">Carregando sua conta...</main>;
  }

  if (usuario?.papel === 'portaria') {
    return <Checkin onSair={sair} />;
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Ingressos de Ano Novo</h1>
          <p className="mt-2">
            {usuario
              ? `Olá, ${usuario.nome}.`
              : 'Sua conta foi carregada.'}
          </p>
        </div>

        <button onClick={sair} className="underline">
          Sair
        </button>
      </header>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Preços</h2>

        {erro && (
          <p role="alert" className="mb-3 text-red-700">
            {erro}
          </p>
        )}

        {precos.length === 0 ? (
          <p>Os preços não estão disponíveis no momento.</p>
        ) : (
          <ul className="space-y-2">
            {precos.map((preco) => (
              <li
                key={preco.item}
                className="flex justify-between rounded border p-3"
              >
                <span>{NOMES_PRECOS[preco.item] || preco.item}</span>
                <strong>{formatarPreco.format(Number(preco.valor))}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>

      <CriarPedido precos={precos} />
      <MeusPedidos
        precoOpenBar={precos.find(({ item }) => item === 'open_bar')?.valor}
      />

      {usuario?.papel === 'admin' && <PedidosAdmin />}
    </main>
  );
}
