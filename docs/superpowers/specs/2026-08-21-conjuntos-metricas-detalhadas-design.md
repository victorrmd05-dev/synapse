# Métricas detalhadas por Conjunto de Anúncios — `/meta-ads/campanhas`

**Data:** 21/08/2026
**Status:** Aprovado, aguardando plano de implementação

## Objetivo

Replicar, na tela `/meta-ads/campanhas`, a hierarquia do Gerenciador de Anúncios da Meta
(**Campanha → Conjuntos → Anúncios**), permitindo selecionar um Conjunto de Anúncios (Ad Set)
específico e ver o mesmo grid de métricas completas que hoje só existe no nível da campanha.

Pedido original do Fernando: seletor/abas por conjunto + grid de métricas detalhado
(Impressões, Alcance, Frequência, Cliques no Link, CTR, CPC, CPM, Valor Gasto, LP Views,
Checkouts Init, Compras, Valor Conversão, ROAS, CPA, Lucro Estimado, Margem Lucro), mantendo
a tabela resumo e os controles (Pausar/Ativar) que já existem.

## Estado atual (o que já existe, achado na exploração)

- **`src/components/campaigns/AdsetsPanel.tsx`** já lista os conjuntos com nome, entrega
  (badge Ativo/Pausado), orçamento/dia, gasto, impressões, ROAS, CPA, saúde
  (`escalar`/`otimizar`/`pausar`) e o botão Pausar/Ativar na conta real. Não é clicável hoje.
- **`src/components/campaigns/MetaMetricsGrid.tsx`** já é o grid completo de 16 métricas
  (o mesmo que aparece como "Métricas Meta Ads — Hoje" no topo da campanha). Recebe um
  `CampaignMetrics` e calcula Lucro Estimado/Margem Lucro internamente
  (`lucroEstimado = valor_conversao * 0.40 - valor_gasto`, mock de margem de produto 40%
  — já existente, não é decisão nova deste trabalho).
- **`src/app/api/meta/adsets/list/route.ts`** → `fetchAdsetsOverview()` (em
  `src/lib/meta-api.ts`) busca os conjuntos via Graph API, mas só pede
  `spend,impressions,clicks,actions,action_values` — insuficiente para o grid completo
  (faltam `reach`, `frequency`, `cpm`, `inline_link_clicks`).
- **`src/app/meta-ads/campanhas/[id]/page.tsx`** existe mas é protótipo com dados mock,
  não é linkado de lugar nenhum (a navegação real usa `?campaign=<id>` na query string
  de `campanhas/page.tsx`). Fora de escopo, não será tocado.
- A tela viva (`src/app/meta-ads/campanhas/page.tsx`) já tem: seletor de campanha, janela de
  data compartilhada, `MetaMetricsGrid` da campanha, `FunnelBars`, `AIAnalyst`, `DeepAnalysis`
  (quebras sob demanda), `AdsetsPanel` (sempre visível), `AdCreatives`, `OptimizationPlan`.

## Decisão de UI: linha da tabela clicável (não tabs/pills)

Aprovado com o Fernando. Motivo: a tabela de conjuntos já lista o nome de cada um — pills
duplicariam essa lista e ficam apertadas com muitos conjuntos. Clicar na linha:

- Realça a linha selecionada (borda/fundo no padrão dark já usado no painel).
- Abre o grid de métricas completas logo abaixo da tabela.
- **Seleção padrão: a primeira linha (maior gasto)** — a lista já vem ordenada por gasto
  (`fetchAdsetsOverview` termina com `.sort((a, b) => b.spend - a.spend)`), então a tela abre
  direto no conjunto mais relevante, sem estado vazio nem clique extra.
- O botão Pausar/Ativar dentro da linha continua funcionando isolado (`stopPropagation` no
  clique do botão, para não disparar a seleção da linha ao mesmo tempo).

## Dados: estender `mapBreakdownRow` e `AdsetOverviewRow`

`mapBreakdownRow()` em `src/lib/meta-api.ts` é a função compartilhada por três consumidores:
quebra por conjunto, por posicionamento e por idade/gênero na Análise Profunda, **e** agora
também pela visão de conjuntos sempre visível. Em vez de duplicar lógica, ela ganha os campos
que faltam:

1. **`ANALYSIS_FIELDS`** ganha `reach`, `frequency`, `cpm`, `inline_link_clicks`.
2. **`mapBreakdownRow()`** passa a calcular, além do que já calcula:
   - `cliques_link` = `inline_link_clicks` (⚠️ **nunca** cair para `clicks`/todos os cliques —
     é exatamente o bug que acabamos de corrigir no dashboard hoje; mesmo critério aqui, para
     não reintroduzir a métrica errada num lugar novo).
   - `ctr` = `cliques_link / impressoes * 100`
   - `cpc` = `spend / cliques_link` (guardado contra divisão por zero)
   - `alcance` = `reach`
   - `frequencia` = `frequency`
   - `cpm` = campo direto da Graph API (não recalculado — é `spend / impressões * 1000`,
     sem ambiguidade de "todos os cliques" como CTR/CPC têm)
3. **`BreakdownRow`** (tipo em `src/types/index.ts`) ganha os campos novos.
4. **`AdsetOverviewRow`** (interface em `meta-api.ts`) ganha `alcance`, `frequencia`,
   `cliques_link`, `ctr`, `cpc`, `cpm`, `landing_page_views` (via `lp_views` já existente),
   `checkouts_iniciados` (via `checkouts` já existente), `valor_conversao` (via `faturamento`
   já existente) — nomeando igual ao `CampaignMetrics` para virar um adapter trivial no
   componente.
5. **Efeito colateral positivo, sem UI nova:** os breakdowns de posicionamento e idade/gênero
   da Análise Profunda passam a carregar CTR/CPC corretos também — hoje `DeepAnalysis.tsx` não
   lê esses campos (conferido, `grep` sem resultado), então é aditivo, não muda nada visível
   agora. Fica disponível se um dia quiserem mostrar.

**Sem rota nova.** A chamada única de `/api/meta/adsets/list` já traz tudo — não crio uma
segunda chamada para buscar "detalhe" ao clicar. Com o volume típico de conjuntos por
campanha nesta conta (poucos), isso é mais simples e a troca de conjunto na tela é instantânea
(dado já está no client).

## UI: `AdsetsPanel.tsx`

- Novo estado interno `selectedAdsetId` (não precisa subir para o componente pai —
  autocontido no painel).
- `useEffect` que seleciona `rows[0]?.id` sempre que `rows` é recarregado (troca de campanha,
  troca de janela de data, refresh manual) — mantém a seleção só se o conjunto selecionado
  ainda existir na lista nova, senão volta pro primeiro.
- Cada `<tr>` ganha `onClick` selecionando o conjunto e uma classe condicional de destaque
  (ex.: borda esquerda colorida ou fundo levemente diferente — a decidir no plano, seguindo o
  design system do projeto: `bg-primary`/`border-surface-elevated`).
- Abaixo da tabela (dentro do mesmo card, não em modal/accordeon): título curto
  ("Métricas do conjunto: `<nome>`") + `<MetaMetricsGrid metrics={adaptado} rangeLabel={...} />`.
- Função adapter local `adsetRowToCampaignMetrics(row): CampaignMetrics` — preenche os campos
  que o tipo exige mas o grid não exibe (`id`, `campaign_id`, `data`, `connect_rate`,
  `conversao_lp`, `conversao_checkout`, `conversao_global`, `escala_status`) com os mesmos
  cálculos já usados no nível de campanha (`connect_rate = min(lp_views/cliques_link, 1)` etc.,
  `escala_status` via `computeEscalaStatus(roas, compras)` já exportável de `meta-api.ts`) —
  para manter os números reais mesmo que não apareçam na tela hoje, em vez de zerar por
  preguiça (evita surpresa se o grid ou outro componente crescer para usá-los depois).

## Fora de escopo (e por quê)

- **Funil (`FunnelBars`) e diagnóstico de IA por conjunto** — não foi pedido; IA por conjunto
  implicaria decidir se o agente Gestor-Meta-Ads analisa no nível de conjunto também, escopo
  maior que esta tela.
- **`src/app/meta-ads/campanhas/[id]/page.tsx`** — protótipo morto com dados mock, não
  navegável hoje. Não mexer.
- **Segunda rota para detalhe sob demanda** — YAGNI enquanto o volume de conjuntos por
  campanha for baixo; se um dia a conta tiver dezenas de conjuntos numa campanha, revisitar.

## Testes / verificação

- `npx tsc --noEmit` limpo.
- Testar na tela real: selecionar campanha com mais de um conjunto ativo, conferir que a
  seleção default é o de maior gasto, clicar em outro conjunto e conferir que o grid muda e
  os números batem com o Gerenciador de Anúncios (mesmo padrão de verificação usado hoje para
  o fix de CTR/CPC do dashboard — comparar contra o Gerenciador real, não só contra o cálculo).
- Conferir que o botão Pausar/Ativar dentro da linha não dispara a seleção da linha (e
  vice-versa, que selecionar a linha não aciona o botão).
