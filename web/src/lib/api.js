const URL_API = import.meta.env.PROD
  ? ''
  : import.meta.env.VITE_API_URL || 'http://localhost:3000';
const CHAVE_TOKEN = 'ano_novo_token';

export function obterToken() {
  return sessionStorage.getItem(CHAVE_TOKEN);
}

export function salvarSessao(token) {
  if (typeof token !== 'string' || token.length === 0) {
    throw new Error('A API não retornou um token válido.');
  }

  sessionStorage.setItem(CHAVE_TOKEN, token);
}

export function limparSessao() {
  sessionStorage.removeItem(CHAVE_TOKEN);
}

export async function api(caminho, opcoes = {}) {
  const cabecalhos = new Headers(opcoes.headers);
  const token = obterToken();

  if (opcoes.body && !cabecalhos.has('Content-Type')) {
    cabecalhos.set('Content-Type', 'application/json');
  }

  if (token) {
    cabecalhos.set('Authorization', `Bearer ${token}`);
  }

  const resposta = await fetch(`${URL_API}${caminho}`, {
    ...opcoes,
    headers: cabecalhos,
  });

  const texto = await resposta.text();
  let dados = null;

  if (texto) {
    try {
      dados = JSON.parse(texto);
    } catch {
      throw new Error('A API retornou uma resposta inválida.');
    }
  }

  if (!resposta.ok) {
    const erro = new Error(dados?.erro || 'Não foi possível concluir a solicitação.');
    erro.status = resposta.status;
    erro.codigo = dados?.codigo;
    erro.detalhes = dados?.detalhes;
    throw erro;
  }

  return dados;
}
