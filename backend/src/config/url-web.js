// Estudo: Escolhe a origem segura para links de confirmação e recuperação enviados por e-mail.
const URL_PUBLICA_PADRAO = 'https://anonovo-mu.vercel.app';

function ehLocal(url) {
  return ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
}

export function obterUrlWeb() {
  const producao = process.env.NODE_ENV === 'production';
  const configurada = process.env.WEB_URL?.trim();

  if (configurada) {
    try {
      const url = new URL(configurada);
      if (!producao || !ehLocal(url)) {
        return url.origin;
      }
    } catch {
      // Ignora WEB_URL inválida e usa o domínio público conhecido abaixo.
    }
  }

  if (producao) {
    const dominioProducao = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    return dominioProducao
      ? `https://${dominioProducao}`
      : URL_PUBLICA_PADRAO;
  }

  return 'http://localhost:5173';
}
