-- supabase/migrations/20260727120200_add_autopsia_id_campanhas_producao.sql
--
-- Liga a campanha a autopsia que a originou (botao "Produzir campanha").
-- ESCRITA EM 24/12/2026: a coluna existia no banco real sem SQL no repositorio.
-- Roda logo depois de 20260727120100, que cria `autopsias`.
--
-- ON DELETE SET NULL: apagar a autopsia nao apaga a campanha (comportamento
-- registrado em documentos/NOTES_ARQUIVO.md, "Exclusao em cascata").

ALTER TABLE public.campanhas_producao
  ADD COLUMN IF NOT EXISTS autopsia_id UUID REFERENCES public.autopsias(id) ON DELETE SET NULL;
