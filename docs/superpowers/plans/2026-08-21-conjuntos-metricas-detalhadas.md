# Métricas detalhadas por Conjunto de Anúncios — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Selecionar um Conjunto de Anúncios (Ad Set) na tabela de `/meta-ads/campanhas` e ver, logo abaixo, o mesmo grid de 16 métricas que hoje só existe no nível da campanha.

**Architecture:** Estender a busca de conjuntos na Graph API (Meta) para trazer os campos que faltam (alcance, frequência, CPM, cliques no link) numa única chamada já existente; tornar as linhas da tabela de conjuntos clicáveis; reusar o componente `MetaMetricsGrid` já existente, alimentado por um adapter local que converte a linha do conjunto selecionado no formato `CampaignMetrics`.

**Tech Stack:** Next.js 14 App Router, TypeScript, Meta Graph API v19.0, Tailwind (dark mode tokens do projeto).

## Global Constraints

- Este projeto **não tem suíte de testes automatizada**. "Testar" = `npx tsc --noEmit` limpo + abrir a tela real no navegador e conferir contra o Gerenciador de Anúncios. Cada task abaixo usa esse padrão, não `pytest`/`jest`.
- **`cliques_link` é sempre `inline_link_clicks`, nunca `clicks`** (todos os cliques) — bug já corrigido uma vez nesta mesma sessão no nível de campanha (`src/lib/meta-api.ts`, `fetchMetaInsights`). Não reintroduzir no nível de conjunto.
- Nenhum arquivo de `src/lib/meta-api.ts` (código server-only, usa `META_ACCESS_TOKEN` direto) pode ser importado por um componente `"use client"`. Onde um componente client precisar de uma função pequena e pura que hoje só existe lá, duplicar localmente — não importar.
- Design system do projeto: fundo `#0D0D14`/`#111116`/`#1A1A24`, bordas `#2A2A38`, ação `#6366F1`, sem `border-2`, sem gradiente.
- **Não commitar sem o Fernando pedir** — ao final de cada task abaixo, pare no "Commit" e informe que está pronto, sem executar `git commit`.

---

### Task 1: Estender a quebra por conjunto (`mapBreakdownRow`) com alcance, frequência, CPM e cliques no link

**Files:**
- Modify: `src/lib/meta-api.ts:655-686` (constante `ANALYSIS_FIELDS` e função `mapBreakdownRow`)
- Modify: `src/types/index.ts:70-82` (interface `BreakdownRow`)

**Interfaces:**
- Consumes: nada de tasks anteriores (primeira task).
- Produces: `BreakdownRow` (em `src/types/index.ts`) passa a incluir `cliques_link: number`, `alcance: number`, `frequencia: number`, `cpm: number`, `ctr: number`, `cpc: number` — a Task 2 depende desses seis campos existindo em toda linha retornada por `mapBreakdownRow()`.

- [ ] **Step 1: Adicionar os campos novos à interface `BreakdownRow`**

Em `src/types/index.ts`, substituir:

```ts
export interface BreakdownRow {
  label: string;
  id?: string; // id do conjunto (só em byAdset) — usado para ações via API
  spend: number;
  impressoes: number;
  compras: number;
  faturamento: number;
  roas: number;
  cpa: number;
  lp_views: number;
  checkouts: number;
  status: BreakdownStatus;
}
```

por:

```ts
export interface BreakdownRow {
  label: string;
  id?: string; // id do conjunto (só em byAdset) — usado para ações via API
  spend: number;
  impressoes: number;
  compras: number;
  faturamento: number;
  roas: number;
  cpa: number;
  lp_views: number;
  checkouts: number;
  cliques_link: number;
  alcance: number;
  frequencia: number;
  cpm: number;
  ctr: number;
  cpc: number;
  status: BreakdownStatus;
}
```

- [ ] **Step 2: Pedir os campos novos à Graph API**

Em `src/lib/meta-api.ts:655`, substituir:

```ts
const ANALYSIS_FIELDS = 'spend,impressions,clicks,actions,action_values';
```

por:

```ts
const ANALYSIS_FIELDS = 'spend,impressions,reach,frequency,cpm,inline_link_clicks,actions,action_values';
```

- [ ] **Step 3: Calcular os campos novos em `mapBreakdownRow`**

Em `src/lib/meta-api.ts:664-686`, substituir a função inteira:

```ts
/** Converte um insight bruto (de qualquer quebra) numa linha padronizada. */
function mapBreakdownRow(insight: any, label: string): BreakdownRow {
  const spend = parseFloat(insight.spend) || 0;
  const impressoes = parseInt(insight.impressions, 10) || 0;
  const compras = extractAction(insight.actions, ['omni_purchase', 'purchase', 'offsite_conversion.fb_pixel_purchase']);
  const faturamento = extractAction(insight.action_values, ['omni_purchase', 'purchase', 'offsite_conversion.fb_pixel_purchase']);
  const lp_views = extractAction(insight.actions, ['landing_page_view', 'omni_landing_page_view']);
  const checkouts = extractAction(insight.actions, ['omni_initiated_checkout', 'initiate_checkout', 'offsite_conversion.fb_pixel_initiate_checkout']);
  const roas = spend > 0 ? faturamento / spend : 0;
  const cpa = compras > 0 ? spend / compras : 0;
  return {
    label,
    spend,
    impressoes,
    compras,
    faturamento,
    roas,
    cpa,
    lp_views,
    checkouts,
    status: classify(roas, compras, spend),
  };
}
```

por:

```ts
/** Converte um insight bruto (de qualquer quebra) numa linha padronizada. */
function mapBreakdownRow(insight: any, label: string): BreakdownRow {
  const spend = parseFloat(insight.spend) || 0;
  const impressoes = parseInt(insight.impressions, 10) || 0;
  const compras = extractAction(insight.actions, ['omni_purchase', 'purchase', 'offsite_conversion.fb_pixel_purchase']);
  const faturamento = extractAction(insight.action_values, ['omni_purchase', 'purchase', 'offsite_conversion.fb_pixel_purchase']);
  const lp_views = extractAction(insight.actions, ['landing_page_view', 'omni_landing_page_view']);
  const checkouts = extractAction(insight.actions, ['omni_initiated_checkout', 'initiate_checkout', 'offsite_conversion.fb_pixel_initiate_checkout']);
  const roas = spend > 0 ? faturamento / spend : 0;
  const cpa = compras > 0 ? spend / compras : 0;
  // cliques_link é SEMPRE inline_link_clicks — nunca cai para `clicks` (todos os
  // cliques: reação, comentário, foto...). Mesmo critério corrigido no dashboard
  // em 21/08/2026 (ver NOTES.md) — não reintroduzir a métrica errada aqui.
  const cliques_link = parseFloat(insight.inline_link_clicks) || 0;
  const alcance = parseInt(insight.reach, 10) || 0;
  const frequencia = parseFloat(insight.frequency) || 0;
  const cpm = parseFloat(insight.cpm) || 0;
  const ctr = impressoes > 0 ? (cliques_link / impressoes) * 100 : 0;
  const cpc = cliques_link > 0 ? spend / cliques_link : 0;
  return {
    label,
    spend,
    impressoes,
    compras,
    faturamento,
    roas,
    cpa,
    lp_views,
    checkouts,
    cliques_link,
    alcance,
    frequencia,
    cpm,
    ctr,
    cpc,
    status: classify(roas, compras, spend),
  };
}
```

- [ ] **Step 4: Verificar com `tsc`**

Run: `npx tsc --noEmit`
Expected: nenhuma saída (limpo). Se aparecer erro de tipo em `fetchAdsetsOverview` ou `fetchCampaignAnalysis` sobre campo faltando, é esperado — a Task 2 resolve o consumidor de `fetchAdsetsOverview`; se o erro for em outro lugar não previsto, investigar antes de prosseguir.

- [ ] **Step 5: Conferir os números contra a Graph API ao vivo**

Com o `.env.local` configurado (conta Kenny Lima), rodar (substituir `<CAMPAIGN_ID>` pelo id real, ex. `120251106479960364`):

```bash
node --env-file=.env.local -e "
const token = process.env.META_ACCESS_TOKEN;
const fields = 'adset_id,adset_name,spend,impressions,reach,frequency,cpm,inline_link_clicks,actions,action_values';
const url = \`https://graph.facebook.com/v19.0/<CAMPAIGN_ID>/insights?level=adset&date_preset=today&fields=\${fields}&access_token=\${token}\`;
const res = await fetch(url);
console.log(JSON.stringify(await res.json(), null, 2));
"
```

Expected: cada linha tem `inline_link_clicks`, `reach`, `frequency`, `cpm` presentes. Calcular à mão `ctr = inline_link_clicks / impressions * 100` e `cpc = spend / inline_link_clicks` e confirmar que bate com o que o Gerenciador de Anúncios mostra pra esse conjunto na aba "Conjuntos de anúncios" (colunas "CTR (taxa de cliques no link)" e "CPC (custo por clique no link)").

- [ ] **Step 6: Commit**

Task pronta. **Não executar `git commit`** — informar ao Fernando que a Task 1 está concluída e aguardar autorização, conforme a regra do projeto.

---

### Task 2: Propagar os campos novos para a visão de conjuntos (`fetchAdsetsOverview` / `AdsetOverviewRow`)

**Files:**
- Modify: `src/lib/meta-api.ts:739-796` (interface `AdsetOverviewRow` e função `fetchAdsetsOverview`)

**Interfaces:**
- Consumes: `BreakdownRow` com os seis campos novos (Task 1) — via `metricById.get(a.id)` dentro de `fetchAdsetsOverview`.
- Produces: `AdsetOverviewRow` com `alcance: number`, `frequencia: number`, `cliques_link: number`, `ctr: number`, `cpc: number`, `cpm: number`, `landing_page_views: number`, `checkouts_iniciados: number`, `valor_conversao: number` — a Task 3 (componente `AdsetsPanel.tsx`) consome exatamente esses nomes de campo (já nomeados iguais ao `CampaignMetrics` de propósito, para o adapter da Task 3 ser um mapeamento direto).

- [ ] **Step 1: Estender a interface `AdsetOverviewRow`**

Em `src/lib/meta-api.ts:739-751`, substituir:

```ts
export interface AdsetOverviewRow {
  id: string;
  name: string;
  status: string;
  effective_status: string;
  daily_budget?: string;
  spend: number;
  impressoes: number;
  compras: number;
  roas: number;
  cpa: number;
  saude: BreakdownStatus;
}
```

por:

```ts
export interface AdsetOverviewRow {
  id: string;
  name: string;
  status: string;
  effective_status: string;
  daily_budget?: string;
  spend: number;
  impressoes: number;
  compras: number;
  roas: number;
  cpa: number;
  saude: BreakdownStatus;
  alcance: number;
  frequencia: number;
  cliques_link: number;
  ctr: number;
  cpc: number;
  cpm: number;
  landing_page_views: number;
  checkouts_iniciados: number;
  valor_conversao: number;
}
```

- [ ] **Step 2: Preencher os campos novos no `.map()` de `fetchAdsetsOverview`**

Em `src/lib/meta-api.ts:778-795` (dentro de `fetchAdsetsOverview`), substituir:

```ts
  return ((meta.data || []) as any[])
    .map((a) => {
      const m = metricById.get(a.id);
      return {
        id: a.id as string,
        name: (a.name as string) || 'Conjunto',
        status: (a.status as string) || 'UNKNOWN',
        effective_status: (a.effective_status as string) || a.status || 'UNKNOWN',
        daily_budget: a.daily_budget as string | undefined,
        spend: m?.spend ?? 0,
        impressoes: m?.impressoes ?? 0,
        compras: m?.compras ?? 0,
        roas: m?.roas ?? 0,
        cpa: m?.cpa ?? 0,
        saude: m?.status ?? 'otimizar',
      };
    })
    .sort((a, b) => b.spend - a.spend);
```

por:

```ts
  return ((meta.data || []) as any[])
    .map((a) => {
      const m = metricById.get(a.id);
      return {
        id: a.id as string,
        name: (a.name as string) || 'Conjunto',
        status: (a.status as string) || 'UNKNOWN',
        effective_status: (a.effective_status as string) || a.status || 'UNKNOWN',
        daily_budget: a.daily_budget as string | undefined,
        spend: m?.spend ?? 0,
        impressoes: m?.impressoes ?? 0,
        compras: m?.compras ?? 0,
        roas: m?.roas ?? 0,
        cpa: m?.cpa ?? 0,
        saude: m?.status ?? 'otimizar',
        alcance: m?.alcance ?? 0,
        frequencia: m?.frequencia ?? 0,
        cliques_link: m?.cliques_link ?? 0,
        ctr: m?.ctr ?? 0,
        cpc: m?.cpc ?? 0,
        cpm: m?.cpm ?? 0,
        landing_page_views: m?.lp_views ?? 0,
        checkouts_iniciados: m?.checkouts ?? 0,
        valor_conversao: m?.faturamento ?? 0,
      };
    })
    .sort((a, b) => b.spend - a.spend);
```

- [ ] **Step 3: Verificar com `tsc`**

Run: `npx tsc --noEmit`
Expected: nenhuma saída.

- [ ] **Step 4: Conferir a rota real com o dev server de pé**

Rodar `npm run dev` (se não estiver de pé) e, num terminal separado:

```bash
curl -s "http://localhost:3000/api/meta/adsets/list?campaignId=<CAMPAIGN_ID>&range=today" | node -e "process.stdin.pipe(require('fs').createWriteStream('/dev/stdout'))"
```

(ou simplesmente `curl -s "http://localhost:3000/api/meta/adsets/list?campaignId=<CAMPAIGN_ID>&range=today"` e ler o JSON)

Expected: cada objeto em `adsets[]` tem `alcance`, `frequencia`, `cliques_link`, `ctr`, `cpc`, `cpm`, `landing_page_views`, `checkouts_iniciados`, `valor_conversao` preenchidos (não `undefined`), com os mesmos valores conferidos na Task 1 Step 5 para o conjunto correspondente.

- [ ] **Step 5: Commit**

Task pronta. **Não executar `git commit`** — informar ao Fernando e aguardar autorização.

---

### Task 3: Linhas clicáveis + grid de métricas do conjunto selecionado (`AdsetsPanel.tsx`)

**Files:**
- Modify: `src/components/campaigns/AdsetsPanel.tsx` (arquivo inteiro — 247 linhas, mudanças em vários pontos)

**Interfaces:**
- Consumes: `AdsetOverviewRow` (Task 2) via `GET /api/meta/adsets/list` — mesma forma já consumida hoje, com os campos novos. `MetaMetricsGrid` de `src/components/campaigns/MetaMetricsGrid.tsx` (já existe, `interface MetaMetricsGridProps { metrics: CampaignMetrics; ticketMedio?: number; rangeLabel?: string }`, sem mudanças nela). `CampaignMetrics` de `src/types/index.ts` (já existe, sem mudanças).
- Produces: nada consumido por task futura — é a última task do plano.

- [ ] **Step 1: Estender a interface local `AdsetRow` e importar o que falta**

No topo de `src/components/campaigns/AdsetsPanel.tsx`, substituir:

```ts
import React, { useCallback, useEffect, useState } from 'react';
import { Layers, RefreshCw, Pause, Play } from 'lucide-react';

type AdsetSaude = 'escalar' | 'otimizar' | 'pausar';

interface AdsetRow {
  id: string;
  name: string;
  status: string;
  effective_status: string;
  daily_budget?: string;
  spend: number;
  impressoes: number;
  compras: number;
  roas: number;
  cpa: number;
  saude: AdsetSaude;
}
```

por:

```ts
import React, { useCallback, useEffect, useState } from 'react';
import { Layers, RefreshCw, Pause, Play } from 'lucide-react';
import { MetaMetricsGrid } from './MetaMetricsGrid';
import { CampaignMetrics } from '@/types';

type AdsetSaude = 'escalar' | 'otimizar' | 'pausar';

interface AdsetRow {
  id: string;
  name: string;
  status: string;
  effective_status: string;
  daily_budget?: string;
  spend: number;
  impressoes: number;
  compras: number;
  roas: number;
  cpa: number;
  saude: AdsetSaude;
  alcance: number;
  frequencia: number;
  cliques_link: number;
  ctr: number;
  cpc: number;
  cpm: number;
  landing_page_views: number;
  checkouts_iniciados: number;
  valor_conversao: number;
}
```

⚠️ Não importar nada de `@/lib/meta-api` aqui — esse módulo é server-only (usa `META_ACCESS_TOKEN` direto) e este componente é `"use client"`. O cálculo de `escala_status` do Step 4 é uma função local, duplicada de propósito.

- [ ] **Step 2: Adapter — converter `AdsetRow` em `CampaignMetrics`**

Logo antes da declaração `export function AdsetsPanel(...)`, adicionar:

```ts
/** Mesmos limiares de `computeEscalaStatus` em src/lib/meta-api.ts — duplicado
 * localmente porque este é um componente client e aquele módulo é server-only. */
function escalaStatusDoConjunto(roas: number, compras: number): CampaignMetrics['escala_status'] {
  if (compras >= 1 && roas >= 2) return 'escalavel';
  if (roas >= 1) return 'otimizar';
  return 'nao_escalar';
}

/** Converte a linha do conjunto (formato AdsetOverviewRow) no formato que o
 * MetaMetricsGrid já sabe renderizar — o mesmo componente usado pela campanha. */
function adsetRowToCampaignMetrics(row: AdsetRow): CampaignMetrics {
  const connect_rate = row.cliques_link > 0 ? Math.min(row.landing_page_views / row.cliques_link, 1) : 0;
  const conversao_lp = row.landing_page_views > 0 ? row.checkouts_iniciados / row.landing_page_views : 0;
  const conversao_checkout = row.checkouts_iniciados > 0 ? row.compras / row.checkouts_iniciados : 0;
  const conversao_global = row.impressoes > 0 ? row.compras / row.impressoes : 0;
  return {
    id: row.id,
    campaign_id: row.id,
    data: new Date().toISOString(),
    impressoes: row.impressoes,
    alcance: row.alcance,
    frequencia: row.frequencia,
    cliques_link: row.cliques_link,
    ctr: row.ctr,
    cpc: row.cpc,
    cpm: row.cpm,
    valor_gasto: row.spend,
    landing_page_views: row.landing_page_views,
    checkouts_iniciados: row.checkouts_iniciados,
    compras: row.compras,
    valor_conversao: row.valor_conversao,
    roas: row.roas,
    cpa: row.cpa,
    connect_rate,
    conversao_lp,
    conversao_checkout,
    conversao_global,
    escala_status: escalaStatusDoConjunto(row.roas, row.compras),
    criado_em: new Date().toISOString(),
  };
}
```

- [ ] **Step 3: Estado de seleção + seleção padrão (maior gasto)**

Dentro de `export function AdsetsPanel(...)`, logo abaixo de:

```ts
  const [rows, setRows] = useState<AdsetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionState, setActionState] = useState<Record<string, ActionState>>({});
  const [actionErr, setActionErr] = useState<Record<string, string>>({});
```

adicionar:

```ts
  const [selectedAdsetId, setSelectedAdsetId] = useState<string | null>(null);
```

E logo abaixo do `useEffect` existente:

```ts
  useEffect(() => {
    setRows([]);
    setActionState({});
    setActionErr({});
    fetchAdsets();
  }, [fetchAdsets]);
```

adicionar um novo `useEffect`:

```ts
  // Seleciona o conjunto de maior gasto por padrão (rows já vem ordenado por
  // spend em fetchAdsetsOverview). Mantém a seleção atual se ela ainda existir
  // na lista nova (ex.: só métricas mudaram, não a lista de conjuntos).
  useEffect(() => {
    setSelectedAdsetId((prev) => {
      if (prev && rows.some((r) => r.id === prev)) return prev;
      return rows[0]?.id ?? null;
    });
  }, [rows]);
```

- [ ] **Step 4: Linha clicável, destaque visual, e botão isolado do clique da linha**

Substituir o bloco `<tr key={r.id} ...>` inteiro (dentro do `.map((r) => {...})` do `<tbody>`):

```tsx
                {rows.map((r) => {
                  const state = actionState[r.id] || 'idle';
                  const ativo = r.effective_status === 'ACTIVE';
                  return (
                    <tr key={r.id} className="border-t border-[#1E1E28] hover:bg-[#16161d]">
```

por:

```tsx
                {rows.map((r) => {
                  const state = actionState[r.id] || 'idle';
                  const ativo = r.effective_status === 'ACTIVE';
                  const selecionado = r.id === selectedAdsetId;
                  return (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedAdsetId(r.id)}
                      className={`border-t cursor-pointer transition-colors ${
                        selecionado
                          ? 'border-[#1E1E28] bg-[#6366F1]/10 border-l-2 border-l-[#6366F1]'
                          : 'border-[#1E1E28] hover:bg-[#16161d]'
                      }`}
                    >
```

E, dentro da mesma linha, substituir o `onClick` do botão de Pausar/Ativar:

```tsx
                        <button
                          onClick={() => handleToggle(r)}
```

por:

```tsx
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggle(r);
                          }}
```

- [ ] **Step 5: Renderizar o grid do conjunto selecionado abaixo da tabela**

Localizar o `const selected = ...` — este componente não tem essa constante ainda; adicionar logo antes do `return (` do componente:

```ts
  const selectedAdset = rows.find((r) => r.id === selectedAdsetId) || null;
```

Depois, substituir o fechamento do bloco da tabela:

```tsx
      {rows.length > 0 && (
        <div className="bg-[#111116] border border-[#2A2A38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
            <table className="w-full text-[11px]">
              {/* ... thead/tbody sem mudança de estrutura, só o <tr> do Step 4 ... */}
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
```

por (mantendo tudo dentro do `{rows.length > 0 && (...)}` igual, só acrescentando o bloco do grid **depois** dele, ainda dentro da `<div>` raiz do componente):

```tsx
      {rows.length > 0 && (
        <div className="bg-[#111116] border border-[#2A2A38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
            <table className="w-full text-[11px]">
              {/* thead/tbody inalterados, exceto o <tr> do Step 4 */}
            </table>
          </div>
        </div>
      )}

      {selectedAdset && (
        <div className="mt-2">
          <h4 className="text-[12px] font-bold text-[#F1F1F3] mb-1">
            Métricas do conjunto: <span className="text-[#6366F1]">{selectedAdset.name}</span>
          </h4>
          <MetaMetricsGrid
            metrics={adsetRowToCampaignMetrics(selectedAdset)}
            rangeLabel={rangeLabel}
          />
        </div>
      )}
    </div>
  );
}
```

Nota: `rangeLabel` já é uma prop do componente (`rangeLabel = 'Últimos 30 dias'`, default) — não precisa de estado novo.

- [ ] **Step 6: Verificar com `tsc`**

Run: `npx tsc --noEmit`
Expected: nenhuma saída.

- [ ] **Step 7: Verificar na tela real**

Com o dev server de pé, abrir `/meta-ads/campanhas`, selecionar uma campanha com pelo menos um conjunto:

1. Confirmar que a primeira linha da tabela de conjuntos já aparece destacada (borda esquerda `#6366F1`) e que o grid "Métricas do conjunto: ..." aparece logo abaixo, com números diferentes de zero se o conjunto teve entrega.
2. Clicar em outro conjunto (se houver mais de um) e confirmar que o destaque muda de linha e o grid atualiza para os números daquele conjunto.
3. Clicar no botão Pausar/Ativar de uma linha que **não** é a selecionada e confirmar que ele NÃO troca a seleção (só executa a ação de pausar/ativar).
4. Comparar CTR e CPC do grid do conjunto selecionado contra a coluna "CTR (taxa de cliques no link)" / "CPC (custo por clique no link)" do Gerenciador de Anúncios de verdade, na aba "Conjuntos de anúncios", mesmo período — mesmo padrão de verificação usado no fix do CTR/CPC do dashboard nesta sessão.

- [ ] **Step 8: Commit**

Task pronta, plano completo. **Não executar `git commit`** — informar ao Fernando que as três tasks estão prontas e testadas, e aguardar autorização para commitar tudo de uma vez (ou como ele preferir).

---

## Self-Review (feito ao escrever este plano)

- **Cobertura da spec:** seletor por linha clicável (Task 3 Step 4) ✓, seleção padrão maior gasto (Task 3 Step 3) ✓, grid completo reaproveitado (Task 3 Step 2 e 5) ✓, tabela resumo e controles mantidos (Task 3 Step 4 só adiciona `onClick`/classe, não remove nenhuma coluna) ✓, dados vindos da API do Meta com CTR/CPC por cliques no link (Task 1) ✓, sem rota nova (Task 2 estende a existente) ✓.
- **Placeholders:** nenhum "TBD"/"implementar depois" — todo trecho de código é o código final.
- **Consistência de tipos:** `AdsetOverviewRow` (Task 2) e a `AdsetRow` local (Task 3) têm exatamente os mesmos nomes de campo (`alcance`, `frequencia`, `cliques_link`, `ctr`, `cpc`, `cpm`, `landing_page_views`, `checkouts_iniciados`, `valor_conversao`) — conferido campo a campo. `BreakdownRow` (Task 1) alimenta `AdsetOverviewRow` (Task 2) via `m?.<campo> ?? 0`, todos os seis campos novos batendo em nome exceto `lp_views`→`landing_page_views`, `checkouts`→`checkouts_iniciados`, `faturamento`→`valor_conversao` — já assim na Task 2 Step 2 (renomeados na hora de montar o objeto de retorno).
