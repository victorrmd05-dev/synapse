import React from 'react';
import { MetricCard } from '@/components/ui/MetricCard';
import { getPerformanceColor } from '@/lib/colors';
import { calcularLucro } from '@/lib/calc-8010x10';
import { CampaignMetrics } from '@/types';

/** '-' quando o denominador não permite calcular a taxa (evita "0,0%" enganoso). */
function fmtTaxa(fracao: number, temDado: boolean): string {
  return temDado ? `${(fracao * 100).toFixed(1)}%` : '-';
}

interface MetaMetricsGridProps {
  metrics: CampaignMetrics;
  ticketMedio?: number;
  /** Rótulo da janela de data ativa (ex.: "Últimos 7 dias"). */
  rangeLabel?: string;
}

export function MetaMetricsGrid({ metrics, ticketMedio = 150, rangeLabel = 'Últimos 30 dias' }: MetaMetricsGridProps) {
  const m = metrics;
  
  const ctrColor = getPerformanceColor(m.ctr, 2.5); 
  const cpaTarget = ticketMedio * 0.3; 
  const cpaColor = getPerformanceColor(m.cpa, cpaTarget, true);
  const roasColor = getPerformanceColor(m.roas, 2.0);

  // Lucro real (sem mock de margem de produto) — validado contra a planilha oficial
  // "PRINCÍPIO 80x10x10 V5.xlsx": Lucro R$ = Valor Conversão - Valor Gasto,
  // Lucro % = Lucro R$ / Valor Gasto (o -100% de conversão zero sai sozinho da fórmula).
  const { lucroReais, margemPct } = calcularLucro(m.valor_conversao, m.valor_gasto);
  const connectRateColor = getPerformanceColor(m.connect_rate * 100, 80);
  const conversaoLpColor = getPerformanceColor(m.conversao_lp * 100, 10);
  const conversaoCheckoutColor = getPerformanceColor(m.conversao_checkout * 100, 10);
  const conversaoGlobalColor = getPerformanceColor(m.conversao_global * 100, 1);

  return (
    <div className="mt-8 mb-6">
      <h3 className="text-[10px] text-[#8B8BA0] font-medium tracking-widest uppercase mb-4">
        Métricas Meta Ads — {rangeLabel}
      </h3>
      
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
        {/* Row 1 equivalent */}
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Impressões" value={m.impressoes.toLocaleString('pt-BR')} valueClassName="text-[#F1F1F3] text-[16px] font-bold mt-1" />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Alcance" value={m.alcance.toLocaleString('pt-BR')} valueClassName="text-[#F1F1F3] text-[16px] font-bold mt-1" />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Frequência" value={`${m.frequencia.toFixed(2)}x`} valueClassName="text-[#F1F1F3] text-[16px] font-bold mt-1" />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Cliques no Link" value={m.cliques_link.toLocaleString('pt-BR')} valueClassName="text-[#F1F1F3] text-[16px] font-bold mt-1" />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="CTR" value={`${m.ctr.toFixed(2)}%`} valueClassName={`${ctrColor} text-[16px] font-bold mt-1`} />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="CPC" value={`R$ ${m.cpc.toFixed(2)}`} valueClassName="text-[#F1F1F3] text-[16px] font-bold mt-1" />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="CPM" value={`R$ ${m.cpm.toFixed(2)}`} valueClassName="text-[#F1F1F3] text-[16px] font-bold mt-1" />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Valor Gasto" value={`R$ ${m.valor_gasto.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`} valueClassName="text-[#F1F1F3] text-[16px] font-bold mt-1" />
        </div>

        {/* Row 2 equivalent */}
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="LP Views" value={m.landing_page_views.toLocaleString('pt-BR')} valueClassName="text-[#F1F1F3] text-[16px] font-bold mt-1" />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Checkouts Init." value={m.checkouts_iniciados.toLocaleString('pt-BR')} valueClassName="text-[#F1F1F3] text-[16px] font-bold mt-1" />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Compras" value={m.compras.toLocaleString('pt-BR')} valueClassName="text-[#22C55E] text-[16px] font-bold mt-1" />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Valor Conversão" value={`R$ ${m.valor_conversao.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`} valueClassName="text-[#F1F1F3] text-[16px] font-bold mt-1" />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="ROAS" value={`${m.roas.toFixed(1)}x`} valueClassName={`${roasColor} text-[16px] font-bold mt-1`} />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="CPA" value={`R$ ${m.cpa.toFixed(2)}`} valueClassName={`${cpaColor} text-[16px] font-bold mt-1`} />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Lucro R$" value={`R$ ${lucroReais.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`} valueClassName={`${lucroReais >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'} text-[16px] font-bold mt-1`} />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Lucro %" value={margemPct === null ? '-' : `${margemPct.toFixed(1)}%`} valueClassName={`${margemPct === null ? 'text-[#8B8BA0]' : margemPct >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'} text-[16px] font-bold mt-1`} />
        </div>

        {/* Row 3 — funil (Connect Rate / Conversão LP / Conversão Checkout) */}
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Connect Rate" value={fmtTaxa(m.connect_rate, m.cliques_link > 0)} valueClassName={`${m.cliques_link > 0 ? connectRateColor : 'text-[#8B8BA0]'} text-[16px] font-bold mt-1`} />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Conversão LP" value={fmtTaxa(m.conversao_lp, m.landing_page_views > 0)} valueClassName={`${m.landing_page_views > 0 ? conversaoLpColor : 'text-[#8B8BA0]'} text-[16px] font-bold mt-1`} />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Conversão Checkout" value={fmtTaxa(m.conversao_checkout, m.compras > 0 && m.checkouts_iniciados > 0)} valueClassName={`${m.compras > 0 && m.checkouts_iniciados > 0 ? conversaoCheckoutColor : 'text-[#8B8BA0]'} text-[16px] font-bold mt-1`} />
        </div>
        <div className="bg-[#111116] border border-[#2A2A38] rounded-md p-3">
          <MetricCard label="Conversão Global" value={fmtTaxa(m.conversao_global, m.landing_page_views > 0 && m.compras > 0)} valueClassName={`${m.landing_page_views > 0 && m.compras > 0 ? conversaoGlobalColor : 'text-[#8B8BA0]'} text-[16px] font-bold mt-1`} />
        </div>
      </div>
    </div>
  );
}
