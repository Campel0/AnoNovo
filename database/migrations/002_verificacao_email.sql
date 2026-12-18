-- Estudo: Adiciona tokens de confirmação e estado verificado às contas existentes.
BEGIN;

ALTER TABLE public.usuarios
  ADD COLUMN email_verificado_em timestamptz;

-- Contas existentes preservam o acesso após a atualização da API.
UPDATE public.usuarios
   SET email_verificado_em = criado_em
 WHERE email_verificado_em IS NULL;

CREATE TABLE public.verificacoes_email (
  usuario_id uuid PRIMARY KEY
    REFERENCES public.usuarios(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE CHECK (
    token_hash ~ '^[a-f0-9]{64}$'
  ),
  criado_em timestamptz NOT NULL DEFAULT now(),
  expira_em timestamptz NOT NULL,
  CONSTRAINT verificacao_email_expiracao_valida CHECK (
    expira_em > criado_em
  )
);

CREATE INDEX verificacoes_email_expiracao_idx
  ON public.verificacoes_email (expira_em);

COMMIT;
