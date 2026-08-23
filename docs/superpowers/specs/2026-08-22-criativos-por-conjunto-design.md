# Design: Criativos filtráveis por Conjunto, com métricas e controle por anúncio

**Data:** 22/08/2026
**Rota:** `/meta-ads/campanhas`
**Componente principal:** `src/components/campaigns/AdCreatives.tsx`

## Contexto

`/meta-ads/campanhas` já replica parte da hierarquia da Meta (Campanha → Conjuntos, via
`AdsetsPanel`, feito em 21/08/2026 — ver `NOTES.md`). O nível "Anúncios" existe hoje como
`AdCreatives`, mas é uma galeria estática: mostra imagem + copy + status de todos os anúncios
da campanha de uma vez, sem filtro por conjunto, sem métricas por anúncio, sem controle de
status individual.

Esta feature evolui `AdCreatives` para o mesmo nível de granularidade que os Conjuntos já têm:
filtro por conjunto (sincronizado com o `AdsetsPanel` acima), métricas-chave por anúncio, e
pausar/ativar direto no card.

## Objetivo

1. Filtrar os criativos pelo conjunto selecionado no `AdsetsPanel`, com opção "Todos os
   Criativos".
2. Pausar/Ativar cada anúncio individualmente (`ad_id`), na conta real da Meta.
3. Mostrar métricas-chave por anúncio: Gasto, CTR, CPC, Compras/Checkouts, ROAS.
4. Manter a fidelidade visual atual (thumbnail, copy, tags de status) — não virar tabela densa.

## Arquitetura de estado (Campanha → Conjunto selecionado → Anúncios)

O estado do conjunto selecionado, hoje interno ao `AdsetsPanel` (`useState` local), sobe para
`CampanhasInner` (`src/app/meta-ads/campanhas/page.tsx`) e passa a ser compartilhado:

- **`AdsetsPanel` vira controlado**: recebe `selectedAdsetId: string | null` e
  `onSelectAdset: (id: string) => void` por prop, no lugar do `useState` interno atual. O
  clique numa linha chama `onSelectAdset(row.id)`. O `useEffect` que hoje seleciona
  automaticamente o conjunto de maior gasto ao carregar `rows` continua existindo, mas passa a
  chamar o callback do pai em vez de `setState` local.
- **`AdCreatives` recebe o mesmo `selectedAdsetId` e `onSelectAdset`** por prop, e ganha um
  estado local exclusivo: `showAll: boolean` (default `false`).
  - Aba **"Todos os Criativos"** → `setShowAll(true)`. Não mexe no `selectedAdsetId`
    compartilhado — o `AdsetsPanel` continua com a linha dele realçada.
  - Clicar numa aba de conjunto específico dentro de `AdCreatives` → `setShowAll(false)` **e**
    chama `onSelectAdset(id)` — isso também realça a linha correspondente no `AdsetsPanel`.
  - `useEffect` observando `selectedAdsetId`: sempre que o valor muda, força
    `setShowAll(false)`. Efeito prático: clicar numa linha do `AdsetsPanel` sempre "puxa" os
    Criativos de volta para aquele conjunto, mesmo que estivessem em "Todos".

Não há loop: o efeito acima também dispara quando a própria `AdCreatives` chama
`onSelectAdset`, mas nesse caso `showAll` já é `false` (no-op).

## Data fetching

### `fetchAdsOverview(campaignId, date)` — novo, em `src/lib/meta-api.ts`

Mirror de `fetchAdsetsOverview` (já existente, linha ~759). Substitui a lógica hoje embutida
na rota `/api/meta/creatives`, migrando-a para o lib (mesmo padrão dos Conjuntos: rota fina,
lógica de fetch no `meta-api.ts`).

Passos internos:
1. `GET /{campaignId}/ads` com
   `fields=name,status,effective_status,adset_id,adset{name},creative.thumbnail_width(512).thumbnail_height(512){id,title,body,image_url,thumbnail_url,image_hash,asset_feed_spec,object_story_spec}`
   (o padrão `adset{name}` já tem precedente nesta mesma rota, no sub-campo `creative{...}`).
2. `GET /{campaignId}/insights?level=ad&fields=ad_id,ad_name,${ANALYSIS_FIELDS}` — reaproveita
   a constante `ANALYSIS_FIELDS` e `mapBreakdownRow()` já existentes (mesma metodologia de
   CTR/CPC por clique-no-link, ROAS, compras, checkouts — não reintroduzir o bug de "todos os
   cliques" corrigido em 21/08/2026).
3. Resolve hash de imagem via `/adimages` — lógica já existente em `/api/meta/creatives`,
   apenas realocada para cá.
4. Merge por `ad.id` ↔ `insight.ad_id`, retorna `AdOverviewRow[]`.

### `AdOverviewRow` — novo tipo em `src/types/index.ts`

Mirror de `AdsetOverviewRow` (linha ~98):

```ts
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

### Rota `/api/meta/creatives` fica fina

Só chama `fetchAdsOverview(campaignId, date)` e devolve `{ success, ads, accountId }`. Ganha os
parâmetros de período que hoje não tem — `range` (default `last_30d`) ou `since`/`until`,
igual `/api/meta/adsets/list`.

### Toggle de status — `updateAdStatus`

O corpo de `updateAdsetStatus` (linha ~813) já é 100% genérico — só faz
`POST {GRAPH}/{id}?status=...`, nada específico de "adset". Extrai-se um helper privado
`setMetaEntityStatus(id, status)` usado por `updateAdsetStatus` (mantém assinatura, chama o
helper) e pelo novo `updateAdStatus(adId, status)` — evita duplicar a chamada de rede e o
tratamento de erro.

Nova rota `POST /api/meta/ad`, espelhando `/api/meta/adset` exatamente: body
`{ adId: string, status: 'PAUSED' | 'ACTIVE' }`.

## UI — `AdCreatives.tsx`

- **Abas** acima do grid: "Todos" + uma por conjunto. Nome e id vêm dos próprios
  `adsetId`/`adsetName` já presentes em cada `AdOverviewRow` — sem chamada extra.
- **Card**: mantém thumbnail + nome + status badge + título + copy (como hoje). Ganha uma
  faixa compacta abaixo da copy com **Gasto** e **ROAS** (badge colorido: verde ROAS ≥2,
  amarelo ≥1, vermelho <1 — mesmos limiares do `AdsetsPanel`), e um botão **Pausar/Ativar**
  pequeno com `window.confirm()` e `stopPropagation()` no clique — mesmo padrão exato do botão
  de conjunto em `AdsetsPanel`.
- **Modal expandido**: entre a copy e o preview de publicação, um mini-grid novo e compacto
  (não o `MetaMetricsGrid` de 16 métricas — grande demais para um anúncio individual) com
  **Gasto, CTR, CPC, Checkouts/Compras, ROAS**.

## Fora de escopo

- `MetaMetricsGrid` não muda — continua exclusivo de Campanha/Conjunto.
- Sem paginação de anúncios (mantém `limit=50` já existente em `/ads`).
- Preview de publicação (Ad Preview API) intocado.
- Sem teste automatizado (projeto não tem suíte — validação é `tsc --noEmit` + clique manual no
  navegador, como nas features anteriores).

## Riscos / pontos de atenção para o plano

- Mover a lógica de `/api/meta/creatives` para `meta-api.ts` é um refactor real, não só
  aditivo — o plano deve tratar isso como uma task própria (com verificação de que nada quebrou
  no fluxo atual) antes de somar o filtro por conjunto e as métricas.
- Converter `AdsetsPanel` de estado interno para controlado é uma mudança de contrato do
  componente — qualquer outro lugar que o use (hoje só `campanhas/page.tsx`) precisa ser
  ajustado junto, na mesma task.
