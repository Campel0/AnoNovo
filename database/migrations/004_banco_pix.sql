-- Estudo: Adiciona o banco do recebedor e exige conjunto de dados Pix consistente.
BEGIN;

ALTER TABLE public.configuracao
  ADD COLUMN IF NOT EXISTS banco_pix text;

ALTER TABLE public.configuracao
  DROP CONSTRAINT IF EXISTS configuracao_pix_completo;

ALTER TABLE public.configuracao
  ADD CONSTRAINT configuracao_pix_completo CHECK (
    (
      recebedor_pix IS NULL
      AND chave_pix IS NULL
      AND banco_pix IS NULL
    )
    OR (
      recebedor_pix IS NOT NULL
      AND length(trim(recebedor_pix)) > 0
      AND chave_pix IS NOT NULL
      AND length(trim(chave_pix)) > 0
      AND banco_pix IS NOT NULL
      AND length(trim(banco_pix)) > 0
    )
  );

COMMIT;
