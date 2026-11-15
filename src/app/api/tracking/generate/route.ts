// src/app/api/tracking/generate/route.ts
//
// INSTALAÇÃO DO TRACKING (FOP).
//
// Pega uma landing page já gerada (workflow_design.codigo_html) e injeta a
// camada FOP (Pixel + Advanced Matching + dispatcher CAPI deduplicado) de forma
// DETERMINÍSTICA — ver src/lib/tracking/fop.ts.
//
// Sem IA (removida em 15/11/2026, junto com o OpenCode). O template de funil
// (A–E) vem, nesta ordem: `tipo_funil` do body → o da instalação anterior →
// B (LP sem popup, o caso mais comum). Para outro funil, mande `tipo_funil`.
//
// Disparo MANUAL, um de cada vez, pelo botão "play" em /tracking.

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { supabaseServer as supabase } from '@/lib/supabase-server';
import {
  getFunnelTemplate,
  injectFopIntoHtml,
  type FunnelType,
  type SnippetParams,
  validarInstalacaoFop,
} from '@/lib/tracking/fop';

interface GenerateBody {
  design_id: string;
  /** Força um template de funil (A–E). */
  tipo_funil?: string;
}

// Endpoint público do relay CAPI que o snippet da LP vai chamar. A LP roda
// noutro domínio, então precisa da URL ABSOLUTA do Synapse publicado.
/**
 * URL do relay CAPI que vai ASSADA dentro do HTML publicado.
 *
 * ⚠️ ARMADILHA QUE JÁ CUSTOU CARO (29/07/2026): o fallback era o origin da
 * requisição. Instalando o FOP pelo dashboard local, isso assava
 * `http://localhost:3000/api/track/capi` no HTML — e o navegador de cada
 * VISITANTE passava a POSTar para a própria máquina dele. O `fetch` do FOP tem
 * `.catch(function(){})`, então falhava em SILÊNCIO: eventos de navegador
 * chegavam, os de servidor não, e a deduplicação ficava impossível de validar
 * sem nenhum erro visível em lugar nenhum.
 *
 * Agora um endereço local NUNCA é assado. A ordem é:
 *   1. TRACKING_CAPI_ENDPOINT (explícito, sempre ganha)
 *   2. NEXT_PUBLIC_APP_URL, se for público
 *   3. Edge Function `track-capi` do Supabase (espelha esta mesma rota)
 *   4. erro claro — melhor não instalar do que instalar quebrado
 */
function resolveCapiEndpoint(request: Request): string {
  const ehLocal = (u: string) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(:|\/|$)/i.test(u);

  const explicito = process.env.TRACKING_CAPI_ENDPOINT;
  if (explicito) return explicito;

  const base = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const candidato = `${base.replace(/\/$/, '')}/api/track/capi`;
  if (!ehLocal(candidato)) return candidato;

  // Origin local: cair no relay público em vez de assar localhost.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl) return `${supabaseUrl.replace(/\/$/, '')}/functions/v1/track-capi`;

  throw new Error(
    'Não há endpoint CAPI público. Instalar o FOP a partir de um endereço local ' +
      'assaria "' + candidato + '" no HTML, e o lado servidor morreria em silêncio ' +
      'para todo visitante. Defina TRACKING_CAPI_ENDPOINT no .env.local.'
  );
}

function slugify(s: string): string {
  return (s || 'lp')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export async function POST(request: Request) {
  try {
    const { design_id, tipo_funil: funilForcado } = (await request.json()) as GenerateBody;
    if (!design_id) {
      return Response.json({ error: 'design_id é obrigatório' }, { status: 400 });
    }

    // 1. A página gerada pelo Designer (precisa ter HTML).
    const { data: design, error: designErr } = await supabase
      .from('workflow_design')
      .select('id, campanha_id, codigo_html')
      .eq('id', design_id)
      .maybeSingle();

    if (designErr) {
      return Response.json(
        { error: 'Erro ao buscar o design', detalhe: designErr.message },
        { status: 500 }
      );
    }
    if (!design) {
      return Response.json({ error: 'Design não encontrado' }, { status: 404 });
    }
    if (!design.codigo_html) {
      return Response.json(
        { error: 'Esta página ainda não tem HTML. Gere a página no Designer antes de instalar o tracking.' },
        { status: 400 }
      );
    }

    // 2. Pixel ativo (padrão primeiro). Token fica só no servidor.
    const { data: pixels } = await supabase
      .from('tracking_config')
      .select('id, nome, pixel_id, ativo, padrao')
      .eq('ativo', true)
      .order('padrao', { ascending: false })
      .order('data_criacao', { ascending: true });

    const pixel = pixels?.[0];
    if (!pixel) {
      return Response.json(
        {
          error:
            'Nenhum Pixel configurado. Cadastre um Pixel + token da Conversions API na página Tracking antes de instalar.',
        },
        { status: 400 }
      );
    }

    // 3. Nome da oferta (vira content_name/content_id nos eventos).
    const { data: campanha } = await supabase
      .from('campanhas_producao')
      .select('nome_projeto, ad_minerado_id')
      .eq('id', design.campanha_id)
      .maybeSingle();

    let produto: { page_name?: string } | null = null;
    if (campanha?.ad_minerado_id) {
      const { data } = await supabase
        .from('ads_minerados')
        .select('page_name')
        .eq('id', campanha.ad_minerado_id)
        .maybeSingle();
      produto = data;
    }

    // 4. TRAVA DO FUNIL: reinstalar não troca a hierarquia sozinho — trocar de
    // template muda quais eventos existem e invalida um teste em andamento no
    // Gerenciador. Para trocar de propósito, mande `tipo_funil` no body.
    const jaInstalado = await supabase
      .from('workflow_tracking')
      .select('tipo_funil')
      .eq('design_id', design_id)
      .maybeSingle();

    const valido = (t: unknown): t is FunnelType =>
      typeof t === 'string' && ['A', 'B', 'C', 'D', 'E'].includes(t.toUpperCase());

    let tipoFunil: FunnelType;
    let origemFunil: string;
    if (valido(funilForcado)) {
      tipoFunil = funilForcado.toUpperCase() as FunnelType;
      origemFunil = 'forçado no pedido';
    } else if (valido(jaInstalado.data?.tipo_funil)) {
      tipoFunil = (jaInstalado.data!.tipo_funil as string).toUpperCase() as FunnelType;
      origemFunil = 'mantido da instalação anterior';
    } else {
      tipoFunil = 'B';
      origemFunil = 'padrão (LP sem popup)';
    }
    const template = getFunnelTemplate(tipoFunil);

    const nomeOferta = campanha?.nome_projeto || produto?.page_name || 'Oferta';
    const contentId = slugify(nomeOferta);
    const value = 0;
    const currency = 'BRL';

    // 5. Injeção determinística da camada FOP no HTML do Designer.
    const snippetParams: SnippetParams = {
      pixelId: pixel.pixel_id,
      capiEndpoint: resolveCapiEndpoint(request),
      funnel: tipoFunil,
      contentName: nomeOferta,
      contentId,
      value,
      currency,
    };
    const htmlFinal = injectFopIntoHtml(design.codigo_html, snippetParams);

    // 5b. TRAVAMENTO — não grava instalação quebrada.
    //
    // Duas vezes em 29/07 esta rota devolveu sucesso tendo produzido uma página
    // com o lado servidor morto, e as duas falharam em silêncio (o fetch do CAPI
    // engole o erro). Recusar aqui custa um clique; descobrir depois de publicar
    // custa um ciclo inteiro de teste no Gerenciador de Eventos.
    const problemas = validarInstalacaoFop(htmlFinal, snippetParams);
    if (problemas.length) {
      return Response.json(
        {
          error: 'Instalação do FOP recusada: o HTML gerado não passou na verificação.',
          problemas,
          dica:
            'Nada foi gravado e o tracking anterior continua valendo. ' +
            'Se o problema for "capi-local", defina TRACKING_CAPI_ENDPOINT no .env.local.',
        },
        { status: 422 }
      );
    }

    // 6. Upsert da ordem de serviço de tracking (1 por design).
    const { data: existente } = await supabase
      .from('workflow_tracking')
      .select('id')
      .eq('design_id', design_id)
      .maybeSingle();

    const row = {
      design_id,
      campanha_id: design.campanha_id,
      pixel_config_id: pixel.id,
      tipo_funil: tipoFunil,
      hierarquia_json: template.eventos,
      codigo_html_final: htmlFinal,
      status: 'instalado',
      observacoes: `Funil ${tipoFunil}: ${origemFunil}`,
      data_atualizacao: new Date().toISOString(),
    };

    let registro;
    if (existente) {
      const { data, error } = await supabase
        .from('workflow_tracking')
        .update(row)
        .eq('id', existente.id)
        .select()
        .single();
      if (error) throw error;
      registro = data;
    } else {
      const { data, error } = await supabase
        .from('workflow_tracking')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      registro = data;
    }

    // 7. Salva o HTML instrumentado em disco (rede de segurança p/ edição manual).
    let arquivo: string | null = null;
    try {
      const dir = path.join(process.cwd(), 'lps');
      await fs.mkdir(dir, { recursive: true });
      const nomeArquivo = `${slugify(campanha?.nome_projeto || nomeOferta)}-${design_id.slice(0, 8)}-tracked.html`;
      await fs.writeFile(path.join(dir, nomeArquivo), htmlFinal, 'utf-8');
      arquivo = `lps/${nomeArquivo}`;
    } catch (err) {
      console.warn('[tracking/generate] não salvou em disco:', err instanceof Error ? err.message : err);
    }

    return Response.json({
      sucesso: true,
      pixel: pixel.nome,
      pixel_id: pixel.pixel_id,
      tipo_funil: tipoFunil,
      origem_funil: origemFunil,
      template: template.nome,
      eventos: template.eventos.length,
      content_name: nomeOferta,
      value,
      arquivo,
      registro,
    });
  } catch (err) {
    console.error('[api/tracking/generate] erro:', err);
    const msg = err instanceof Error ? err.message : 'erro desconhecido';
    return Response.json({ error: 'Falha ao instalar o tracking', detalhe: msg }, { status: 500 });
  }
}
