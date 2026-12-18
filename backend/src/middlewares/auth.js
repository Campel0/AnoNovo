// Estudo: Valida JWT, sessão ainda vigente e carrega identidade e papel atuais do banco.
// Autentica o Bearer JWT e recarrega papel/versão de sessão do banco em cada chamada.
import { jwtVerify } from 'jose';
import { buscarPorId } from '../repositories/usuarios.repository.js';

export async function exigirLogin(req, res, next) {
  const cabecalho = req.get('authorization');

  if (!cabecalho) {
    return res.status(401).json({ erro: 'Faça login.' });
  }

  const partes = cabecalho.trim().split(/\s+/);

  if (partes.length !== 2 || partes[0].toLowerCase() !== 'bearer') {
    return res.status(401).json({ erro: 'Sessão inválida.' });
  }

  const segredo = process.env.JWT_SECRET;

  if (!segredo || Buffer.byteLength(segredo, 'utf8') < 32) {
    return next(new Error('JWT_SECRET ausente ou inválido.'));
  }

  let payload;

  try {
    // Restringe algoritmo, emissor e audiência para rejeitar tokens de outros contextos.
    const resultado = await jwtVerify(
      partes[1],
      new TextEncoder().encode(segredo),
      {
        algorithms: ['HS256'],
        issuer: 'ano-novo-api',
        audience: 'ano-novo-web',
      },
    );

    payload = resultado.payload;
  } catch {
    return res.status(401).json({ erro: 'Sessão inválida ou expirada.' });
  }

  if (
    typeof payload.sub !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.sub)
  ) {
    return res.status(401).json({ erro: 'Sessão inválida.' });
  }

  // O papel confiável vem do banco, não de um valor que o cliente possa editar no JWT.
  const usuario = await buscarPorId(payload.sub);

  if (!usuario) {
    return res.status(401).json({ erro: 'Sessão inválida.' });
  }

  // Incrementar sessao_versao invalida todos os JWTs emitidos antes da troca de senha.
  if ((payload.ver ?? 0) !== Number(usuario.sessao_versao ?? 0)) {
    return res.status(401).json({ erro: 'Sessão inválida ou encerrada.' });
  }

  req.usuario = usuario;
  return next();
}
