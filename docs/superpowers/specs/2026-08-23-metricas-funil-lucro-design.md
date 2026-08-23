# Métricas de funil e lucro — cards e tabela de Conjuntos — `/meta-ads/campanhas`

**Data:** 23/08/2026
**Status:** Aprovado, validado contra planilha real, indo direto para execução (pedido
explícito do Fernando — sem plano formal separado).

## Objetivo

Exibir Connect Rate, Conversão LP, Conversão Checkout, Lucro R$ e Lucro % tanto na tabela de
Conjuntos de Anúncios quanto nos grids de métricas (cards da campanha e do conjunto
selecionado) em `/meta-ads/campanhas`, com fórmulas corretas e validadas — substituindo a
fórmula de Lucro que hoje usa um mock de margem de produto (40% fixo) nunca configurado.

## Fórmulas finais

| Métrica | Fórmula | Fallback |
|---|---|---|
| Connect Rate | `LP Views / Cliques no Link` | `-` se `cliques_link === 0` |
| Conversão LP | `Checkouts Iniciados / LP Views` | `-` se `landing_page_views === 0` |
| Conversão Checkout | `Compras / Checkouts Iniciados` | `-` se `compras === 0` OU `checkouts_iniciados === 0` |
| Conversão Global | `Compras / LP Views` | `-` se `landing_page_views === 0` |
| Lucro R$ | `Valor Conversão - Valor Gasto` | nunca — sempre calculável |
| Lucro % | `Lucro R$ / Valor Gasto * 100` | `-` se `valor_gasto <= 0` |

Todos os percentuais são armazenados como fração (`0.8` = 80%), seguindo a convenção já usada
em `CampaignMetrics`.

## Validação contra a planilha oficial

Aberto `relatorios/PRINCÍPIO 80x10x10 V5.xlsx` (2 abas, fórmulas reais) e comparado célula a
célula:

- **Simulação 1** (funil saudável): Connect Rate `102,4/128=80%` ✓, Conversão LP
  `20,48/102,4=20%` ✓, Conversão Checkout `1,4336/20,48=7%` ✓, Lucro R$
  `171,89-100=R$71,89` ✓, Lucro % `71,89/100=71,9%` ✓.
- **Simulação 2** (funil zerado, Investido R$20, zero vendas): Lucro R$ = `0-20=-R$20`,
  Lucro % = `-20/20=-100%` — **o caso de borda "-100% quando conversão é zero" não é uma regra
  especial**: é o que a fórmula linear já dá sozinha. `calcularLucro` não precisa de um `if`
  para esse caso, só do guard de `valor_gasto <= 0`.
- **Conversão Global**: célula `J2 = I2/E2` = `VENDAS/VISITAS` = **Compras/LP Views**. Isso
  decidiu a migração abaixo — o código vivo hoje usa duas fórmulas diferentes, nenhuma delas
  batendo com a planilha oficial.

## Migração da Conversão Global (3 pontos vivos + 1 morto)

Antes desta mudança, quatro definições divergentes coexistiam:

| Local | Fórmula antiga | Status |
|---|---|---|
| `src/app/api/meta/sync/route.ts` (grava no banco, alimenta toda a tela) | `Compras / Cliques` | Vivo → migrado |
| `src/components/campaigns/AdsetsPanel.tsx` (`adsetRowToCampaignMetrics`) | `Compras / Impressões` | Vivo → migrado |
| `src/components/campaigns/AdCreatives.tsx` (`adToCampaignMetrics`) | `Compras / Impressões` | Vivo → migrado |
| `src/lib/meta-api.ts` (`mapInsightToMetrics`) | `Compras / Impressões` | **Morto** (`fetchCampaignsWithMetrics` não é chamado por ninguém) — não precisa mexer, mas o comentário que diz "é a função consumida pelo dashboard" está errado; não corrigido aqui por ser cosmético e fora do escopo pedido. |
| `src/lib/calc-8010x10.ts` (`calculateMetrics`) | `Compras / LP Views` (já batia) | **Morto** (nunca chamado) — mantido como está, função separada nova é adicionada ao lado |

**Efeito colateral avisado e aceito pelo Fernando:** migrar `sync/route.ts` muda o número de
Conversão Global já exibido hoje em `FunnelBars`, `CampaignCard` e nos diagnósticos salvos —
não é só "adicionar uma métrica nova", é substituir um dado já em produção pelo valor certo.

## Centralização: `src/lib/calc-8010x10.ts`

Duas funções novas, puras, sem I/O (client-safe), para eliminar a duplicação de fórmula que já
existia em 3 lugares (e que foi exatamente como o mock de 40% e a divergência de Conversão
Global nasceram):

```ts
export function calcularTaxasFunil(input: {
  cliques_link: number;
  landing_page_views: number;
  checkouts_iniciados: number;
  compras: number;
}): { connect_rate: number; conversao_lp: number; conversao_checkout: number; conversao_global: number };

export function calcularLucro(
  valorConversao: number,
  valorGasto: number
): { lucroReais: number; margemPct: number | null }; // margemPct null = valor_gasto <= 0 → '-'
```

`calculateMetrics` (a função antiga, não usada) e `escala_status` (4 implementações
divergentes já existentes: `computeEscalaStatus`, `escalaStatusDoConjunto`,
`escalaStatusDoAnuncio`, `calcEscalaStatus`) **não são tocados** — fora do escopo pedido, e
mexer neles teria efeito em critério de escala/otimização, não em exibição de métricas.

## Onde aplicar

1. **`sync/route.ts`**: troca as 4 linhas `safeDiv(...)` por uma chamada a
   `calcularTaxasFunil`. `safeDiv` continua existindo para o `cpa`.
2. **`AdsetsPanel.tsx`**:
   - `adsetRowToCampaignMetrics` passa a chamar `calcularTaxasFunil` em vez de recalcular.
   - 5 colunas novas na tabela (Connect Rate, Conversão LP, Conversão Checkout, Lucro R$,
     Lucro %), inseridas entre `CPA` e `Saúde`. Cores: paleta hex já usada na tabela
     (`#22C55E`/`#EAB308`/`#EF4444`) — tier por benchmark (80/10/10) nas 3 taxas, sinal
     (verde/vermelho) no Lucro, mesmo padrão da coluna ROAS existente.
3. **`AdCreatives.tsx`**: `adToCampaignMetrics` passa a chamar `calcularTaxasFunil`.
4. **`MetaMetricsGrid.tsx`** (usado por campanha e por conjunto selecionado, via
   `AdsetsPanel`):
   - Corrige os cards "Lucro Estimado"/"Margem Lucro" usando `calcularLucro`.
   - 3 cards novos: Connect Rate, Conversão LP, Conversão Checkout — lendo os campos que já
     existem em `CampaignMetrics` (agora corretos e consistentes em todo lugar). Cor via
     `getPerformanceColor` já usado no arquivo, metas 80%/10%/10%.
   - Conversão Global **não** ganha card novo aqui (não foi pedida nesta tela — já aparece no
     `FunnelBars` da campanha, e a correção da fórmula já a beneficia automaticamente).

## Fora de escopo

- `escala_status` (4 implementações divergentes) — não mexido, risco de mudar critério de
  escala sem pedido explícito.
- Card de Conversão Global no `MetaMetricsGrid` — não pedido.
- Comentário errado em `meta-api.ts` sobre `fetchCampaignsWithMetrics` ser "consumida pelo
  dashboard" — código morto, cosmético, fora do pedido.

## Verificação

- `npx tsc --noEmit` limpo.
- Testar na tela real: conferir que os 5 campos batem com a conta a mão (mesma régua já usada
  no fix de CTR/CPC — comparar contra o Gerenciador real).
- Depois de rodar "Sync Data" uma vez, conferir que `meta_campaign_metrics.conversao_global`
  no Supabase mudou de valor (prova de que a migração realmente gravou o novo cálculo).
