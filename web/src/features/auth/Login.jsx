// Estudo: Tela de acesso e entrada nos fluxos de cadastro/recuperação.
import { useEffect, useState } from 'react';
import { api, salvarSessao } from '../../lib/api.js';
import CampoSenha from './CampoSenha.jsx';

const SEXOS = [
  { valor: 'feminino', rotulo: 'Feminino' },
  { valor: 'masculino', rotulo: 'Masculino' },
  { valor: 'outro', rotulo: 'Outro' },
  { valor: 'nao_informado', rotulo: 'Prefiro não informar' },
];

export default function Login({
  onAutenticado = () => window.location.reload(),
  avisoInicial = '',
  onCancelar,
}) {
  const [modo, setModo] = useState('login');
  const [nome, setNome] = useState('');
  const [sexo, setSexo] = useState('nao_informado');
  const [cpf, setCpf] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState(avisoInicial);
  const [carregando, setCarregando] = useState(false);

  const cadastro = modo === 'cadastro';
  const recuperacao = modo === 'recuperacao';

  useEffect(() => {
    setAviso(avisoInicial);
  }, [avisoInicial]);

  async function enviarFormulario(evento) {
    evento.preventDefault();
    setErro('');
    setAviso('');
    setCarregando(true);

    try {
      const caminho = cadastro
        ? '/auth/cadastro'
        : recuperacao
          ? '/auth/senha/recuperar'
          : '/auth/login';
      const dados = cadastro
        ? { nome, sexo, cpf, dataNascimento, email, senha }
        : recuperacao
          ? { email }
          : { email, senha };

      const resposta = await api(caminho, {
        method: 'POST',
        body: JSON.stringify(dados),
      });

      if (cadastro) {
        setModo('login');
        setSenha('');
        setAviso(
          `${resposta.mensagem} Confira também Spam ou Lixo eletrônico. Se o e-mail não chegar, use “Não recebeu o e-mail de confirmação? Reenviar”.`,
        );
        return;
      }

      if (recuperacao) {
        setAviso(
          `${resposta.mensagem} Confira também Spam ou Lixo eletrônico.`,
        );
        return;
      }

      salvarSessao(resposta.token);
      onAutenticado(resposta.usuario);
    } catch (falha) {
      const mensagens = falha.detalhes
        ?.map((detalhe) => detalhe.mensagem)
        .filter(Boolean);

      setErro(mensagens?.length ? mensagens.join(' ') : falha.message);
    } finally {
      setCarregando(false);
    }
  }

  async function reenviarVerificacao() {
    if (!email.trim()) {
      setErro('Informe seu e-mail para solicitar a confirmação.');
      return;
    }

    setErro('');
    setAviso('');
    setCarregando(true);

    try {
      const resposta = await api('/auth/verificacao/reenviar', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });

      setAviso(
        `${resposta.mensagem} Confira a caixa de entrada, Spam e Lixo eletrônico.`,
      );
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setCarregando(false);
    }
  }

  function alternarModo() {
    setModo(modo === 'login' ? 'cadastro' : 'login');
    setErro('');
    setAviso('');
  }

  return (
    <main className="auth-page">
      <section className="auth-intro" aria-labelledby="marca-titulo">
        <span className="auth-kicker">31 DE DEZEMBRO · 2026 · 20H</span>
        <h1 id="marca-titulo">Uma virada para lembrar.</h1>
        <p>
          Garanta sua entrada para celebrar a chegada do novo ano. Depois de
          entrar, você acompanha seu pedido e seus ingressos por aqui.
        </p>
        <div className="auth-highlights" aria-label="Informações do evento">
          <span>Compra simples</span>
          <span>Pagamento via Pix</span>
          <span>Ingresso digital</span>
        </div>
      </section>

      <form
        onSubmit={enviarFormulario}
        className="auth-card"
      >
        <p className="text-sm font-semibold uppercase tracking-wider text-violet-700">
          Ingressos de Ano Novo
        </p>
        <h2>
          {cadastro
            ? 'Criar conta'
            : recuperacao
              ? 'Recuperar senha'
              : 'Entrar na conta'}
        </h2>
        <p className="-mt-2 text-sm text-slate-600">
          {cadastro
            ? 'Preencha seus dados para começar sua compra.'
            : recuperacao
              ? 'Informe seu e-mail e enviaremos as instruções de recuperação.'
              : 'Acesse sua conta para comprar e acompanhar seus ingressos.'}
        </p>

        {cadastro && (
          <>
            <label className="flex flex-col gap-1">
              Nome completo
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                value={nome}
                onChange={(evento) => setNome(evento.target.value)}
                className="rounded border p-3"
              />
            </label>

            <label className="flex flex-col gap-1">
              Sexo
              <select
                required
                value={sexo}
                onChange={(evento) => setSexo(evento.target.value)}
                className="rounded border p-3"
              >
                {SEXOS.map((opcao) => (
                  <option key={opcao.valor} value={opcao.valor}>
                    {opcao.rotulo}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              CPF
              <input
                type="text"
                required
                inputMode="numeric"
                autoComplete="off"
                maxLength={11}
                pattern="[0-9]{11}"
                placeholder="Somente números"
                value={cpf}
                onChange={(evento) => setCpf(
                  evento.target.value.replace(/\D/g, '').slice(0, 11),
                )}
                className="rounded border p-3"
              />
            </label>

            <label className="flex flex-col gap-1">
              Data de nascimento
              <input
                type="date"
                required
                autoComplete="bday"
                value={dataNascimento}
                onChange={(evento) => setDataNascimento(evento.target.value)}
                className="rounded border p-3"
              />
            </label>
          </>
        )}

        <label className="flex flex-col gap-1">
          E-mail
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(evento) => setEmail(evento.target.value)}
            className="rounded border p-3"
          />
        </label>

        {!recuperacao && (
          <div className="password-form-field">
            <CampoSenha
              id="auth-senha"
              label="Senha"
              required
              minLength={cadastro ? 6 : undefined}
              autoComplete={cadastro ? 'new-password' : 'current-password'}
              value={senha}
              onChange={(evento) => setSenha(evento.target.value)}
              describedBy={cadastro ? 'auth-senha-ajuda' : undefined}
            />
            {cadastro && (
              <span id="auth-senha-ajuda" className="text-sm text-gray-600">
                Use pelo menos 6 caracteres.
              </span>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={carregando}
          className="rounded bg-black p-3 text-white disabled:opacity-60"
        >
          {carregando
            ? 'Aguarde...'
            : cadastro
              ? 'Criar conta'
              : recuperacao
                ? 'Enviar link de recuperação'
                : 'Entrar'}
        </button>

        {erro && (
          <p role="alert" aria-live="assertive" className="notice-error text-sm">
            {erro}
          </p>
        )}

        {aviso && (
          <p role="status" aria-live="polite" className="success-feedback text-sm">
            {aviso}
          </p>
        )}

        {modo === 'login' && (
          <button
            type="button"
            onClick={() => {
              setModo('recuperacao');
              setErro('');
              setAviso('');
            }}
            className="text-sm underline"
          >
            Esqueci minha senha
          </button>
        )}

        {modo === 'login' && (
          <button
            type="button"
            onClick={reenviarVerificacao}
            disabled={carregando || !email.trim()}
            className="text-sm underline disabled:opacity-60"
          >
            Não recebeu o e-mail de confirmação? Reenviar
          </button>
        )}

        <button
          type="button"
          onClick={alternarModo}
          className="text-sm underline"
        >
          {recuperacao ? 'Voltar ao login' : cadastro
            ? 'Já tem uma conta? Entrar'
            : 'Ainda não tem conta? Criar conta'}
        </button>

        {onCancelar && (
          <button
            type="button"
            onClick={onCancelar}
            className="text-sm underline"
          >
            Voltar às informações do evento
          </button>
        )}
      </form>
    </main>
  );
}
