// Estudo: Coordena sessão, rotas/telas de autenticação e navegação por perfil.
import { useEffect, useState } from 'react';
import Checkin from './features/portaria/Checkin.jsx';
import ConfirmarEmail from './features/auth/ConfirmarEmail.jsx';
import RedefinirSenha from './features/auth/RedefinirSenha.jsx';
import TelaInicial from './features/inicio/TelaInicial.jsx';
import CriarPedido from './features/pedidos/CriarPedido.jsx';
import MeusPedidos from './features/pedidos/MeusPedidos.jsx';
import PedidosAdmin from './features/admin/PedidosAdmin.jsx';
import Login from './features/auth/Login.jsx';
import {
  api,
  limparSessao,
  obterToken,
} from './lib/api.js';

function obterTokenVerificacaoDaUrl() {
  // O token vem no fragmento da URL, que não é enviado ao servidor HTTP.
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
  const [carregandoPrecos, setCarregandoPrecos] = useState(true);
  const [erroPrecos, setErroPrecos] = useState('');
  const [carregando, setCarregando] = useState(
    () => Boolean(obterToken()),
  );
  const [erro, setErro] = useState('');
  const [tela, setTela] = useState('inicio');
  const [destinoAposLogin, setDestinoAposLogin] = useState('inicio');

  useEffect(() => {
    if (!tokenVerificacao || !window.location.hash) return;

    // Remove o token do histórico do navegador depois de copiá-lo para o estado React.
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
    let ativo = true;

    async function carregarPrecos() {
      try {
        const dados = await api('/precos');
        if (ativo) setPrecos(dados);
      } catch (falha) {
        if (ativo) setErroPrecos(falha.message);
      } finally {
        if (ativo) setCarregandoPrecos(false);
      }
    }

    carregarPrecos();
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (!autenticado) {
      setUsuario(null);
      setCarregando(false);
      return;
    }

    let ativo = true;

    async function carregarConta() {
      setCarregando(true);
      setErro('');

      try {
        // Revalida o token com a API e obtém o papel atual definido no banco.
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

    carregarConta();

    return () => {
      ativo = false;
    };
  }, [autenticado]);

  function concluirLogin(dadosUsuario) {
    setUsuario(dadosUsuario);
    setErro('');
    setCarregando(false);
    setAutenticado(true);
    setTela(destinoAposLogin);
  }

  function sair() {
    // A sessão local é apagada e a navegação retorna à tela pública.
    limparSessao();
    setUsuario(null);
    setErro('');
    setAutenticado(false);
    setTela('inicio');
  }

  function concluirVerificacao(mensagem) {
    limparSessao();
    setUsuario(null);
    setAutenticado(false);
    setTokenVerificacao(null);
    setAvisoLogin(mensagem);
    setTela('login');
  }

  function concluirRedefinicao(mensagem) {
    limparSessao();
    setUsuario(null);
    setAutenticado(false);
    setTokenRedefinicao(null);
    setAvisoLogin(mensagem);
    setTela('login');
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
    if (tela !== 'login') {
      return (
        <TelaInicial
          precos={precos}
          carregandoPrecos={carregandoPrecos}
          erroPrecos={erroPrecos}
          onEntrar={() => {
            setDestinoAposLogin('inicio');
            setTela('login');
          }}
          onComprar={() => {
            setDestinoAposLogin('compra');
            setTela('login');
          }}
        />
      );
    }

    return (
      <Login
        onAutenticado={concluirLogin}
        avisoInicial={avisoLogin}
        onCancelar={() => setTela('inicio')}
      />
    );
  }

  if (carregando) {
    return <main className="p-4">Carregando sua conta...</main>;
  }

  if (usuario?.papel === 'portaria') {
    return <Checkin onSair={sair} />;
  }

  // A seção de administração só é renderizada para admin; a API também protege as rotas.
  const secoes = [
    { id: 'inicio', rotulo: 'Início' },
    { id: 'compra', rotulo: 'Comprar ingresso' },
    { id: 'pedidos', rotulo: 'Meus pedidos' },
    ...(usuario?.papel === 'admin'
      ? [{ id: 'administracao', rotulo: 'Administração' }]
      : []),
  ];

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div>
          <h1 className="text-2xl font-bold">Ingressos de Ano Novo</h1>
          <p className="mt-2">
            {usuario
              ? `Olá, ${usuario.nome}.`
              : 'Sua conta foi carregada.'}
          </p>
        </div>

        <button type="button" onClick={sair} className="underline">
          Sair
        </button>
      </header>

      <nav className="screen-nav" aria-label="Navegação principal">
        {secoes.map(({ id, rotulo }) => (
          <button
            key={id}
            type="button"
            className={tela === id ? 'screen-nav-item active' : 'screen-nav-item'}
            aria-current={tela === id ? 'page' : undefined}
            onClick={() => setTela(id)}
          >
            {rotulo}
          </button>
        ))}
      </nav>

      {erro && tela !== 'inicio' && (
        <p role="alert" className="notice-error">{erro}</p>
      )}

      {tela === 'inicio' && (
        <TelaInicial
          precos={precos}
          carregandoPrecos={carregandoPrecos}
          erroPrecos={erro || erroPrecos}
          autenticado
          mostrarCabecalho={false}
          onEntrar={() => setTela('inicio')}
          onComprar={() => setTela('compra')}
        />
      )}
      {tela === 'compra' && (
        <CriarPedido
          precos={precos}
          onVerPedidos={() => setTela('pedidos')}
        />
      )}
      {tela === 'pedidos' && (
        <MeusPedidos
          precoOpenBar={precos.find(({ item }) => item === 'open_bar')?.valor}
        />
      )}
      {tela === 'administracao' && usuario?.papel === 'admin' && (
        <PedidosAdmin />
      )}
    </main>
  );
}
