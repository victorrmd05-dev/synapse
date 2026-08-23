# Criativos filtráveis por Conjunto — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Evoluir "Criativos da Campanha" (`/meta-ads/campanhas`) para filtrar por conjunto
selecionado (sincronizado com `AdsetsPanel`), mostrar métricas-chave por anúncio (Gasto, CTR,
CPC, Checkouts/Compras, ROAS) e permitir pausar/ativar cada anúncio individualmente.

**Architecture:** Backend segue o mesmo padrão já usado pelos Conjuntos (`fetchAdsetsOverview`
→ rota fina → componente): novo `fetchAdsOverview` em `meta-api.ts` centraliza fetch de
anúncio+criativo+métricas, migrando a lógica hoje embutida em `/api/meta/creatives`. O estado
"conjunto selecionado", hoje interno ao `AdsetsPanel`, sobe para a página (`CampanhasInner`) e
passa a ser compartilhado entre `AdsetsPanel` (controlado) e `AdCreatives` (que ganha um
override local "Todos").

**Tech Stack:** Next.js 14 App Router, TypeScript strict, React (client components), Meta
Marketing Graph API v21.0 (chamada direta, sem SDK), Supabase (não usado nesta feature).

## Global Constraints

- Projeto não tem suíte de testes. "Testar" = `npx tsc --noEmit` + verificação manual (dev
  server / clique no navegador). Não existe `npm run type-check`.
- `cliques_link`/CTR/CPC **sempre** derivados de `inline_link_clicks` (via `ANALYSIS_FIELDS` +
  `mapBreakdownRow`, já existentes em `src/lib/meta-api.ts`) — nunca usar o campo `clicks` bruto
  da Meta (é "todos os cliques", bug já corrigido em 21/08/2026, não reintroduzir).
- `src/lib/meta-api.ts` é server-only — nunca importar em componente `"use client"`.
- **Nunca** chamar `POST /api/meta/ad` (nem `/api/meta/adset`) de forma automatizada durante
  verificação — altera a conta REAL da Meta (pausa/ativa anúncio de verdade). Verificação
  dessas rotas é só leitura de código + `tsc --noEmit`; o clique manual (com o `confirm()` da
  UI) fica para o Fernando.
- Sem `git commit`/`git push` a menos que explicitamente pedido nesta execução (Rule #1 do
  `CLAUDE.md` — vale mesmo dentro de fluxo de subagente).
- Design system: `bg-[#0D0D14]` fundo, `bg-[#111116]`/`#1A1A24` cards, `border-[#2A2A38]`
  bordas, `text-[#F1F1F3]` texto primário, `text-[#8B8BA0]` secundário, `#6366F1` cor de ação/
  destaque, verde `#22C55E`/amarelo `#EAB308`/vermelho `#EF4444` para saúde/ROAS. Sem fundo
  claro, sem `border-2`, sem gradiente.

---

### Task 1: Backend — `fetchAdsOverview`, `AdOverviewRow`, `updateAdStatus`, rotas

**Files:**
- Modify: `src/types/index.ts` (após linha 119, logo depois de `AdsetOverviewRow`)
- Modify: `src/lib/meta-api.ts` (import de tipos no topo; nova função após `fetchAdsetsOverview`,
  ~linha 807; refactor de `updateAdsetStatus`, linhas 809-829)
- Modify: `src/app/api/meta/creatives/route.ts` (reescrita completa — fica fina)
- Create: `src/app/api/meta/ad/route.ts`

**Interfaces:**
- Consome: `DateParams`, `dateQuery()`, `ANALYSIS_FIELDS`, `mapBreakdownRow()`,
  `fetchInsightRows()`, `BreakdownRow` — todos já existentes em `src/lib/meta-api.ts`.
- Produz: `AdOverviewRow` (tipo, `src/types/index.ts`), `fetchAdsOverview(campaignId, date):
  Promise<AdOverviewRow[]>`, `updateAdStatus(adId, status): Promise<{success, error?}>` (ambos
  em `src/lib/meta-api.ts`) — Task 3 consome os três.
- `GET /api/meta/creatives?campaignId=X&range=Y` (ou `&since=&until=`) agora devolve
  `{ success, ads: AdOverviewRow[], accountId }` — **campo renomeado de `creatives` para
  `ads`**, e a resposta ganhou parâmetro de período (antes não tinha). Task 3 depende disso.
- `POST /api/meta/ad` com body `{ adId: string, status: 'PAUSED' | 'ACTIVE' }` → `{ success,
  error? }`. Task 3 depende disso.

- [ ] **Step 1: Adicionar o tipo `AdOverviewRow`**

Em `src/types/index.ts`, logo após o fechamento de `AdsetOverviewRow` (linha 119, `}`), antes de
`export interface DeepLeak {`:

```ts
// --- Visão por anúncio (galeria de Criativos filtrável por conjunto) ------

export interface AdOverviewRow {
  id: string;
  name: string;
  status: string;
  effective_status: string;
  adsetId: string;
  adsetName: string;
  title: string;
  body: string;
  imageUrl?: string;
  videoUrl?: string;
  creativeId?: string;
  spend: number;
  ctr: number;
  cpc: number;
  compras: number;
  checkouts_iniciados: number;
  roas: number;
  cpa: number;
}
```

- [ ] **Step 2: Importar `AdOverviewRow` em `meta-api.ts`**

Em `src/lib/meta-api.ts`, linha 1-9, o bloco de import de tipos hoje é:

```ts
import type {
  Campaign,
  CampaignMetrics,
  EscalaStatus,
  CampaignAnalysis,
  BreakdownRow,
  BreakdownStatus,
  AdsetOverviewRow,
} from '@/types';
```

Adicionar `AdOverviewRow` à lista:

```ts
import type {
  Campaign,
  CampaignMetrics,
  EscalaStatus,
  CampaignAnalysis,
  BreakdownRow,
  BreakdownStatus,
  AdsetOverviewRow,
  AdOverviewRow,
} from '@/types';
```

- [ ] **Step 3: Criar `fetchAdsOverview` em `meta-api.ts`**

Logo após o fim de `fetchAdsetsOverview` (fecha na linha 807 com `.sort((a, b) => b.spend -
a.spend);\n}`), antes do comentário `/**\n * Altera o status de um conjunto...`, inserir:

```ts
// --- Visão por anúncio (galeria de Criativos, com criativo + métricas) -----

/**
 * Lista os anúncios de uma campanha com criativo (imagem + copy) e métricas do
 * período, mesclando /ads (config + criativo) com /insights?level=ad (números).
 * Usa v21.0 da Graph API (não a constante GRAPH em v19.0) porque o sub-campo
 * aninhado `creative.thumbnail_width(...)` só foi validado nessa versão — ver
 * a rota original /api/meta/creatives, de onde esta função herda a lógica.
 */
export async function fetchAdsOverview(
  campaignId: string,
  date: DateParams | string = { preset: 'last_30d' }
): Promise<AdOverviewRow[]> {
  if (!META_ACCESS_TOKEN || !AD_ACCOUNT_ID) {
    throw new Error('Credenciais Meta ausentes no .env.local');
  }

  const adsUrl =
    `https://graph.facebook.com/v21.0/${campaignId}/ads?fields=name,status,effective_status,adset_id,adset{name},creative.thumbnail_width(512).thumbnail_height(512){id,title,body,image_url,thumbnail_url,image_hash,asset_feed_spec,object_story_spec}` +
    `&access_token=${META_ACCESS_TOKEN}&limit=50`;

  const [adsResp, insights] = await Promise.all([
    fetch(adsUrl, { cache: 'no-store' }).then((r) => r.json()),
    fetchInsightRows(campaignId, `level=ad&${dateQuery(date)}&fields=ad_id,ad_name,${ANALYSIS_FIELDS}&limit=300`),
  ]);

  if (adsResp.error) throw new Error(adsResp.error.message);

  const ads = adsResp.data || [];

  // Criativos Advantage+ (asset_feed_spec) só trazem o HASH da imagem —
  // resolve em URL cheia via /adimages (uma chamada em lote, best-effort).
  const hashes = new Set<string>();
  for (const ad of ads) {
    const c = ad.creative || {};
    if (c.image_hash) hashes.add(c.image_hash);
    for (const img of c.asset_feed_spec?.images || []) if (img.hash) hashes.add(img.hash);
    const ossHash = c.object_story_spec?.link_data?.image_hash;
    if (ossHash) hashes.add(ossHash);
  }
  const hashUrl = new Map<string, string>();
  if (hashes.size > 0) {
    try {
      const hu = `https://graph.facebook.com/v21.0/${AD_ACCOUNT_ID}/adimages?hashes=${encodeURIComponent(JSON.stringify(Array.from(hashes)))}&fields=hash,url&access_token=${META_ACCESS_TOKEN}`;
      const hd = await (await fetch(hu, { cache: 'no-store' })).json();
      for (const img of hd.data || []) if (img.hash && img.url) hashUrl.set(img.hash, img.url);
    } catch {
      // segue com o thumbnail 512px
    }
  }

  const metricById = new Map<string, BreakdownRow>();
  for (const r of insights) {
    metricById.set(r.ad_id, mapBreakdownRow(r, r.ad_name || 'Anúncio'));
  }

  return ads.map((ad: any) => {
    const c = ad.creative || {};
    const afs = c.asset_feed_spec;
    const linkData = c.object_story_spec?.link_data || c.object_story_spec?.video_data || {};

    const title = c.title || afs?.titles?.[0]?.text || linkData.name || linkData.title || '';
    const body = c.body || afs?.bodies?.[0]?.text || linkData.message || linkData.description || '';

    const afsHash = afs?.images?.[0]?.hash;
    const imageUrl =
      c.image_url ||
      (c.image_hash && hashUrl.get(c.image_hash)) ||
      (afsHash && hashUrl.get(afsHash)) ||
      (linkData.image_hash && hashUrl.get(linkData.image_hash)) ||
      linkData.picture ||
      c.thumbnail_url ||
      '';
    const videoUrl = afs?.videos?.[0]?.url || linkData.video_id || '';

    const m = metricById.get(ad.id);

    return {
      id: ad.id as string,
      name: (ad.name as string) || '',
      status: (ad.status as string) || 'UNKNOWN',
      effective_status: (ad.effective_status as string) || ad.status || 'UNKNOWN',
      adsetId: ad.adset_id as string,
      adsetName: (ad.adset?.name as string) || 'Conjunto',
      title,
      body,
      imageUrl,
      videoUrl,
      creativeId: c.id,
      spend: m?.spend ?? 0,
      ctr: m?.ctr ?? 0,
      cpc: m?.cpc ?? 0,
      compras: m?.compras ?? 0,
      checkouts_iniciados: m?.checkouts ?? 0,
      roas: m?.roas ?? 0,
      cpa: m?.cpa ?? 0,
    };
  });
}
```

- [ ] **Step 4: Extrair `setMetaEntityStatus` e adicionar `updateAdStatus`**

Em `src/lib/meta-api.ts`, linhas 809-829, o código hoje é:

```ts
/**
 * Altera o status de um conjunto (ad set) na conta real — PAUSED ou ACTIVE.
 * Requer que o token tenha permissão de escrita (ads_management).
 */
export async function updateAdsetStatus(
  adsetId: string,
  status: 'PAUSED' | 'ACTIVE'
): Promise<{ success: boolean; error?: string }> {
  if (!META_ACCESS_TOKEN) {
    return { success: false, error: 'META_ACCESS_TOKEN ausente no .env.local.' };
  }
  try {
    const params = new URLSearchParams({ status, access_token: META_ACCESS_TOKEN });
    const res = await fetch(`${GRAPH}/${adsetId}?${params.toString()}`, { method: 'POST' });
    const data = await res.json();
    if (data.error) return { success: false, error: data.error.message };
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e?.message || 'Falha ao atualizar o conjunto.' };
  }
}
```

Substituir por:

```ts
/** Chamada de escrita compartilhada por qualquer nó da Graph API (adset, ad, ...). */
async function setMetaEntityStatus(
  id: string,
  status: 'PAUSED' | 'ACTIVE'
): Promise<{ success: boolean; error?: string }> {
  if (!META_ACCESS_TOKEN) {
    return { success: false, error: 'META_ACCESS_TOKEN ausente no .env.local.' };
  }
  try {
    const params = new URLSearchParams({ status, access_token: META_ACCESS_TOKEN });
    const res = await fetch(`${GRAPH}/${id}?${params.toString()}`, { method: 'POST' });
    const data = await res.json();
    if (data.error) return { success: false, error: data.error.message };
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e?.message || 'Falha ao atualizar o status.' };
  }
}

/**
 * Altera o status de um conjunto (ad set) na conta real — PAUSED ou ACTIVE.
 * Requer que o token tenha permissão de escrita (ads_management).
 */
export async function updateAdsetStatus(
  adsetId: string,
  status: 'PAUSED' | 'ACTIVE'
): Promise<{ success: boolean; error?: string }> {
  return setMetaEntityStatus(adsetId, status);
}

/**
 * Altera o status de um anúncio na conta real — PAUSED ou ACTIVE.
 * Requer que o token tenha permissão de escrita (ads_management).
 */
export async function updateAdStatus(
  adId: string,
  status: 'PAUSED' | 'ACTIVE'
): Promise<{ success: boolean; error?: string }> {
  return setMetaEntityStatus(adId, status);
}
```

- [ ] **Step 5: Reescrever `src/app/api/meta/creatives/route.ts`**

Substituir o arquivo inteiro por:

```ts
import { NextResponse } from 'next/server';
import { fetchAdsOverview, hasMetaCredentials } from '@/lib/meta-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Busca os anúncios de uma campanha no Meta Ads, com criativo (imagem + copy)
 * e métricas do período (gasto, CTR, CPC, checkouts/compras, ROAS).
 * GET /api/meta/creatives?campaignId=<campaign_id>[&range=last_30d]
 * ou período personalizado: &since=YYYY-MM-DD&until=YYYY-MM-DD
 *
 * Retorna: { success, ads: AdOverviewRow[], accountId }
 */
export async function GET(req: Request) {
  if (!hasMetaCredentials()) {
    return NextResponse.json(
      { success: false, error: 'Credenciais Meta ausentes no .env.local.' },
      { status: 400 }
    );
  }

  const { searchParams } = new URL(req.url);
  const campaignId = searchParams.get('campaignId');
  const range = searchParams.get('range') || 'last_30d';
  const since = searchParams.get('since');
  const until = searchParams.get('until');

  if (!campaignId) {
    return NextResponse.json(
      { success: false, error: 'Parâmetro campaignId é obrigatório.' },
      { status: 400 }
    );
  }

  try {
    const date = since && until ? { since, until } : { preset: range };
    const ads = await fetchAdsOverview(campaignId, date);
    const accountId = (process.env.META_AD_ACCOUNT_ID || '').replace(/^act_/, '');
    return NextResponse.json({ success: true, ads, accountId });
  } catch (error: any) {
    console.error('Falha ao buscar criativos:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Erro desconhecido.' },
      { status: 502 }
    );
  }
}
```

- [ ] **Step 6: Criar `src/app/api/meta/ad/route.ts`**

```ts
import { NextResponse } from 'next/server';
import { updateAdStatus, hasMetaCredentials } from '@/lib/meta-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Ação de escrita na conta Meta: pausar/ativar um anúncio.
 * POST { adId: string, status: 'PAUSED' | 'ACTIVE' }
 * ⚠️ Altera a conta real — requer token com permissão ads_management.
 */
export async function POST(req: Request) {
  if (!hasMetaCredentials()) {
    return NextResponse.json(
      { success: false, error: 'Credenciais Meta ausentes no .env.local.' },
      { status: 400 }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'JSON inválido.' }, { status: 400 });
  }

  const { adId, status } = body || {};
  if (!adId || (status !== 'PAUSED' && status !== 'ACTIVE')) {
    return NextResponse.json(
      { success: false, error: 'adId e status (PAUSED|ACTIVE) são obrigatórios.' },
      { status: 400 }
    );
  }

  const result = await updateAdStatus(String(adId), status);
  return NextResponse.json(result, { status: result.success ? 200 : 502 });
}
```

- [ ] **Step 7: Verificar tipos**

Run: `npx tsc --noEmit`
Expected: sem erros novos relacionados a `meta-api.ts`, `types/index.ts`,
`api/meta/creatives/route.ts` ou `api/meta/ad/route.ts`.

- [ ] **Step 8: Verificação read-only contra a Meta real**

Suba o dev server em background (`npm run dev`), espere ficar pronto, e rode este script
descartável (evita problema de encoding do curl no Git Bash — ver `CLAUDE.md` item 9):

```js
// scripts-temp-verify.mjs (não faz parte do repo — script descartável)
const res = await fetch('http://localhost:3000/api/meta/creatives?campaignId=120251106479960364&range=last_30d');
const json = await res.json();
console.log('success:', json.success);
console.log('accountId:', json.accountId);
console.log('total ads:', json.ads?.length);
console.log('primeiro ad (chaves):', json.ads?.[0] ? Object.keys(json.ads[0]) : null);
console.log('primeiro ad (amostra):', json.ads?.[0]);
```

Run: `node scripts-temp-verify.mjs`

Expected: `success: true`, `ads` é um array não-vazio, cada item tem as chaves de
`AdOverviewRow` (`id, name, status, effective_status, adsetId, adsetName, title, body,
imageUrl, videoUrl, creativeId, spend, ctr, cpc, compras, checkouts_iniciados, roas, cpa`), e
`adsetId`/`adsetName` batem com os dois conjuntos já conhecidos da campanha
(`CJ01_PROSPECCAO_PRATICIDADE_R$10D` / `CJ02_PROSPECCAO_VALOR_OFERTA_R$10D`). Depois, apague o
script descartável e derrube o dev server (`npm run dev` rodava em background).

- [ ] **Step 9: Commit**

Não commitar — deixe as mudanças no working tree e reporte quais arquivos ficaram prontos. O
commit é feito pelo Fernando/controller, nunca automaticamente (Rule #1 do `CLAUDE.md`).

---

### Task 2: `AdsetsPanel` controlado + estado compartilhado em `campanhas/page.tsx`

**Files:**
- Modify: `src/components/campaigns/AdsetsPanel.tsx`
- Modify: `src/app/meta-ads/campanhas/page.tsx`

**Interfaces:**
- Consome: nenhuma interface nova de Task 1 (esta task só move onde o estado
  `selectedAdsetId` mora, não toca em dados da Meta).
- Produz: `AdsetsPanelProps` ganha `selectedAdsetId: string | null` e `onSelectAdset: (id:
  string) => void` — obrigatórios (sem default), o pai é quem controla. `CampanhasInner` ganha
  `const [selectedAdsetId, setSelectedAdsetId] = useState<string | null>(null)`, consumido por
  Task 3 também (passado para `AdCreatives`).

- [ ] **Step 1: Tornar `AdsetsPanel` controlado**

Em `src/components/campaigns/AdsetsPanel.tsx`:

a) Na interface `AdsetsPanelProps` (linhas 8-14), adicionar os dois campos:

```ts
interface AdsetsPanelProps {
  campaignId: string;
  /** Query string do período (ex.: "range=last_7d" ou "since=...&until=..."). */
  rangeQuery?: string;
  /** Rótulo humano do período (ex.: "Últimos 7 dias"). */
  rangeLabel?: string;
  /** Conjunto selecionado — controlado pelo pai, compartilhado com AdCreatives. */
  selectedAdsetId: string | null;
  onSelectAdset: (id: string) => void;
}
```

b) Na assinatura do componente (linha 88-92), adicionar os dois novos props e remover o
`useState` local (linha 98):

Hoje:

```tsx
export function AdsetsPanel({
  campaignId,
  rangeQuery = 'range=last_30d',
  rangeLabel = 'Últimos 30 dias',
}: AdsetsPanelProps) {
  const [rows, setRows] = useState<AdsetOverviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionState, setActionState] = useState<Record<string, ActionState>>({});
  const [actionErr, setActionErr] = useState<Record<string, string>>({});
  const [selectedAdsetId, setSelectedAdsetId] = useState<string | null>(null);
```

Novo:

```tsx
export function AdsetsPanel({
  campaignId,
  rangeQuery = 'range=last_30d',
  rangeLabel = 'Últimos 30 dias',
  selectedAdsetId,
  onSelectAdset,
}: AdsetsPanelProps) {
  const [rows, setRows] = useState<AdsetOverviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionState, setActionState] = useState<Record<string, ActionState>>({});
  const [actionErr, setActionErr] = useState<Record<string, string>>({});
```

c) O `useEffect` de seleção padrão (linhas 125-130) hoje é:

```tsx
useEffect(() => {
  setSelectedAdsetId((prev) => {
    if (prev && rows.some((r) => r.id === prev)) return prev;
    return rows[0]?.id ?? null;
  });
}, [rows]);
```

Substituir por (mesma lógica, mas escreve no estado do pai):

```tsx
useEffect(() => {
  if (selectedAdsetId && rows.some((r) => r.id === selectedAdsetId)) return;
  if (rows[0]?.id) onSelectAdset(rows[0].id);
}, [rows, selectedAdsetId, onSelectAdset]);
```

d) No `onClick` da linha da tabela (linha 231), trocar `setSelectedAdsetId(r.id)` por
`onSelectAdset(r.id)`:

```tsx
onClick={() => onSelectAdset(r.id)}
```

- [ ] **Step 2: Passar o estado compartilhado em `campanhas/page.tsx`**

Em `src/app/meta-ads/campanhas/page.tsx`:

a) Perto da declaração de `selectedId` (linha 78), adicionar:

```ts
const [selectedAdsetId, setSelectedAdsetId] = useState<string | null>(null);
```

b) No `useEffect` que reseta a Análise Profunda ao trocar de campanha (linhas 208-213), hoje:

```tsx
useEffect(() => {
  setAnalysis(null);
  setDeep(null);
  setDeepError(null);
  setSaveState('idle');
}, [selectedId]);
```

Adicionar o reset do conjunto (evita carregar o `adsetId` da campanha anterior):

```tsx
useEffect(() => {
  setAnalysis(null);
  setDeep(null);
  setDeepError(null);
  setSaveState('idle');
  setSelectedAdsetId(null);
}, [selectedId]);
```

c) Na renderização do `AdsetsPanel` (linhas 563-567), hoje:

```tsx
<AdsetsPanel
  campaignId={selected.meta_campaign_id}
  rangeQuery={rangeToQuery(range)}
  rangeLabel={rangeLabel(range)}
/>
```

Passar os dois novos props:

```tsx
<AdsetsPanel
  campaignId={selected.meta_campaign_id}
  rangeQuery={rangeToQuery(range)}
  rangeLabel={rangeLabel(range)}
  selectedAdsetId={selectedAdsetId}
  onSelectAdset={setSelectedAdsetId}
/>
```

- [ ] **Step 3: Verificar tipos**

Run: `npx tsc --noEmit`
Expected: sem erros. Se aparecer erro em `AdsetsPanel.tsx` sobre `selectedAdsetId`/
`onSelectAdset` não usados no tipo antigo, confirme que o Step 1b removeu o `useState` local
por completo (não deve sobrar `selectedAdsetId`/`setSelectedAdsetId` como estado local).

- [ ] **Step 4: Fumaça manual**

Suba `npm run dev`, abra `/meta-ads/campanhas` no navegador (ou confirme via `curl -s
http://localhost:3000/meta-ads/campanhas | head -c 200` que a rota responde 200, já que não há
Playwright configurado no projeto). Clique numa linha do painel "Conjuntos de Anúncios" e
confirme que ela continua realçando e trocando o grid de métricas embaixo, exatamente como
antes — só a origem do estado mudou. Derrube o dev server depois.

- [ ] **Step 5: Commit**

Não commitar — reporte os arquivos prontos. Commit é feito pelo Fernando/controller.

---

### Task 3: `AdCreatives` — abas por conjunto, métricas no card, pausar/ativar

**Files:**
- Modify: `src/components/campaigns/AdCreatives.tsx` (reescrita quase completa)
- Modify: `src/app/meta-ads/campanhas/page.tsx` (wiring dos novos props)

**Interfaces:**
- Consome: `AdOverviewRow` (Task 1, `@/types`), `GET /api/meta/creatives?campaignId=&range=`
  devolvendo `{ success, ads: AdOverviewRow[], accountId }` (Task 1), `POST /api/meta/ad`
  (Task 1), `selectedAdsetId`/`setSelectedAdsetId` de `CampanhasInner` (Task 2).
- Produz: nada consumido por outra task — esta é a ponta final da feature.

- [ ] **Step 1: Reescrever `src/components/campaigns/AdCreatives.tsx`**

Substituir o arquivo inteiro por:

```tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ImageIcon, ImageOff, RefreshCw, X, ExternalLink, Eye, Pause, Play } from 'lucide-react';
import type { AdOverviewRow } from '@/types';

interface AdCreativesProps {
  campaignId: string;
  /** Query string do período (ex.: "range=last_7d" ou "since=...&until=..."). */
  rangeQuery?: string;
  /** Rótulo humano do período (ex.: "Últimos 7 dias"). */
  rangeLabel?: string;
  /** Conjunto selecionado — controlado pelo pai, compartilhado com AdsetsPanel. */
  selectedAdsetId: string | null;
  onSelectAdset: (id: string) => void;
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

/** Mini-grid de métricas do anúncio, usado dentro do modal expandido. */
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
 * abas por conjunto (sincronizadas com AdsetsPanel + "Todos"), pausar/ativar
 * por anúncio, modal expandido e link direto pro Gerenciador de Anúncios.
 * Lê GET /api/meta/creatives?campaignId=X&range=Y.
 */
export function AdCreatives({
  campaignId,
  rangeQuery = 'range=last_30d',
  rangeLabel = 'Últimos 30 dias',
  selectedAdsetId,
  onSelectAdset,
}: AdCreativesProps) {
  const [ads, setAds] = useState<AdOverviewRow[]>([]);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdOverviewRow | null>(null);
  const [showAll, setShowAll] = useState(false);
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
    setSelected(null);
    fetchAds();
  }, [fetchAds]);

  // Conjunto trocou (via AdsetsPanel ou aba própria) → sai do modo "Todos".
  useEffect(() => {
    setShowAll(false);
  }, [selectedAdsetId]);

  // Troca de anúncio → limpa o preview da publicação
  useEffect(() => {
    setPreviewHtml(null);
    setPreviewFormat(null);
    setPreviewError(null);
  }, [selected?.id]);

  const adsetTabs = useMemo(() => {
    const map = new Map<string, string>();
    for (const ad of ads) map.set(ad.adsetId, ad.adsetName);
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [ads]);

  const visibleAds = showAll || !selectedAdsetId ? ads : ads.filter((a) => a.adsetId === selectedAdsetId);

  const loadPreview = async (format: string) => {
    if (!selected) return;
    setPreviewFormat(format);
    setPreviewLoading(true);
    setPreviewError(null);
    setPreviewHtml(null);
    try {
      const res = await fetch(`/api/meta/preview?adId=${selected.id}&format=${format}`);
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
            onClick={() => setShowAll(true)}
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
                setShowAll(false);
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
            return (
              <div
                key={ad.id}
                onClick={() => setSelected(ad)}
                className="text-left bg-[#111116] border border-[#2A2A38] hover:border-[#6366F1]/50 rounded-xl overflow-hidden transition-colors group cursor-pointer"
              >
                <Thumb ad={ad} size="card" />
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-[#F1F1F3] truncate" title={ad.name}>
                      {ad.name}
                    </span>
                    {statusBadge(ad.status)}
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

      {/* Modal expandido */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-[#111116] border border-[#2A2A38] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#2A2A38] sticky top-0 bg-[#111116]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-[14px] font-bold text-[#F1F1F3] truncate" title={selected.name}>
                  {selected.name}
                </span>
                {statusBadge(selected.status)}
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-[#8B8BA0] hover:text-[#F1F1F3] transition-colors flex-shrink-0"
                title="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <Thumb ad={selected} size="modal" />

            <div className="p-5 space-y-4">
              {selected.title && (
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#8B8BA0] font-semibold">Título</span>
                  <p className="text-[13px] text-[#F1F1F3] font-medium mt-1">{selected.title}</p>
                </div>
              )}
              {selected.body && (
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#8B8BA0] font-semibold">Texto principal</span>
                  <p className="text-[12px] text-[#C7C7D1] leading-relaxed mt-1 whitespace-pre-wrap">{selected.body}</p>
                </div>
              )}
              {!selected.title && !selected.body && (
                <p className="text-[12px] text-[#8B8BA0]">
                  Sem texto disponível — criativo de mídia pura ou formato não exposto pela API.
                </p>
              )}

              <AdMiniMetrics ad={selected} />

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
                href={managerUrl(selected.id)}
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
```

- [ ] **Step 2: Passar os novos props em `campanhas/page.tsx`**

Linha 570, hoje:

```tsx
{/* Criativos dos anúncios (imagem + copy) */}
<AdCreatives campaignId={selected.meta_campaign_id} />
```

Substituir por:

```tsx
{/* Criativos dos anúncios (imagem + copy + métricas, filtrável por conjunto) */}
<AdCreatives
  campaignId={selected.meta_campaign_id}
  rangeQuery={rangeToQuery(range)}
  rangeLabel={rangeLabel(range)}
  selectedAdsetId={selectedAdsetId}
  onSelectAdset={setSelectedAdsetId}
/>
```

- [ ] **Step 3: Verificar tipos**

Run: `npx tsc --noEmit`
Expected: sem erros. Preste atenção especial a `AdOverviewRow` — os nomes de campo usados no
JSX (`ad.checkouts_iniciados`, `ad.adsetId`, `ad.adsetName`, etc.) devem bater exatamente com a
interface definida na Task 1.

- [ ] **Step 4: Fumaça manual (sem tocar em pausar/ativar)**

Suba `npm run dev`, abra `/meta-ads/campanhas`, e confirme visualmente (screenshot ou descrição
do que aparece):
1. A seção "Criativos da Campanha" mostra abas ("Todos" + uma por conjunto).
2. Clicar num conjunto no painel "Conjuntos de Anúncios" acima também muda a aba ativa aqui
   embaixo e filtra os cards.
3. Clicar em "Todos" mostra os anúncios dos dois conjuntos juntos, sem desmarcar a linha
   selecionada no painel de cima.
4. Cada card mostra Gasto + ROAS colorido, e um botão Pausar/Ativar.
5. Abrir um card mostra o modal com o mini-grid de 5 métricas.

**Não clique no botão Pausar/Ativar durante esta verificação** — ele altera a conta real. Deixe
esse clique para o Fernando decidir conscientemente. Derrube o dev server ao final.

- [ ] **Step 5: Commit**

Não commitar — reporte os arquivos prontos. Commit é feito pelo Fernando/controller.
