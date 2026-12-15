export function criarGerenciadorTransacao(conexao) {
  let aberta = false;
  let liberada = false;

  return {
    async iniciar() {
      await conexao.query('begin');
      aberta = true;
    },

    async confirmar() {
      await conexao.query('commit');
      aberta = false;
    },

    async reverter() {
      if (!aberta) return;

      try {
        await conexao.query('rollback');
        aberta = false;
      } catch {
        try {
          conexao.release(true);
        } catch {
          // A conexão pode já ter sido removida pelo pool.
        } finally {
          aberta = false;
          liberada = true;
        }
      }
    },

    liberar() {
      if (liberada) return;

      conexao.release();
      liberada = true;
    },
  };
}
