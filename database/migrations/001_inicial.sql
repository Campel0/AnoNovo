-- Estudo: Esquema inicial: papéis, estados, usuários, preços, festa, pedidos e ingressos.
BEGIN;

CREATE TYPE public.papel AS ENUM (
  'convidado',
  'admin',
  'portaria'
);

CREATE TYPE public.status_pedido AS ENUM (
  'AGUARDANDO_PAGAMENTO',
  'EM_ANALISE',
  'APROVADO',
  'RECUSADO',
  'EXPIRADO',
  'CANCELADO',
  'REEMBOLSADO'
);

CREATE TABLE public.usuarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL CHECK (length(trim(nome)) > 1),
  sexo text NOT NULL CHECK (
    sexo IN ('feminino', 'masculino', 'outro', 'nao_informado')
  ),
  cpf varchar(11) NOT NULL UNIQUE CHECK (cpf ~ '^[0-9]{11}$'),
  data_nascimento date NOT NULL,
  email text NOT NULL UNIQUE CHECK (
    email = lower(trim(email))
    AND length(trim(email)) > 3
  ),
  senha_hash text NOT NULL CHECK (length(trim(senha_hash)) > 0),
  papel public.papel NOT NULL DEFAULT 'convidado',
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.precos (
  item text PRIMARY KEY CHECK (item IN ('entrada', 'open_bar', 'combo')),
  valor numeric(8, 2) NOT NULL CHECK (valor > 0)
);

INSERT INTO public.precos (item, valor) VALUES
  ('entrada', 15.00),
  ('open_bar', 25.00),
  ('combo', 35.00);

CREATE TABLE public.configuracao (
  id boolean PRIMARY KEY DEFAULT true CHECK (id IS TRUE),
  capacidade integer NOT NULL CHECK (capacidade > 0),
  vendas_ate timestamptz NOT NULL,
  data_festa date NOT NULL,
  inicio_festa timestamptz NOT NULL,
  fim_open_bar timestamptz NOT NULL,
  recebedor_pix text,
  chave_pix text,
  CONSTRAINT configuracao_horarios_validos CHECK (
    vendas_ate < inicio_festa
    AND fim_open_bar > inicio_festa
  ),
  CONSTRAINT configuracao_pix_completo CHECK (
    (recebedor_pix IS NULL AND chave_pix IS NULL)
    OR (
      recebedor_pix IS NOT NULL
      AND length(trim(recebedor_pix)) > 0
      AND chave_pix IS NOT NULL
      AND length(trim(chave_pix)) > 0
    )
  )
);

-- Os dados Pix ficam sem configuração até o organizador informar os valores reais.
-- A API deve impedir a criação de pedidos enquanto recebedor_pix/chave_pix forem nulos.
INSERT INTO public.configuracao (
  id,
  capacidade,
  vendas_ate,
  data_festa,
  inicio_festa,
  fim_open_bar,
  recebedor_pix,
  chave_pix
) VALUES (
  true,
  150,
  '2026-12-30 23:59:59-03',
  '2026-12-31',
  '2026-12-31 21:00:00-03',
  '2027-01-01 02:00:00-03',
  NULL,
  NULL
);

CREATE TABLE public.pedidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  comprador_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  valor_total numeric(8, 2) NOT NULL CHECK (valor_total > 0),
  status public.status_pedido NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO',
  aceite_politica_em timestamptz NOT NULL,
  versao_politica text NOT NULL CHECK (length(trim(versao_politica)) > 0),
  criado_em timestamptz NOT NULL DEFAULT now(),
  expira_em timestamptz NOT NULL DEFAULT now() + interval '24 hours',
  pagamento_informado_em timestamptz,
  decidido_em timestamptz,
  decidido_por uuid REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  motivo_decisao text,
  valor_reembolsado numeric(8, 2),
  reembolsado_em timestamptz,
  email_enviado_em timestamptz,
  CONSTRAINT pedido_expiracao_valida CHECK (expira_em > criado_em),
  CONSTRAINT pedido_decisao_coerente CHECK (
    (
      status IN ('APROVADO', 'RECUSADO', 'CANCELADO', 'REEMBOLSADO')
      AND decidido_em IS NOT NULL
      AND decidido_por IS NOT NULL
    )
    OR (
      status NOT IN ('APROVADO', 'RECUSADO', 'CANCELADO', 'REEMBOLSADO')
      AND decidido_em IS NULL
      AND decidido_por IS NULL
    )
  ),
  CONSTRAINT pedido_motivo_decisao_coerente CHECK (
    (
      status IN ('RECUSADO', 'CANCELADO', 'REEMBOLSADO')
      AND motivo_decisao IS NOT NULL
      AND length(trim(motivo_decisao)) > 0
    )
    OR (
      status NOT IN ('RECUSADO', 'CANCELADO', 'REEMBOLSADO')
      AND motivo_decisao IS NULL
    )
  ),
  CONSTRAINT pedido_reembolso_coerente CHECK (
    (
      status = 'REEMBOLSADO'
      AND valor_reembolsado = valor_total
      AND reembolsado_em IS NOT NULL
      AND valor_reembolsado > 0
    )
    OR (
      status <> 'REEMBOLSADO'
      AND valor_reembolsado IS NULL
      AND reembolsado_em IS NULL
    )
  )
);

CREATE TABLE public.ingressos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES public.pedidos(id) ON DELETE RESTRICT,
  nome text NOT NULL CHECK (length(trim(nome)) > 1),
  data_nascimento date NOT NULL,
  open_bar boolean NOT NULL DEFAULT false,
  preco_cobrado numeric(8, 2) NOT NULL CHECK (preco_cobrado > 0),
  codigo varchar(6) UNIQUE,
  usado_em timestamptz,
  baixado_por uuid REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  CONSTRAINT ingresso_codigo_formato CHECK (
    codigo IS NULL OR codigo ~ '^[2-9A-HJ-NP-Z]{6}$'
  ),
  CONSTRAINT ingresso_baixa_coerente CHECK (
    (usado_em IS NULL AND baixado_por IS NULL)
    OR (usado_em IS NOT NULL AND baixado_por IS NOT NULL)
  )
);

-- Pedidos de upgrade não criam ingresso novo; apontam para o ingresso existente.
ALTER TABLE public.pedidos
  ADD COLUMN upgrade_ingresso_id uuid
  REFERENCES public.ingressos(id) ON DELETE RESTRICT;

CREATE UNIQUE INDEX pedido_upgrade_ativo_por_ingresso
  ON public.pedidos (upgrade_ingresso_id)
  WHERE upgrade_ingresso_id IS NOT NULL
    AND status IN ('AGUARDANDO_PAGAMENTO', 'EM_ANALISE', 'APROVADO');

CREATE INDEX pedidos_comprador_criado_idx
  ON public.pedidos (comprador_id, criado_em DESC);

CREATE INDEX pedidos_status_criado_idx
  ON public.pedidos (status, criado_em DESC);

CREATE INDEX pedidos_expiracao_idx
  ON public.pedidos (expira_em)
  WHERE status = 'AGUARDANDO_PAGAMENTO';

CREATE INDEX ingressos_pedido_idx
  ON public.ingressos (pedido_id);

CREATE FUNCTION public.validar_open_bar_maioridade()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_data_festa date;
BEGIN
  IF NOT NEW.open_bar THEN
    RETURN NEW;
  END IF;

  SELECT c.data_festa
    INTO v_data_festa
    FROM public.configuracao AS c
   WHERE c.id IS TRUE;

  IF v_data_festa IS NULL THEN
    RAISE EXCEPTION 'A data da festa não está configurada.'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.data_nascimento > (v_data_festa - interval '18 years')::date THEN
    RAISE EXCEPTION 'Open bar exige 18 anos completos na data da festa.'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER ingresso_open_bar_maioridade
  BEFORE INSERT OR UPDATE OF data_nascimento, open_bar
  ON public.ingressos
  FOR EACH ROW
  EXECUTE FUNCTION public.validar_open_bar_maioridade();

COMMIT;
