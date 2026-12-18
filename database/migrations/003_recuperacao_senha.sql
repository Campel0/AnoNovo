-- Estudo: Adiciona tokens de recuperação de senha e versão para invalidar sessões.
BEGIN;

ALTER TABLE public.usuarios
  ADD COLUMN sessao_versao integer NOT NULL DEFAULT 0
    CHECK (sessao_versao >= 0);

CREATE TABLE public.recuperacoes_senha (
  usuario_id uuid PRIMARY KEY
    REFERENCES public.usuarios(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE CHECK (
    token_hash ~ '^[a-f0-9]{64}$'
  ),
  criado_em timestamptz NOT NULL DEFAULT now(),
  expira_em timestamptz NOT NULL,
  CONSTRAINT recuperacao_senha_expiracao_valida CHECK (
    expira_em > criado_em
  )
);

CREATE INDEX recuperacoes_senha_expiracao_idx
  ON public.recuperacoes_senha (expira_em);

COMMIT;
