-- supabase/migrations/20260603000100_create_pipeline_tables.sql
--
-- As seis tabelas da esteira: ads_minerados, campanhas_producao e workflow_*.
--
-- ESCRITA EM 24/12/2026, com data retroativa DE PROPOSITO. Elas foram criadas a
-- mao no banco original (banco_de_dados/setup_supabase_*.sql) e nunca entraram
-- em migrations/. Num banco novo, 20260625120000 cria policies nelas e quebraria
-- com "relation does not exist" — por isso esta precisa rodar antes.
--
-- Tipos, nulos, padroes e chaves estrangeiras conferidos contra o banco real.
-- Os indices vem do SQL original; nao foi conferido se todos existem la.
--
-- As colunas adicionadas depois (favorito, creative_hash, prompts_*, status...)
-- continuam nas migrations delas. RLS fica ligado aqui; as policies e o Realtime
-- vem em 20260625120000 e 20260625120100.
--
-- Idempotente: num banco que ja tem as tabelas, nao apaga nem altera dados.

CREATE TABLE IF NOT EXISTS public.ads_minerados (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

  -- Identificacao do anuncio
  ad_archive_id TEXT UNIQUE NOT NULL,
  page_id TEXT,
  page_name TEXT,
  is_active BOOLEAN DEFAULT true,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  collation_count INTEGER DEFAULT 1,
  publisher_platform TEXT[],
  ad_library_url TEXT,

  -- Conteudo (snapshot.*)
  ad_title TEXT,
  ad_copy TEXT,
  caption TEXT,
  link_description TEXT,
  cta_text TEXT,
  cta_type TEXT,
  display_format TEXT,

  -- Links e midia
  link_url TEXT,
  image_url TEXT,
  image_resized_url TEXT,
  video_urls TEXT[],
  extra_image_urls TEXT[],
  cards_json JSONB,

  -- Pagina anunciante
  page_profile_pic_url TEXT,
  page_like_count INTEGER,
  page_categories TEXT[],
  brazil_tax_id TEXT,

  -- Mineracao
  pais_codigo TEXT DEFAULT 'BR',
  query_busca TEXT,
  data_mineracao TIMESTAMPTZ DEFAULT now(),
  raw_json JSONB,

  -- Avaliacao
  categoria_ia TEXT,
  score_escala DOUBLE PRECISION,
  notas_ia TEXT
);

CREATE INDEX IF NOT EXISTS idx_ad_archive_id ON public.ads_minerados (ad_archive_id);
CREATE INDEX IF NOT EXISTS idx_page_id ON public.ads_minerados (page_id);
CREATE INDEX IF NOT EXISTS idx_collation_count ON public.ads_minerados (collation_count DESC);
CREATE INDEX IF NOT EXISTS idx_is_active ON public.ads_minerados (is_active);
CREATE INDEX IF NOT EXISTS idx_score_escala ON public.ads_minerados (score_escala DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_data_mineracao ON public.ads_minerados (data_mineracao DESC);
CREATE INDEX IF NOT EXISTS idx_display_format ON public.ads_minerados (display_format);
CREATE INDEX IF NOT EXISTS idx_query_busca ON public.ads_minerados (query_busca);

CREATE TABLE IF NOT EXISTS public.campanhas_producao (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ad_minerado_id UUID REFERENCES public.ads_minerados(id) ON DELETE SET NULL,
  nome_projeto TEXT NOT NULL,
  status_geral TEXT DEFAULT 'Planejamento',
  data_criacao TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workflow_copywriting (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campanha_id UUID REFERENCES public.campanhas_producao(id) ON DELETE CASCADE,
  tipo_copy TEXT NOT NULL,
  conteudo_texto TEXT,
  revisor_ok BOOLEAN DEFAULT false,
  notas_revisao TEXT,
  data_criacao TIMESTAMPTZ DEFAULT now(),
  data_aprovacao TIMESTAMPTZ
);

-- Existia no banco real sem nenhum SQL que a criasse.
ALTER TABLE public.workflow_copywriting ADD COLUMN IF NOT EXISTS meta_ads_copy TEXT;

CREATE TABLE IF NOT EXISTS public.workflow_design (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campanha_id UUID REFERENCES public.campanhas_producao(id) ON DELETE CASCADE,
  tipo_design TEXT NOT NULL,
  url_recurso TEXT,
  revisor_ok BOOLEAN DEFAULT false,
  notas_revisao TEXT,
  data_criacao TIMESTAMPTZ DEFAULT now(),
  data_aprovacao TIMESTAMPTZ
);

ALTER TABLE public.workflow_design ADD COLUMN IF NOT EXISTS codigo_html TEXT;

CREATE TABLE IF NOT EXISTS public.workflow_video (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campanha_id UUID REFERENCES public.campanhas_producao(id) ON DELETE CASCADE,
  tipo_video TEXT NOT NULL,
  url_video_download TEXT,
  revisor_ok BOOLEAN DEFAULT false,
  notas_revisao TEXT,
  data_criacao TIMESTAMPTZ DEFAULT now(),
  data_aprovacao TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.workflow_relatorios_trafego (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campanha_id UUID REFERENCES public.campanhas_producao(id) ON DELETE CASCADE,
  dados_relatorio JSONB NOT NULL,
  insights_ia TEXT,
  data_relatorio TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ads_minerados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campanhas_producao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_copywriting ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_design ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_video ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_relatorios_trafego ENABLE ROW LEVEL SECURITY;
