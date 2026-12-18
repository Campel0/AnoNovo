// Estudo: Autoriza apenas os papéis declarados pela rota após autenticação bem-sucedida.
export function exigirPapel(...papeisPermitidos) {
  return function verificarPapel(req, res, next) {
    if (!req.usuario) {
      return res.status(401).json({ erro: 'Faça login.' });
    }

    if (!papeisPermitidos.includes(req.usuario.papel)) {
      return res.status(403).json({
        erro: 'Você não tem permissão para esta ação.',
      });
    }

    return next();
  };
}
