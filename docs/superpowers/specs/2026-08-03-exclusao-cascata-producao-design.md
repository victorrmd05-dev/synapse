# Exclusão em cascata de uma campanha, a partir da Produção

**Data:** 2026-08-03 · **Status:** aprovado, em implementação

## Problema

A esteira só sabe criar. Uma oferta que entra pela Mineração, vira autópsia, produção, copy,
revisão, design, tracking, página publicada e vídeo **não tem como sair**. Os registros ficam
no dashboard para sempre, e o Storage acumula arquivos que ninguém consegue mais localizar.

O que o banco já faz sozinho, medido nas FKs reais (não na intenção):

- Apagar `campanhas_producao` **já** cascateia para `workflow_copywriting`, `workflow_design`,
  `workflow_tracking`, `workflow_video`, `workflow_relatorios_trafego` e `video_jobs`.

O que **não** sai, e é a razão desta spec:

1. `ads_minerados` — a FK é `campanhas_producao.ad_minerado_id → ads_minerados` com `SET NULL`.
   A seta aponta ao contrário: o anúncio sobrevive à campanha.
2. `autopsias` + `autopsia_criativos` + `autopsia_jobs` — mesma direção, mesmo resultado.
3. `lp_biblioteca` — **não tem FK nenhuma** em `design_id`. Nada cascateia, nada bloqueia. A
   página publicada fica órfã em `/paginas` em silêncio. **Isso já acontece hoje.**
4. Storage — SQL não apaga arquivo. 137 arquivos no bucket `criativos` na data desta spec.

## Decisões tomadas

| Decisão | Escolha | Nota |
|---|---|---|
| Escopo | **Leva tudo, sem exceção** | Inclui anúncio minerado e autópsia, mesmo que a autópsia sirva a outra campanha. Decisão consciente do Fernando, com o aviso registrado abaixo |
| Confirmação | **Modal com inventário + digitar o nome do projeto** | Impede o clique errado num card vizinho da grade |
| Onde roda | **Route Handler com `service_role`** | Nenhuma policy de RLS pode fazer a exclusão sair pela metade em silêncio |
| Cloudflare | **Fora do escopo, manual** | Mas a URL publicada é mostrada antes e **repetida depois** de apagar |

⚠️ **Risco aceito e registrado:** a `autopsias` é indexada por `page_id` — o **anunciante**,
não o produto. Duas ofertas do mesmo anunciante compartilham uma autópsia. Apagar uma delas
destrói o dossiê que a outra ainda usa. O inventário **mostra** quantas outras campanhas
apontam para aquela autópsia, mas não bloqueia.

## Arquitetura

Um módulo de lógica e uma rota fina.

### `src/lib/producao/exclusao.ts`

Duas funções, uma responsabilidade cada:

- **`levantarInventario(campanhaId)`** — só lê. Resolve os ids alcançáveis e conta o que
  existe. Nada é apagado. Alimenta o modal e é re-executado no servidor durante o `POST`.
- **`executarExclusao(campanhaId)`** — apaga e devolve um relatório do que saiu e do que falhou.

### `src/app/api/producao/excluir/route.ts`

- `GET ?id=<uuid>` → `levantarInventario`
- `POST { id }` → levanta **de novo no servidor** (não confia no que o browser mandou) e executa

## Ordem de execução, e o porquê de cada passo

1. **Levantar os ids primeiro.** Depois do `DELETE` os ponteiros somem — não há como
   descobrir qual era a `autopsia_id` depois que a campanha deixou de existir.
2. **Storage antes do banco.** Se o Storage falhar, o banco está intacto e dá para repetir. Na
   ordem inversa, uma falha deixaria arquivos órfãos que ninguém consegue localizar, porque os
   ids que davam o caminho já foram embora.
3. **Banco por último**, e dentro dele filho → pai.

Storage é **best-effort**: arquivo que não apaga custa disco, não corrompe dado. O relatório
volta com `arquivos_removidos` e `arquivos_falharam`, e a tela mostra os dois números em vez
de fingir sucesso.

## O grafo, dada uma campanha `C`

```
C (campanhas_producao)
├─ A = C.ad_minerado_id  ────────►  ads_minerados
├─ P = C.autopsia_id     ────────►  autopsias
│                                    ├─ autopsia_criativos   (CASCADE)
│                                    └─ autopsia_jobs        (CASCADE)
├─ D[] = workflow_design WHERE campanha_id = C   (CASCADE)
│   └─ L[] = lp_biblioteca WHERE design_id IN D[]   ⚠ SEM FK — DELETE explícito
├─ J[] = video_jobs WHERE campanha_id = C        (CASCADE)
└─ workflow_copywriting · workflow_tracking · workflow_video
   · workflow_relatorios_trafego                 (CASCADE)
```

### Banco — só três passos são necessários

| # | Comando | Por quê |
|---|---|---|
| 1 | `DELETE FROM lp_biblioteca WHERE design_id IN D[]` | Sem FK. Tem que ir **antes**, senão `D[]` some junto com a campanha e o `IN` fica sem alvo |
| 2 | `DELETE FROM campanhas_producao WHERE id = C` | Derruba a subárvore inteira da esteira |
| 3 | `DELETE FROM ads_minerados WHERE id = A` · `DELETE FROM autopsias WHERE id = P` | As setas apontam para eles, não deles |

### Storage — cinco prefixos

| Prefixo | Quem escreve | Chave |
|---|---|---|
| `lp/<C>/` | `src/app/api/design/imagens/route.ts` | campanha — **recursivo** |
| `narracao/<C>/` | `src/app/api/video/narracao/route.ts` | campanha |
| `minerados/<A>.jpg` | `src/app/api/mineracao/run/route.ts` | anúncio |
| `autopsia/<P>/` | `scripts/worker-autopsia.py` | autópsia |
| `video/<job>.mp4` | `scripts/worker-video.mjs` | video_job (tipo `gerar`) |
| `anuncio/<job>.mp4` | `remotion/worker.mjs` | video_job (tipo `compor`) |

⚠️ **A pasta da LP tem três níveis, não dois.** Existem `lp/<C>/`, `lp/<C>/web/` e
`lp/<C>/pagina/` — e `pagina/` **não** é conhecida pelo `imagensLp.ts`, que só sabe de `web/`.
O `list()` do Supabase **não é recursivo**: varrer só a raiz deixaria 9 de 13 arquivos para
trás. A remoção varre os três níveis explicitamente.

## O que a exclusão NÃO toca

- **Cloudflare** — manual, por decisão. O modal mostra a URL publicada e o resultado a
  **repete depois de apagar**, com botão de copiar. Sem isso o registro some e leva junto a
  única pista de qual subdomínio remover.
- **`tracking_config`** — pixels são globais e compartilhados. A FK é `SET NULL`: a instalação
  some, a config fica.
- **`tracking_eventos`** — o log CAPI não tem ligação com campanha, só `pixel_id`.
- **Meta Ads** (`meta_campaigns` e filhas) — sem relação nenhuma com `campanhas_producao` no
  schema. Campanha subida no Meta continua lá e some só pelo painel do Meta.
- **`lps/` local** — arquivos em disco, fora do banco.
- **`narracao/sem-campanha/`** — a rota de narração grava aí quando não recebe `campanha_id`,
  e são os 6 arquivos que estão no bucket hoje. Não têm dono; não há como atribuí-los a uma
  campanha. **Sujeira anterior, não regressão.** Limpeza manual separada, se um dia valer.

## Tratamento de erro

| Situação | Comportamento |
|---|---|
| `id` ausente ou não-uuid | `400`, sem tocar em nada |
| Campanha não existe | `404` |
| `campanha_id` sem `nome_projeto` batendo com o digitado | Botão não libera (trava de UI) |
| Falha ao listar/remover arquivo | Best-effort: conta em `arquivos_falharam`, segue |
| Falha num `DELETE` do banco | Aborta no ponto, devolve `500` com a etapa que falhou |
| Job de vídeo em `processando` | **Não bloqueia.** O job some pelo CASCADE e o worker erra no próximo ciclo. Registrado como limitação conhecida |

## UI

Botão de lixeira no card da Produção, discreto (`text-secondary`, vira `text-status-red` no
hover), no rodapé do card ao lado do link "Dossiê".

Modal seguindo o design system (`bg-surface`, `border-surface-elevated`, sem fundo claro):

1. Título com o nome do projeto e o aviso de irreversível
2. Lista do inventário com as contagens reais
3. Aviso do Cloudflare, com a URL publicada
4. Campo de texto: digitar o nome do projeto libera o botão
5. Depois de apagar: relatório (`N registros`, `M arquivos`, falhas se houver) e a URL
   preservada com botão de copiar

## Verificação

Não existe suíte de testes no repo. O aceite é:

1. `npx tsc --noEmit` limpo
2. `GET /api/producao/excluir?id=<real>` devolve inventário com números que batem com uma
   conferência manual no Supabase
3. Exclusão real de uma campanha de teste; depois, conferir no banco que as 11 tabelas não têm
   sobra, e no Storage que os prefixos sumiram
4. A tela volta sem o card, via Realtime, sem refresh manual
