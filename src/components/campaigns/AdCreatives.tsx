import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ImageIcon, ImageOff, RefreshCw, X, ExternalLink, Eye, Pause, Play } from 'lucide-react';
import { MetaMetricsGrid } from './MetaMetricsGrid';
import { MetricCard } from '@/components/ui/MetricCard';
import type { AdOverviewRow, CampaignMetrics } from '@/types';
import { calcularTaxasFunil } from '@/lib/calc-8010x10';

interface AdCreativesProps {
  campaignId: string;
  /** Query string do período (ex.: "range=last_7d" ou "since=...&until=..."). */
  rangeQuery?: string;
  /** Rótulo humano do período (ex.: "Últimos 7 dias"). */
  rangeLabel?: string;
  /** Conjunto selecionado — controlado pelo pai, compartilhado com AdsetsPanel. */
  selectedAdsetId: string | null;
  onSelectAdset: (id: string) => void;
  /** Modo "Todos" — controlado pelo pai, para que uma seleção de conjunto
   * (mesmo repetida) sempre force a volta ao conjunto único. */
  showAll: boolean;
  onShowAllChange: (v: boolean) => void;
}

type ActionState = 'idle' | 'acting' | 'error';

/** Formatos da Ad Preview API — rótulos amigáveis. */
const PREVIEW_FORMATS: { format: string; label: string }[] = [
  { format: 'MOBILE_FEED_STANDARD', label: 'Feed Mobile' },
  { format: 'DESKTOP_FEED_STANDARD', label: 'Feed Desktop' },
  { format: 'INSTAGRAM_STANDARD', label: 'Instagram' },
  { format: 'INSTAGRAM_STORY', label: 'Story' },
  { format: 'INSTAGRAM_REELS', label: 'Reels' },
];

const brl = (n: number) =>
  `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Mesmos limiares de cor de ROAS usados no AdsetsPanel. */
const roasColor = (roas: number) =>
  roas >= 2 ? 'text-[#22C55E]' : roas >= 1 ? 'text-[#EAB308]' : 'text-[#EF4444]';

/** Cor por benchmark (mesmo tier do ROAS/Conversão): meta verde, 70% da meta amarelo. */
const videoRateColor = (pct: number, metaPct: number) => {
  const ratio = pct / metaPct;
  return ratio >= 1 ? 'text-[#22C55E]' : ratio >= 0.7 ? 'text-[#EAB308]' : 'text-[#EF4444]';
};

/** "-" quando o anúncio é imagem estática (sem `videoUrl`) ou não tem impressões. */
const fmtVideoPct = (pct: number, temDado: boolean) => (temDado ? `${pct.toFixed(1)}%` : '-');

/** Mesmos limiares de `computeEscalaStatus` em src/lib/meta-api.ts — duplicado
 * localmente porque este é um componente client e aquele módulo é server-only. */
function escalaStatusDoAnuncio(roas: number, compras: number): CampaignMetrics['escala_status'] {
  if (compras >= 1 && roas >= 2) return 'escalavel';
  if (roas >= 1) return 'otimizar';
  return 'nao_escalar';
}

/** Converte o anúncio (AdOverviewRow) no formato que o MetaMetricsGrid já
 * sabe renderizar — o mesmo grid de 16 métricas usado por Campanha/Conjunto. */
function adToCampaignMetrics(ad: AdOverviewRow, campaignId: string): CampaignMetrics {
  const { connect_rate, conversao_lp, conversao_checkout, conversao_global } = calcularTaxasFunil({
    cliques_link: ad.cliques_link,
    landing_page_views: ad.landing_page_views,
    checkouts_iniciados: ad.checkouts_iniciados,
    compras: ad.compras,
  });
  return {
    id: ad.id,
    campaign_id: campaignId,
    data: new Date().toISOString(),
    impressoes: ad.impressoes,
    alcance: ad.alcance,
    frequencia: ad.frequencia,
    cliques_link: ad.cliques_link,
    ctr: ad.ctr,
    cpc: ad.cpc,
    cpm: ad.cpm,
    valor_gasto: ad.spend,
    landing_page_views: ad.landing_page_views,
    checkouts_iniciados: ad.checkouts_iniciados,
    compras: ad.compras,
    valor_conversao: ad.valor_conversao,
    roas: ad.roas,
    cpa: ad.cpa,
    connect_rate,
    conversao_lp,
    conversao_checkout,
    conversao_global,
    escala_status: escalaStatusDoAnuncio(ad.roas, ad.compras),
    criado_em: new Date().toISOString(),
  };
}

function statusBadge(status: string) {
  const on = status === 'ACTIVE';
  return (
    <span
      className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded border ${
        on
          ? 'text-[#22C55E] bg-[#22C55E]/10 border-[#22C55E]/20'
          : 'text-[#8B8BA0] bg-[#2A2A38]/50 border-[#2A2A38]'
      }`}
    >
      {on ? 'Ativo' : status === 'PAUSED' ? 'Pausado' : status}
    </span>
  );
}

function Thumb({ ad, size }: { ad: AdOverviewRow; size: 'card' | 'modal' }) {
  const [broken, setBroken] = useState(false);
  const cls = size === 'card' ? 'w-full h-40 object-cover' : 'w-full max-h-[380px] object-contain bg-black';
  if (!ad.imageUrl || broken) {
    return (
      <div className={`${size === 'card' ? 'h-40' : 'h-56'} w-full flex flex-col items-center justify-center gap-2 bg-[#16161d] text-[#8B8BA0]`}>
        <ImageOff size={20} />
        <span className="text-[10px]">sem imagem</span>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={ad.imageUrl} alt={ad.name} className={cls} onError={() => setBroken(true)} />;
}

/** Mini-grid de métricas do anúncio, usado dentro do modal de preview. */
function AdMiniMetrics({ ad }: { ad: AdOverviewRow }) {
  return (
    <div className="grid grid-cols-5 gap-2 py-3 border-y border-[#2A2A38]">
      <div>
        <span className="block text-[9px] uppercase tracking-wider text-[#8B8BA0]">Gasto</span>
        <span className="block text-[12px] font-bold text-[#F1F1F3]">{brl(ad.spend)}</span>
      </div>
      <div>
        <span className="block text-[9px] uppercase tracking-wider text-[#8B8BA0]">CTR</span>
        <span className="block text-[12px] font-bold text-[#F1F1F3]">{ad.ctr.toFixed(2)}%</span>
      </div>
      <div>
        <span className="block text-[9px] uppercase tracking-wider text-[#8B8BA0]">CPC</span>
        <span className="block text-[12px] font-bold text-[#F1F1F3]">{brl(ad.cpc)}</span>
      </div>
      <div>
        <span className="block text-[9px] uppercase tracking-wider text-[#8B8BA0]">Checkouts/Compras</span>
        <span className="block text-[12px] font-bold text-[#F1F1F3]">{ad.checkouts_iniciados} / {ad.compras}</span>
      </div>
      <div>
        <span className="block text-[9px] uppercase tracking-wider text-[#8B8BA0]">ROAS</span>
        <span className={`block text-[12px] font-bold ${roasColor(ad.roas)}`}>{ad.roas.toFixed(2)}</span>
      </div>
    </div>
  );
}

/**
 * Grid de criativos dos anúncios da campanha (imagem + copy + métricas), com
 * abas por conjunto (sincronizadas com AdsetsPanel + "Todos"), seleção de
 * anúncio com grid completo de métricas abaixo (mesmo comportamento do
 * AdsetsPanel), pausar/ativar por anúncio, e modal de preview com o Ad
 * Preview oficial da Meta + link pro Gerenciador.
 * Lê GET /api/meta/creatives?campaignId=X&range=Y.
 */
export function AdCreatives({
  campaignId,
  rangeQuery = 'range=last_30d',
  rangeLabel = 'Últimos 30 dias',
  selectedAdsetId,
  onSelectAdset,
  showAll,
  onShowAllChange,
}: AdCreativesProps) {
  const [ads, setAds] = useState<AdOverviewRow[]>([]);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAd, setSelectedAd] = useState<AdOverviewRow | null>(null);
  const [previewAd, setPreviewAd] = useState<AdOverviewRow | null>(null);
  const [actionState, setActionState] = useState<Record<string, ActionState>>({});
  const [actionErr, setActionErr] = useState<Record<string, string>>({});

  // Visualização da publicação (Ad Preview oficial da Meta)
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewFormat, setPreviewFormat] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const fetchAds = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/meta/creatives?campaignId=${campaignId}&${rangeQuery}`);
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Falha ao buscar os criativos.');
      setAds(data.ads || []);
      setAccountId(data.accountId || null);
    } catch (e: any) {
      setError(e?.message || 'Erro ao buscar os criativos.');
    } finally {
      setLoading(false);
    }
  }, [campaignId, rangeQuery]);

  useEffect(() => {
    setAds([]);
    setPreviewAd(null);
    fetchAds();
  }, [fetchAds]);

  // Troca de anúncio no preview → limpa a visualização da publicação
  useEffect(() => {
    setPreviewHtml(null);
    setPreviewFormat(null);
    setPreviewError(null);
  }, [previewAd?.id]);

  const adsetTabs = useMemo(() => {
    const map = new Map<string, string>();
    for (const ad of ads) map.set(ad.adsetId, ad.adsetName);
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [ads]);

  const visibleAds = useMemo(
    () => (showAll || !selectedAdsetId ? ads : ads.filter((a) => a.adsetId === selectedAdsetId)),
    [ads, showAll, selectedAdsetId]
  );

  // Seleciona o primeiro anúncio visível por padrão. Mantém a seleção atual
  // se ela ainda existir na lista nova (ex.: só métricas mudaram).
  useEffect(() => {
    setSelectedAd((prev) => {
      if (prev && visibleAds.some((a) => a.id === prev.id)) return prev;
      return visibleAds[0] ?? null;
    });
  }, [visibleAds]);

  const loadPreview = async (format: string) => {
    if (!previewAd) return;
    setPreviewFormat(format);
    setPreviewLoading(true);
    setPreviewError(null);
    setPreviewHtml(null);
    try {
      const res = await fetch(`/api/meta/preview?adId=${previewAd.id}&format=${format}`);
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Falha ao gerar a visualização.');
      setPreviewHtml(data.html);
    } catch (e: any) {
      setPreviewError(e?.message || 'Erro ao buscar a visualização.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleToggle = async (ad: AdOverviewRow) => {
    const ativo = ad.effective_status === 'ACTIVE';
    const alvo = ativo ? 'PAUSED' : 'ACTIVE';
    const ok = window.confirm(
      ativo
        ? `Pausar o anúncio "${ad.name}" na conta REAL da Meta?\n\nIsso interrompe a entrega — reversível a qualquer momento.`
        : `Reativar o anúncio "${ad.name}" na conta REAL da Meta?\n\nEle volta a entregar (e a gastar) imediatamente.`
    );
    if (!ok) return;
    setActionState((s) => ({ ...s, [ad.id]: 'acting' }));
    try {
      const res = await fetch('/api/meta/ad', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adId: ad.id, status: alvo }),
      });
      const data = await res.json();
      if (data.success) {
        setActionState((s) => ({ ...s, [ad.id]: 'idle' }));
        setAds((prev) =>
          prev.map((a) => (a.id === ad.id ? { ...a, status: alvo, effective_status: alvo } : a))
        );
      } else {
        setActionState((s) => ({ ...s, [ad.id]: 'error' }));
        setActionErr((e) => ({ ...e, [ad.id]: data.error || 'Falha ao atualizar.' }));
      }
    } catch (e: any) {
      setActionState((s) => ({ ...s, [ad.id]: 'error' }));
      setActionErr((er) => ({ ...er, [ad.id]: e?.message || 'Erro de rede.' }));
    }
  };

  const managerUrl = (adId: string) =>
    accountId
      ? `https://adsmanager.facebook.com/adsmanager/manage/ads?act=${accountId}&selected_ad_ids=${adId}`
      : `https://adsmanager.facebook.com/adsmanager/manage/ads?selected_ad_ids=${adId}`;

  return (
    <div className="bg-[#0F0F13] border border-[#2A2A38] rounded-xl p-6">
      <div className="flex items-center justify-between mb-1 flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <ImageIcon size={16} className="text-[#6366F1]" />
          <h3 className="text-[15px] font-bold text-[#F1F1F3]">Criativos da Campanha</h3>
        </div>
        <button
          onClick={fetchAds}
          disabled={loading}
          className="flex items-center gap-2 text-[#8B8BA0] hover:text-[#F1F1F3] px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors disabled:opacity-50"
          title="Recarregar criativos"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          Atualizar
        </button>
      </div>
      <p className="text-[#8B8BA0] text-[12px] mb-4">
        O que o público está vendo — imagem, copy e métricas de cada anúncio · {rangeLabel}.
      </p>

      {ads.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            onClick={() => onShowAllChange(true)}
            className={`px-3 py-1.5 rounded-md border text-[11px] font-medium transition-colors ${
              showAll
                ? 'bg-[#6366F1] border-[#6366F1] text-white'
                : 'border-[#3A3A48] text-[#C7C7D1] hover:bg-[#2A2A38]'
            }`}
          >
            Todos
          </button>
          {adsetTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                onShowAllChange(false);
                onSelectAdset(t.id);
              }}
              className={`px-3 py-1.5 rounded-md border text-[11px] font-medium transition-colors ${
                !showAll && selectedAdsetId === t.id
                  ? 'bg-[#6366F1] border-[#6366F1] text-white'
                  : 'border-[#3A3A48] text-[#C7C7D1] hover:bg-[#2A2A38]'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300 mb-4">
          {error}
        </div>
      )}

      {loading && ads.length === 0 && !error && (
        <div className="flex items-center justify-center py-8 text-[#8B8BA0] text-sm gap-2">
          <RefreshCw size={16} className="animate-spin" />
          Puxando os criativos da Meta...
        </div>
      )}

      {!loading && !error && ads.length === 0 && (
        <div className="text-center py-8 text-[#8B8BA0] text-sm">
          Nenhum criativo encontrado nesta campanha.
        </div>
      )}

      {!loading && !error && ads.length > 0 && visibleAds.length === 0 && (
        <div className="text-center py-8 text-[#8B8BA0] text-sm">
          Nenhum anúncio neste conjunto.
        </div>
      )}

      {visibleAds.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleAds.map((ad) => {
            const state = actionState[ad.id] || 'idle';
            const ativo = ad.effective_status === 'ACTIVE';
            const selecionado = selectedAd?.id === ad.id;
            return (
              <div
                key={ad.id}
                onClick={() => setSelectedAd(ad)}
                className={`text-left bg-[#111116] border rounded-xl overflow-hidden transition-colors group cursor-pointer ${
                  selecionado
                    ? 'border-[#6366F1] bg-[#6366F1]/5'
                    : 'border-[#2A2A38] hover:border-[#6366F1]/50'
                }`}
              >
                <Thumb ad={ad} size="card" />
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-[#F1F1F3] truncate" title={ad.name}>
                      {ad.name}
                    </span>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {statusBadge(ad.effective_status)}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewAd(ad);
                        }}
                        className="text-[#8B8BA0] hover:text-[#6366F1] transition-colors"
                        title="Ver detalhes e preview da publicação"
                      >
                        <Eye size={14} />
                      </button>
                    </div>
                  </div>
                  {ad.title && (
                    <p className="text-[11px] text-[#C7C7D1] font-medium truncate" title={ad.title}>
                      {ad.title}
                    </p>
                  )}
                  {ad.body && (
                    <p className="text-[11px] text-[#8B8BA0] leading-relaxed line-clamp-2">{ad.body}</p>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-[#1E1E28]">
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="text-[#F1F1F3]">{brl(ad.spend)}</span>
                      <span className={`font-bold ${roasColor(ad.roas)}`}>ROAS {ad.roas.toFixed(2)}</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggle(ad);
                      }}
                      disabled={state === 'acting'}
                      title={state === 'error' ? actionErr[ad.id] : ativo ? 'Pausar na conta real' : 'Reativar na conta real'}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-medium transition-colors disabled:opacity-50 ${
                        state === 'error'
                          ? 'text-[#EF4444] border-[#EF4444]/30 hover:bg-[#EF4444]/10'
                          : 'text-[#F1F1F3] border-[#3A3A48] hover:bg-[#2A2A38]'
                      }`}
                    >
                      {state === 'acting' ? (
                        <RefreshCw size={12} className="animate-spin" />
                      ) : ativo ? (
                        <Pause size={12} />
                      ) : (
                        <Play size={12} />
                      )}
                      {state === 'error' ? 'Erro' : ativo ? 'Pausar' : 'Ativar'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedAd && (
        <div className="mt-2">
          <h4 className="text-[12px] font-bold text-[#F1F1F3] mb-1">
            Métricas do anúncio: <span className="text-[#6366F1]">{selectedAd.name}</span>
          </h4>
          <MetaMetricsGrid metrics={adToCampaignMetrics(selectedAd, campaignId)} rangeLabel={rangeLabel} />

          {/* Hook Rate / Hold Rate — exclusivo do anúncio selecionado (métrica de
              criativo de vídeo, não faz sentido agregada por campanha/conjunto).
              '-' quando o anúncio é imagem estática (sem videoUrl) ou sem impressões. */}
          {(() => {
            const temVideo = Boolean(selectedAd.videoUrl) && selectedAd.impressoes > 0;
            const hookRate = temVideo ? (selectedAd.video_hook_plays / selectedAd.impressoes) * 100 : 0;
            const holdRate = temVideo ? (selectedAd.video_hold_plays / selectedAd.impressoes) * 100 : 0;
            return (
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
                  <MetricCard
                    label="Hook Rate"
                    value={fmtVideoPct(hookRate, temVideo)}
                    valueClassName={`${temVideo ? videoRateColor(hookRate, 30) : 'text-[#8B8BA0]'} text-[16px] font-bold mt-1`}
                  />
                </div>
                <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
                  <MetricCard
                    label="Hold Rate"
                    value={fmtVideoPct(holdRate, temVideo)}
                    valueClassName={`${temVideo ? videoRateColor(holdRate, 10) : 'text-[#8B8BA0]'} text-[16px] font-bold mt-1`}
                  />
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Modal de preview */}
      {previewAd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewAd(null)}
        >
          <div
            className="bg-[#111116] border border-[#2A2A38] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#2A2A38] sticky top-0 bg-[#111116]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-[14px] font-bold text-[#F1F1F3] truncate" title={previewAd.name}>
                  {previewAd.name}
                </span>
                {statusBadge(previewAd.effective_status)}
              </div>
              <button
                onClick={() => setPreviewAd(null)}
                className="text-[#8B8BA0] hover:text-[#F1F1F3] transition-colors flex-shrink-0"
                title="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <Thumb ad={previewAd} size="modal" />

            <div className="p-5 space-y-4">
              {previewAd.title && (
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#8B8BA0] font-semibold">Título</span>
                  <p className="text-[13px] text-[#F1F1F3] font-medium mt-1">{previewAd.title}</p>
                </div>
              )}
              {previewAd.body && (
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#8B8BA0] font-semibold">Texto principal</span>
                  <p className="text-[12px] text-[#C7C7D1] leading-relaxed mt-1 whitespace-pre-wrap">{previewAd.body}</p>
                </div>
              )}
              {!previewAd.title && !previewAd.body && (
                <p className="text-[12px] text-[#8B8BA0]">
                  Sem texto disponível — criativo de mídia pura ou formato não exposto pela API.
                </p>
              )}

              <AdMiniMetrics ad={previewAd} />

              {/* Visualização da publicação — Ad Preview oficial da Meta */}
              <div className="pt-4 border-t border-[#2A2A38]">
                <div className="flex items-center gap-2 mb-3">
                  <Eye size={14} className="text-[#6366F1]" />
                  <span className="text-[10px] uppercase tracking-wider text-[#8B8BA0] font-semibold">
                    Visualização da publicação
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mb-4">
                  {PREVIEW_FORMATS.map((f) => (
                    <button
                      key={f.format}
                      onClick={() => loadPreview(f.format)}
                      disabled={previewLoading}
                      className={`px-3 py-1.5 rounded-md border text-[11px] font-medium transition-colors disabled:opacity-50 ${
                        previewFormat === f.format
                          ? 'bg-[#6366F1] border-[#6366F1] text-white'
                          : 'border-[#3A3A48] text-[#C7C7D1] hover:bg-[#2A2A38]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {previewLoading && (
                  <div className="flex items-center justify-center py-8 text-[#8B8BA0] text-sm gap-2">
                    <RefreshCw size={16} className="animate-spin" />
                    Gerando a visualização na Meta...
                  </div>
                )}
                {previewError && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                    {previewError}
                  </div>
                )}
                {previewHtml && !previewLoading && (
                  <div
                    className="flex justify-center overflow-auto rounded-lg bg-[#0D0D14] border border-[#2A2A38] p-3 [&_iframe]:max-w-full"
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                )}
                {!previewHtml && !previewLoading && !previewError && (
                  <p className="text-[11px] text-[#8B8BA0]">
                    Escolha um formato acima para ver o anúncio exatamente como o público vê.
                  </p>
                )}
              </div>

              <a
                href={managerUrl(previewAd.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#2A2A38] hover:bg-[#343446] text-[#F1F1F3] px-4 py-2 rounded-lg text-[12px] font-medium transition-colors"
              >
                <ExternalLink size={14} />
                Abrir no Gerenciador
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
