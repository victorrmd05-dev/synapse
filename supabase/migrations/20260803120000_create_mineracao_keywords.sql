-- supabase/migrations/20260803120000_create_mineracao_keywords.sql
--
-- Memoria das buscas da mineracao: evita repetir termo esgotado.
--
-- RECONSTRUIDA EM 24/12/2026. A original, com este mesmo numero, nunca foi
-- commitada e se perdeu. Colunas, tipos, nulos, padroes e a chave estrangeira
-- foram lidos do banco real. DUAS COISAS SAO ESCOLHA, nao leitura:
--   1. ON DELETE SET NULL: apagar o anuncio nao pode apagar a memoria do termo.
--   2. Policy so de LEITURA: a chave publica le esta tabela no banco real, e
--      quem escreve e o Claude Code com a service_role, que ignora RLS.
-- Se havia trava de termo unico na original, ela nao foi recuperada.

CREATE TABLE IF NOT EXISTS public.mineracao_keywords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  termo TEXT NOT NULL,
  pais TEXT NOT NULL DEFAULT 'BR',
  execucoes INTEGER NOT NULL DEFAULT 0,
  total_encontrados INTEGER NOT NULL DEFAULT 0,
  total_avaliados INTEGER NOT NULL DEFAULT 0,
  total_inseridos INTEGER NOT NULL DEFAULT 0,
  total_bloqueados INTEGER NOT NULL DEFAULT 0,
  score_medio NUMERIC,
  origem TEXT NOT NULL DEFAULT 'humano',
  derivado_de_ad_id UUID REFERENCES public.ads_minerados(id) ON DELETE SET NULL,
  notas TEXT,
  primeiro_run TIMESTAMPTZ NOT NULL DEFAULT now(),
  ultimo_run TIMESTAMPTZ NOT NULL DEFAULT now(),
  total_favoritados INTEGER NOT NULL DEFAULT 0
);

COMMENT ON COLUMN public.mineracao_keywords.origem IS
  'humano = o Fernando digitou; derivado = nasceu de um anuncio favoritado; semente = lista inicial do agente.';
COMMENT ON COLUMN public.mineracao_keywords.total_favoritados IS
  'Quantos anuncios deste termo o Fernando favoritou. E a regua de qualidade do termo.';

ALTER TABLE public.mineracao_keywords ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'mineracao_keywords' AND cmd IN ('SELECT', 'ALL')
  ) THEN
    CREATE POLICY "public_select_mineracao_keywords" ON public.mineracao_keywords
      FOR SELECT USING (true);
  END IF;
END $$;
