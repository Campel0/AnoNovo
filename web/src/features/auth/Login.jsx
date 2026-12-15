import { useEffect, useState } from 'react';
import { api, salvarSessao } from '../../lib/api.js';

const SEXOS = [
  { valor: 'feminino', rotulo: 'Feminino' },
  { valor: 'masculino', rotulo: 'Masculino' },
  { valor: 'outro', rotulo: 'Outro' },
  { valor: 'nao_informado', rotulo: 'Prefiro não informar' },
];

export default function Login({
  onAutenticado = () => window.location.reload(),
  avisoInicial = '',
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
  const [mostrarReenvio, setMostrarReenvio] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const cadastro = modo === 'cadastro';

  useEffect(() => {
    setAviso(avisoInicial);
  }, [avisoInicial]);

  async function enviarFormulario(evento) {
    evento.preventDefault();
    setErro('');
    setAviso('');
    setMostrarReenvio(false);
    setCarregando(true);

    try {
      const caminho = cadastro ? '/auth/cadastro' : '/auth/login';
      const dados = cadastro
        ? { nome, sexo, cpf, dataNascimento, email, senha }
        : { email, senha };

      const resposta = await api(caminho, {
        method: 'POST',
        body: JSON.stringify(dados),
      });

      if (cadastro) {
        setModo('login');
        setSenha('');
        setAviso(resposta.mensagem);
        return;
      }

      salvarSessao(resposta.token);
      onAutenticado(resposta.usuario);
    } catch (falha) {
      const mensagens = falha.detalhes
        ?.map((detalhe) => detalhe.mensagem)
        .filter(Boolean);

      setErro(mensagens?.length ? mensagens.join(' ') : falha.message);
      setMostrarReenvio(falha.codigo === 'EMAIL_NAO_VERIFICADO');
    } finally {
      setCarregando(false);
    }
  }

  async function reenviarVerificacao() {
    setErro('');
    setAviso('');
    setCarregando(true);

    try {
      const resposta = await api('/auth/verificacao/reenviar', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });

      setAviso(resposta.mensagem);
      setMostrarReenvio(false);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setCarregando(false);
    }
  }

  function alternarModo() {
    setModo(cadastro ? 'login' : 'cadastro');
    setErro('');
    setAviso('');
    setMostrarReenvio(false);
  }

  return (
    <main className="mx-auto mt-10 w-full max-w-md p-4">
      <form
        onSubmit={enviarFormulario}
        className="flex flex-col gap-4 rounded-lg border p-6 shadow-sm"
      >
        <h1 className="text-2xl font-bold">Ingressos de Ano Novo</h1>
        <h2 className="text-lg">
          {cadastro ? 'Criar conta' : 'Entrar na conta'}
        </h2>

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
                maxLength={14}
                placeholder="Somente números ou com pontuação"
                value={cpf}
                onChange={(evento) => setCpf(evento.target.value)}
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

        <label className="flex flex-col gap-1">
          Senha
          <input
            type="password"
            required
            minLength={cadastro ? 12 : undefined}
            autoComplete={cadastro ? 'new-password' : 'current-password'}
            value={senha}
            onChange={(evento) => setSenha(evento.target.value)}
            className="rounded border p-3"
          />
          {cadastro && (
            <span className="text-sm text-gray-600">
              Use pelo menos 12 caracteres.
            </span>
          )}
        </label>

        <button
          type="submit"
          disabled={carregando}
          className="rounded bg-black p-3 text-white disabled:opacity-60"
        >
          {carregando
            ? 'Aguarde...'
            : cadastro
              ? 'Criar conta'
              : 'Entrar'}
        </button>

        {erro && (
          <p role="alert" className="text-sm text-red-700">
            {erro}
          </p>
        )}

        {aviso && (
          <p role="status" className="text-sm text-green-700">
            {aviso}
          </p>
        )}

        {mostrarReenvio && !cadastro && (
          <button
            type="button"
            onClick={reenviarVerificacao}
            disabled={carregando}
            className="text-sm underline disabled:opacity-60"
          >
            Reenviar instruções de confirmação
          </button>
        )}

        <button
          type="button"
          onClick={alternarModo}
          className="text-sm underline"
        >
          {cadastro
            ? 'Já tem uma conta? Entrar'
            : 'Ainda não tem conta? Criar conta'}
        </button>
      </form>
    </main>
  );
}
