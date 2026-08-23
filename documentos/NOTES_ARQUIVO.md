# 🗄️ Notas arquivadas — Alavanca Synapse

> Continuação do [`NOTES.md`](../NOTES.md) da raiz. O `NOTES.md` guarda só o mais recente
> (a sessão corrente + o que ainda está em aberto); módulo já fechado e validado sai de lá
> e entra aqui, na íntegra, pra não perder o raciocínio nem a evidência.
>
> Para o arquivo morto **anterior a 02/08/2026** (junho e julho), veja
> [`docs/historico/NOTES-ate-2026-08-02.md`](../docs/historico/NOTES-ate-2026-08-02.md) —
> os dois arquivos coexistem, este aqui é só a continuação a partir de 03/08/2026.

---

# 🟢 04/08/2026

## 🔎 Sonda de domínio: a Ad Library indexa o LINK DE DESTINO (04/08/2026)

O Fernando pediu ofertas low ticket **com landing page em `vercel.app`**. A ScrapeCreators
busca por texto do anúncio, então o plano era puxar volume e filtrar do lado de cá — mas
chutei `query=vercel.app` como sonda e **voltaram 30 resultados, ~26 com destino real na
Vercel**.

**A busca casa com a URL de destino, não só com o corpo do anúncio.** Isso abre uma faixa de
mineração inteira: caçar por **onde a LP está hospedada** em vez de por tema.

A medição que mostra a força da sonda, no mesmo lote:

| Caminho | Anúncios lidos | Achados em Vercel |
|---|---|---|
| 13 termos temáticos | 407 | **1** |
| a sonda `vercel.app` sozinha | 30 | **25** |

Subdomínio de plataforma no-code filtra empresa grande quase sozinho — é assinatura de
infoprodutor solo, exatamente o perfil que passa na régua de modelabilidade. Confirmado
depois com **`lovable.app`** (duas chefs solo) e domínios **`.shop`** (`projetolt.shop` da
Verônica Chef, que ele já tinha favoritado, e `comersemprebem.shop`).

### Sonda AMPLA × sonda ESPECÍFICA — o Fernando achou o segundo uso sozinho

| | `vercel.app` | `receitasdacuca.vercel.app` |
|---|---|---|
| Devolve | ofertas de gente nova | **todos os criativos ativos de UM anunciante** |
| Serve para | descobrir | **espionar concorrente e acompanhar no tempo** |

Passar o domínio completo responde *"quantos criativos esse cara roda e o que ele testa?"* sem
autópsia e sem `page_id`. Repetir a sonda semanas depois mostra o que ele **matou** e o que
**manteve** — e o que sobrevive é o que converte.

⚠️ **A sonda de domínio NÃO mede o termo.** Numa rodada filtrada por domínio, termo temático
que rendeu zero **não foi testado** — ele só não tinha ninguém na Vercel. Escrever 0% no placar
corromperia o glossário.

---

## 🍰 Receitas: a categoria é lixo, o sub-nicho é ouro (04/08/2026)

Varridos **15 ângulos do nicho, 400 anúncios únicos**. `receitas` puro confirmou o diagnóstico
antigo — Electrolux, Leiturinha, Todeschini, InfinitePay. Os achados vieram de ângulos laterais:

| Ângulo | O que trouxe |
|---|---|
| **`renda extra com doces`** | Operação de **425 dias**, 8 anúncios vivos na mesma LP, apostila a **R$ 1,00** |
| **`receitas sem glúten`** | Chef solo em `lovable.app`, escada R$ 24,90 → 197, 5 anúncios ativos |
| **`receitas fit`** | Checkout Cakto a R$ 27,50, LP já na 3ª versão |

> **A lição que generaliza: troque o verbo. "Vender doces", não "fazer doces".** Em qualquer
> nicho de hobby, o dinheiro está em quem quer **monetizar o hobby**, não em quem quer
> praticá-lo. O favorito Susana Ateliê (artesanato *para vender*) já dizia isso.

⚠️ **`R$ 1,00` de ticket não é erro de leitura — é tripwire.** Não paga a mídia sozinho; existe
para converter estranho em comprador e abrir a esteira de upsell. É sinal **positivo** de
operação madura.

### ✅ Verificar a LP antes de entregar

Um `fetch` na `link_url` responde o que a régua pergunta (preço, plataforma de checkout,
captura de e-mail) e custa nada. Em 04/08 isso salvou um achado **no sentido contrário**: a Mia
Carvalho tem CTA **"Download"**, que cheira a isca de lista — mas a LP não pede e-mail e vai
direto ao checkout Cakto a R$ 27,50. **O CTA não decide; a página decide.**

**10 ofertas entraram no acervo** (6 pela sonda Vercel, 3 de receitas, 1 indicada por ele).

### ♻️ Miniatura expirada às vezes VOLTA

O item "1 dos 18 minerados sem miniatura" estava na agenda como perdido — a URL tinha expirado
em 02/08. Mas o anúncio **seguia ativo**, e buscar de novo faz o CDN emitir URL nova. Truque: o
`query_busca` original não trouxe o anúncio de volta; **buscar pelo `page_name` trouxe**.
Recuperado e salvo no Storage. Só desista quando o anúncio sair mesmo do ar.

⚠️ **22 avatares de anunciante ainda dependem do CDN** e expiram entre 07 e 08/08. Persistir
exige **coluna nova** em `ads_minerados` (`page_profile_pic_storage_path`) — mudança de schema,
parada aguardando decisão.

---

## 🔒 O padrão de dossiê — travado no conteúdo E na tela (04/08/2026)

O Fernando mandou olhar o dossiê do **`low-ticket/alimento-sagrado/dossie.html`** e perguntou
se dava para o de receitas sair naquele nível. Dava — e a diferença **não era formatação**.

> **Meu dossiê descrevia o concorrente. O gabarito decide o que fazemos com ele.**

### As 5 exigências destiladas do gabarito

Escritas em `agentes/autopsia/SKILL.md`, numa seção `🔒 O PADRÃO TRAVADO` que abre o arquivo:

1. **Todo achado aterrissa como consequência PARA NÓS.** O sumário é tabela de 3 colunas —
   `# · Achado · Consequência para o nosso produto`. A terceira coluna é o que dá valor:
   *"eles invertem o risco"* é observação; *"é o motor da conversão, precisa de equivalente na
   nossa LP"* é entrega.
2. **Seção 3 com subseções numeradas**, e o título é a **conclusão**, não o assunto
   (`3.9 🚨 Três mecânicas de preço rodando ao mesmo tempo`). **🚨** marca o que era invisível
   na superfície; **💣** a vulnerabilidade mais grave.
3. **Modelar × Rejeitar é UMA tabela com CINCO veredictos** — ✅ Modelar · ❌ Rejeitar ·
   ❌ **Inverter** · 🔀 **Divergir** · ⏸️ **Em aberto**. As três últimas é o que faltava.
4. **Seção 6 é plano de ação**: tese central, *o que já está travado*, e *o que está em aberto*
   como checkbox **deliberadamente sem resposta**.
5. **Seção 8 fecha com glossário de decisões** (`Data · Decisão · Motivo`) — permite auditar o
   raciocínio, não só ler a conclusão.

Mais: **§2 escrito para ser repetido** no próximo concorrente, com as armadilhas em callout
`⚠️` e o custo que cada uma já cobrou; e **frases que convertem viram título `###`**.

### 🚨 O furo real: o padrão escrito não aparecia na tela

Depois de escrever tudo isso, o Fernando disse *"no dashboard ficou o antigo mesmo"*. **Não
era cache** — testei com a **anon key**, a mesma credencial do navegador, e ela lia os 26.041
chars novos. O problema era que **a apresentação tinha dois caminhos, os dois no padrão velho**:

| Onde | O que fazia |
|---|---|
| Aba "Dossiê" do painel | markdown **cru** dentro de um `<pre>` |
| Botão "Abrir no navegador" | template próprio, coluna única, sem nav/callout/pill |

Ou seja: **todo dossiê gerado pelo painel ia sair no visual antigo**, por melhor que fosse o
texto. Travar só o `SKILL.md` era travar metade.

### O que foi feito em `src/lib/autopsia/dossie.ts`

`montarHtml` virou **o único renderizador**, com o CSS do gabarito embutido (8.860 chars):

- **nav lateral fixa**, montada automaticamente dos `##`/`###` do markdown
- **grade de metadados** no topo (page_id, anúncios, criativos, coleta)
- **callout colorido pelo emoji que abre a citação** — `⚠️🚨💣` vermelho, `✅💡` verde,
  `🔀📌🎯` azul
- **pill nos 5 veredictos** da §5
- **tabela com scroll próprio** (`.tw`), para nunca empurrar a página

E a aba do painel virou `<iframe srcDoc={montarHtml(...)}>` — **a aba e o botão agora não têm
como divergir**, porque chamam a mesma função.

⚠️ **Isso amarra markdown e CSS:** citação sem emoji vira callout neutro, e veredicto escrito
diferente ("Copiar", "Não usar") **perde a pill**. Está documentado no `SKILL.md`, numa tabela
`se você escrever X → o renderizador faz Y`.

### Dois erros meus, pegos pela verificação

- **Pills vinham ZERADAS.** As células são `✅ **Modelar**`, e o emoji quebrava o casamento com
  a chave `Modelar`. Só apareceu porque renderizei o dossiê real e contei as pills.
- **O conserto quebrou o `tsc`:** usei `\p{L}` e a flag `u` exige target es6+. Trocado por
  `[^A-Za-z]` — basta, porque todo veredicto é ASCII.

**Verificado renderizando o dossiê real do banco pelo caminho do app:** 44 KB, nav com 32
itens, 10 tabelas com scroll, 16 callouts, 16 pills, CSS travado presente. `npx tsc --noEmit`
limpo. Sync dos agentes rodado.

> 📌 **Lição que generaliza:** padrão escrito em markdown não vale nada se o renderizador não
> souber dele. Ao travar um padrão, travar **as duas pontas** — e conferir na saída real, não
> no arquivo de origem.

---

## 🔬 Autópsia da Receitas da Cuca — feita pelo Claude, sem worker e sem IA (04/08/2026)

O Fernando disparou a autópsia no painel e ela **travou em `processando`, progresso 0**. Causa:
**o worker é Python e não havia processo Python nenhum de pé** — a fila estava correta, faltava
quem consumisse. Ele mandou: *"faça a autópsia do produto você mesmo então"*.

Mesma decisão da mineração: **eu faço o braçal com ferramenta local, e o julgamento é meu.**

1. Coleta por `company/ads` (`pageId`), não pela busca — traz todos os anúncios da página.
2. Download dos **7 arquivos** antes de o CDN expirar.
3. `ffmpeg` → grade 4×2 de frames, **lida visualmente**.
4. `faster-whisper` `small`, local → transcrição dos 8 s de vídeo.
5. LP e checkout lidos no **HTML cru**.
6. Dossiê escrito por mim, gravado em `autopsias` + `dossies/` (pasta no `.gitignore`).

### O achado que justifica a autópsia inteira

💣 **Os 5 depoimentos da LP são fabricados, e o aviso foi ESCONDIDO, não removido.** No
código-fonte, logo acima do carrossel:

```html
<!--<p class="testimonial-disclaimer">Os comentários abaixo são modelos ilustrativos
para a montagem da página. Quando tiver avaliações reais, basta substituir os textos
e manter o mesmo carrossel.</p> -->
```

Comentaram o disclaimer e deixaram os depoimentos falsos no ar, com nome e cidade. Isso
transforma pendência em decisão consciente — e fica documentado no fonte de uma página pública.

⚠️ **Quase virou erro meu:** na primeira leitura afirmei que o aviso estava **visível na tela**.
Estava era dentro de comentário HTML — minha extração de texto stripando tags é que o revelou.
**Só virou conclusão depois de conferir o HTML cru.** Virou armadilha registrada no dossiê.

### Duas armadilhas de coleta que custaram arquivo

- 🚨 **Anúncio DCO guarda a mídia em `snapshot.cards[]`** — `videos[]` e `images[]` vêm
  **vazios**. **6 dos 7 arquivos** estavam em `cards[]`. Extrator que olha só os dois primeiros
  grava `image_url = null` e **falha calado**. Mordeu também na mineração da mesma noite.
- 🚨 **O dedup por `creative_key` colapsou 3 anúncios em 1.** A coleta do app gravou
  `total_criativos: 1` e teria analisado **1 de 7 arquivos**. Passei por fora e gravei 7.
  **Não é a cegueira de DCO** — o `minerador-media.ts` lê `cards[]` certo. É o dedup agressivo
  demais. ⏳ **Ainda não investigado.**

### Classificação honesta

A oferta tem **1 dia de vida**, 0 curtidas e `<100` impressões. Marca todos os itens de
modelabilidade e **nenhum** de escala. Classificada como **MOLDE, não caso validado** — e essa
regra virou parte do padrão: *concorrente com dias no ar em um dígito é molde, e isso vai na
primeira linha do dossiê*.

📌 **O valor dela é ser experimento natural:** capturada no dia 1, voltar em 30/60 dias diz
**qual dos dois eixos criativos sobreviveu**. Está na §6.3 do dossiê como item agendável.

### Estado

- Autópsia `fa74d690-…` **concluída**, 7 criativos, 8 arquivos no Storage, dossiê de 26.041 chars.
- O job órfão foi **fechado**, não deixado pendente para sempre.
- Uma **autópsia duplicada** (`217f2c4a`, criada às 03:47 porque a primeira parecia travada) foi
  **apagada** a pedido dele — jobs → criativos → autópsia, sem órfão no Storage.

---

# 🟢 03/08/2026

## ⛏️ Mineração mudou de dono: quem minera agora é o Claude (03/08/2026, madrugada)

**Decisão do Fernando, depois de eu insistir em acionar a rota do app.** A frase dele:

> *"Se fosse pra usar a API não tava pedindo pra você. Vou gastar dinheiro pagando você E
> API, que lógica tem isso?"*

Ele tem razão e o custo era duplo. A `/api/mineracao/run` encadeia uma avaliação por IA que
hoje é **caminho morto**: Anthropic **sem crédito** (medido: `HTTP 400 · credit balance is
too low`) e o Zen devolvendo **`Not Found`**. Cada anúncio gastava uma chamada condenada
antes de cair no fallback — lento, e sem julgar melhor que eu.

**Como funciona agora:** eu chamo a ScrapeCreators direto por
`node --env-file=.env.local`, leio os anúncios, **avalio eu mesmo** e gravo em
`ads_minerados` com `score_escala`, `categoria_ia` e `notas_ia` preenchidos por mim.
Entrego **6 por vez**, ele favorita, e o veio seguinte nasce dos favoritos.

Registrado em três lugares para não depender da minha memória: seção no
[`CLAUDE.md`](../CLAUDE.md) (sobe em toda conversa), memória permanente
(`claude-faz-a-mineracao.md`) e a skill nova.

### 🧠 Skill `mineracao-ofertas` — o glossário que se corrige sozinho

Criada em `~/.claude/skills/mineracao-ofertas/`. Carrega sozinha quando ele pede para
minerar e traz: o método, o endpoint, as três obrigações ao gravar, o glossário com taxa
medida e o padrão do que ele aprova/corta. **A ordem de atualizá-la depois de cada rodada
está escrita dentro dela** — é o que faz o sistema evoluir em vez de repetir pergunta.

Já se corrigiu duas vezes na primeira noite:

1. **Preço corrompido.** `R$ 12,90` chegou como `Rjurídicas,,90` — o `$1` vira retrovisor
   de regex no carregamento. Regra gravada na skill: **sempre `R$ 17`, nunca `R$17`**.
2. **A conta de inseridos mentia.** Rodando 4 termos num lote de 6, eu creditava 6 a
   **cada** termo (`acesso vitalício` marcou 6 tendo entregue zero). Agora a métrica é
   **sobrevivente**, recalculada do `query_busca` de cada anúncio — o que ele apaga deixa
   de contar, e não dá para inflar.

### 🚨 O erro da minha régua: longevidade ≠ modelabilidade

Inseri 22, ele curou para 18. **Os dois de maior nota que dei foram os dois rejeitados:**

| Rejeitado | Minha nota | Por quê |
|---|---|---|
| Canva Descomplicado | 95 | 592 dias no ar, mas curso de Canva é commodity |
| Sólides Educação | 94 | 446 dias — **é uma EMPRESA de software de RH**, não infoprodutor |

Anúncio velho de empresa com time prova que **eles** sabem operar, não que **nós**
conseguimos copiar. Ele também cortou as duas ofertas **grátis** (isca de lista) e a que
apontava para `instagram.com` em vez de checkout.

**Régua corrigida, nesta ordem:** infoprodutor solo → preço explícito → destino é checkout
→ entregável cabe num PDF → nicho específico com dor aguda → **só então** dias no ar.

### 📊 Glossário — 18 sobreviventes

| Termo | Sobreviveram |
|---|---|
| **`prompts prontos`** | **5** 🥇 |
| **`acesso imediato`** | **4** 🥈 |
| **`mapas mentais`** | **3** 🥉 |
| `apostila` · `peças jurídicas` · `receitas` · `por apenas R$` · `ebook` | 1 cada |
| `para professores` · `acesso vitalício` · `garantia de 7 dias` | 0 |
| ☠️ `ChatGPT` · `planilha` · `inteligência artificial` | 0 — SaaS gringo, Google, Itaú |
| ☠️ `renda extra` · `crochê` | 0 — 99/iFood/Boticário, armarinho/SHEIN |

**As duas leis que saíram disso:**

**Termo de tecnologia é ruim; termo de produto é bom.** `inteligência artificial` e
`ChatGPT` deram zero. `prompts prontos` é o campeão — quem vende não anuncia a tecnologia,
anuncia o alívio da dor.

**Nome de categoria perde para frase de dentro do anúncio.** `receitas` e `renda extra` são
categorias que marca grande compra. `acesso imediato` só aparece em corpo de anúncio de
infoproduto com funil montado.

### O veio mais quente: IA aplicada a PROFISSÃO

5 dos favoritos. Ninguém compra "curso de IA" — compram *"pare de escrever cada peça do
zero"*. Confirmado por dois anunciantes independentes no mesmo nicho jurídico (Ribeiro
Advogados, R$ 12,90 por área · Thiago Azeredo, MBA em IA para Direito, 4 anúncios ativos).

### O favorito que quebra o padrão

Ele favoritou o **God Is Above** — pote de versículos, **produto físico, gringo, 702 dias no
ar**. Não está preso a digital: quer o **modelo** que funciona. Isso também explica o
arquivo que ele subiu, `palavras-chaves-espiornagem_final.md`: ~350 termos de **dropshipping
físico** (gel, escova, kit, sensor, "nunca tinha visto isso"). Outro mercado, guardado para
quando ele pedir.

### Infra criada

- Tabela **`mineracao_keywords`** (migration `20260803120000`) — memória das buscas, com
  `total_favoritados` adicionado depois. RLS com policy, senão o painel fica cego.
- `/api/mineracao/run` ganhou o registro da keyword (fica para quando a rota voltar a
  fazer sentido) e o campo `origem_keyword`.
- `tsconfig.json`: `sandbox` no `exclude` — a pasta de skills alheias cuspiu ~80 erros de um
  dashboard Phaser e poluiu nossa única ferramenta de verificação.

### 📌 Amanhã, retomar por aqui

1. **Termos na fila:** `para nutricionistas` · `para corretores` · `laudo` ·
   `guia completo` · `plano alimentar` · `sem sair de casa` · `em 7 dias` · `método`
2. **Puxar o veio dos favoritos** — o mais forte é IA + profissão jurídica.
3. **1 dos 18 anúncios está sem miniatura no Storage.** Achar e resolver, ou a thumb morre
   em ~5 dias (`node --env-file=.env.local scripts/checar-midia-persistida.mjs`).
4. ⚠️ **Investigar o Zen retornando `Not Found`.** Se o caminho gratuito do app estiver
   mesmo quebrado, TODAS as rotas de IA do projeto estão sem provider — Anthropic sem
   crédito e Zen fora. Isso é maior que a mineração; ver a pendência 🅲.

---

## 🧠 Treino dos agentes: SOUL preenchido, Revisor consertado, fantasmas expulsos (03/08/2026)

Origem: o Fernando jogou 6 skills externas no `sandbox/` (Human DNA, Human Team, Human
Cinematic/Images/Motion, ads-produto) e pediu para extrair o que servisse aos nossos agentes.
O levantamento achou **três defeitos nossos** antes de achar qualquer coisa nas skills.

### 🚨 Defeito 1 — a rubrica do Revisor morava na ROTA

O `agentes/revisor/SKILL.md` **não tinha rubrica nenhuma**. Os critérios de julgamento
("avalie clareza, gancho, mecanismo, prova, CTA…") estavam hardcoded na
`/api/revisor/review`. Consequência: **editar o cérebro do agente não mudava o julgamento em
nada**, e o sintoma era invisível.

Corrigido: a rubrica virou `SKILL.md` (7 critérios, faixas de nota, gatilhos de reprovação
dura, teto de 3 ciclos), e a rota ficou só com o **contrato de saída**. Regra nova no
`CLAUDE.md`: *rota define formato, markdown define julgamento.*

### 🚨 Defeito 2 — o Revisor mandava fazer o impossível

| O SKILL.md dizia | Realidade |
|---|---|
| "use seu MCP do Supabase para definir o status" | Ele não tem MCP. É uma chamada de API única |
| "notifique o Alavanca CEO" | Esse agente **nunca existiu** |
| `status = 'pendente_correcao'` / `'concluido'` | Schema real: `aguardando_revisao_ia`, `revisado_ia`, `aprovado`, `rejeitado` |
| Links `paperclip.zedocarro.cloud/ALA/...` | Sistema morto |
| "siga o guia de estilo da Alavanca AI" | Esse guia não existe |

### 🚨 Defeito 3 — 13 referências a um agente que não existe

**"@Alavanca CEO" aparecia em 6 dos 7 agentes.** O `designer-webmaster` e o
`gestor-meta-ads` começavam com *"Aguarde o gatilho do @Alavanca CEO"* — instrução de
esperar para sempre. Havia também `@CTO`. Todas limpas: quem decide é o Fernando, na tela.

### O que foi preenchido: `SOUL.md` nos 7 agentes

O `buildSystemPrompt` monta **SOUL → AGENTS → TOOLS → SKILL → TEMPLATE**. O slot
`## Personalidade e Valores` existia no código e estava **vazio nos 7 agentes** desde sempre.

Cada `SOUL.md` responde três coisas: como o agente julga quando o material é ambíguo, o que
ele recusa, e o que o faz falhar. Formato inspirado no `sondagem.agent.md` do Human Team
(Role / Identity / Communication Style), adaptado ao nosso tom.

### O que veio das skills (destilado, não colado)

| Skill | O que entrou | Onde |
|---|---|---|
| Human Team `review.md` | Nota por critério com justificativa obrigatória, reprovação dura (<40 reprova mesmo com média alta), aprovação com ressalva, bloqueante × sugestão, teto de 3 ciclos | `revisor/SKILL.md` |
| Human DNA `12-Anti-Patterns` | Catálogo de 7 padrões de risco (promessa com prazo, antes/depois, renda garantida…) para o `modelar_x_rejeitar` julgar contra | `autopsia/SKILL.md` |
| Human DNA `06-Audience-DNA` | Anti-persona ("quem ele está RECUSANDO") e job-to-be-done na seção `alvo` | `autopsia/SKILL.md` |
| Human DNA `04-Discovery-Protocol` | O **teste da especificidade**: "essa frase caberia em outro anunciante?" — mesma disciplina do `em_aberto`, por outro ângulo | `autopsia/SKILL.md` |
| Human Team `_catalog.yaml` | Padrão de indexar best-practices por `whenToUse` — **não adotado ainda**, fica de ideia |  |

**Pulados de propósito:** Human Cinematic, Images e Motion são construídas em Higgsfield CLI
e Magnific MCP; usamos WaveSpeed + Remotion. E **já estão instaladas como skills do Claude
Code** (`human-image`, `human-motion`, `human-cinematic`) — dá para usar direto, sem portar
nada. O Human Team completo (dashboard Phaser, 10 agentes, 17 steps) é uma esteira paralela à
nossa; adotar inteiro seria trocar a nossa.

**Ainda na mesa, da `ads-produto`:** (a) *"duração é contrato"* — gerar takes de 5s e cortar
para 3s descartando as pontas, porque "modelos de vídeo derrapam nas pontas"; (b) **ancoragem
hero-first** — aprovar 1 imagem e derivar as variações **dela** como referência, em vez de
gerar 3 universos independentes; (c) **preflight antes de gastar**, e a WaveSpeed é o único
ponto que queima dinheiro por clique.

### Efeito colateral achado no caminho

O `sandbox/` entrou no `npx tsc --noEmit` e cuspiu ~80 erros do dashboard Phaser alheio,
poluindo **nossa única ferramenta de verificação**. Adicionado `"sandbox"` ao `exclude` do
`tsconfig.json`.

### ✅ Sync rodado e conferido no banco (03/08, 07:45)

`7 agente(s) sincronizado(s), 0 com erro.` Conferido em `agentes_config`:

| agente | soul | agents | skill |
|---|---|---|---|
| autopsia | **2049** | 2248 | **5527** |
| copywriting | **1730** | 7674 | 13325 |
| designer-webmaster | **1986** | 3614 | 10712 |
| gestor-meta-ads | **1581** | 2082 | 5954 |
| minerador | **1537** | 1966 | 5633 |
| revisor | **1646** | 2294 | **5835** |
| tracking | **1758** | 3907 | 6240 |

### ⏳ TESTE FINAL PENDENTE — o que ainda NÃO foi provado

🚨 **Tamanho de coluna no banco prova que o texto CHEGOU, não que o modelo o está
SEGUINDO.** Tudo abaixo está escrito e sincronizado, e **nada foi exercitado com IA real.**

Não deu para testar hoje porque a fila do `/revisor` ficou em **zero** depois da faxina de
copies. O teste exige uma copy nova passando pela esteira.

#### Como rodar

1. `/mineracao` → minerar uma keyword → aprovar um anúncio (vira campanha)
2. `/producao` → botão **Gerar copy** no card
3. A copy nasce `aguardando_revisao_ia` e o `/revisor` dispara a revisão sozinho
4. Abrir `/revisor` e ler o parecer

#### O que TEM que aparecer (senão a rubrica não pegou)

| Sinal | Onde | Significa |
|---|---|---|
| Bloco `📊 Notas:` com **7 linhas** | parecer no `/revisor` | O modelo devolveu o array `criterios` |
| Cada linha com `nome — nota/100: justificativa` | idem | Está pontuando por critério, não no olho |
| `🔴` em critério abaixo de 40 | idem | A marcação de falha crítica funciona |
| `⚠️ Bloqueia a aprovação:` (não mais "Pontos a ajustar") | idem | Separação bloqueante × sugestão pegou |
| Justificativa citando **onde** (parágrafo, seção, frase) | idem | A regra de localização pegou |

#### Casos que valem forçar de propósito

- **Reprovação dura por placeholder:** se a copy sair com `[INSERIR depoimento real]`, o
  veredito TEM que ser reprovado, mesmo com média alta. Foi o defeito que passou batido nas
  duas copies de 01/08.
- **Aderência à oferta:** conferir se ele pega copy que inventa nome/preço de produto. Esse
  foi o erro real que gerou "Método Guia Leve" e "Método Elo-Leve".
- **Aprovação com ressalva:** média ≥70 com um critério entre 40 e 69 deve produzir
  `recomendacao` começando com `Aprovada com ressalvas:`.

#### Se der errado

- **Parecer sem o bloco `📊 Notas:`** → o modelo ignorou o array. Primeiro suspeito é
  `max_tokens` do revisor: está em **4000**, e agora ele precisa devolver 7 justificativas.
  Se o `content` voltar vazio ou cortado, subir em `agentes/revisor/_agente.json` e
  **re-sincronizar** (⚠️ nunca por SQL — o sync grava o arquivo por cima).
- **Parecer volta como texto cru** → o parse tolerante caiu no `catch`; ver se o modelo
  cercou o JSON com prosa.
- **Nada mudou** → confirmar `ultimo_sync_em` na `agentes_config`.

#### Os outros 6 agentes: SOUL sincronizado, comportamento não observado

Só o Revisor tem critério objetivo de "pegou ou não". Para os demais, o `SOUL.md` é
qualitativo — vale reparar, ao longo do uso, se o **Minerador** passou a citar o sinal que
sustenta a nota, se a **Autópsia** parou de escrever frase que caberia em qualquer
anunciante, e se o **Gestor-Meta-Ads** parou de recomendar sem número.

### O sandbox foi apagado (e uma skill quase foi junto)

Antes de remover, conferi o que estava instalado em `~/.claude/skills/`: **5 das 6 skills já
estavam** (`human-dna`, `human-team`, `human-cinematic`, `human-image`, `human-motion`). A
**`ads-produto` NÃO estava** — e era justamente a que tem as ideias para a bancada de vídeo.
Instalada antes do `rm`. A pasta se chamava "INSTALAR TODAS SKILLS", então a instalação era
a intenção original.

⚠️ **Windows trava pasta que é cwd de algum shell.** O `rm -rf` falhou com *"Device or
resource busy"* porque o shell do Bash ainda tinha aquele diretório como diretório atual.
Resolver = reposicionar o shell (`cd` para a raiz numa chamada separada) e só então apagar.

As linhas `sandbox/` no `.gitignore` e no `exclude` do `tsconfig.json` **ficaram** de
propósito: se um dia entrar arquivo ali de novo, ele já nasce fora do git e fora do `tsc`.

---

## 🔬 Autópsia parou de publicar no Cloudflare — vira preview local + arquivo (03/08/2026)

**Pedido do Fernando:** "não queria que a autópsia ficasse publicando páginas lá no Cloudflare
à toa". Cada dossiê publicado criava **um subdomínio**, que depois tinha que ser apagado na mão.

### Publicar → abrir local

O botão "Publicar dossiê" virou **"Abrir no navegador"**, no padrão que a `/design` já usava:
monta o HTML no browser, cria um `Blob` e abre a aba em `blob:http://localhost:3000/…`.

Deu para rodar no client porque **`src/lib/autopsia/dossie.ts` não tem import nenhum** — é só
função pura. Então o preview usa a **mesma** `montarHtml()` que fazia o deploy: o que você vê é
idêntico ao que ia para o ar. (Vale como padrão: preview que diverge do publicado é pior que
preview nenhum — a `/design` já tinha aprendido isso.)

🚨 **A rota `/api/autopsia/publicar` foi APAGADA, não só escondida.** Esconder o botão deixaria
o endpoint vivo e chamável por acidente. Sem o arquivo, não há como publicar.

⚠️ **Sobrou um dossiê no ar de antes:** `autopsia-saga-adestramento-4aff5b.pages.dev`. A coluna
`autopsias.dossie_html_url` **foi mantida com esse valor de propósito** — ninguém mais lê nem
escreve nela, mas ela é o registro de qual subdomínio existe no Cloudflare. Zerar o campo
apagaria a única pista. Limpar depois de remover no painel.

### Botão "Salvar" — dossiê em disco

Grava dois arquivos em `dossies/`, com nome datado (`<anunciante>_<id6>_<AAAA-MM-DD>`), no mesmo
padrão de `analises-ia/` (salvar de novo no mesmo dia atualiza o do dia; o de ontem sobrevive):

- **`.md`** — o dossiê em texto, para arrastar para um chat ou editar
- **`.html`** — a página renderizada, pela mesma `montarHtml()`. É o substituto do link do
  Cloudflare

Testado com a autópsia real: 11 KB de `.md` e 53 KB de `.html`.

🚨 **`dossies/` nasceu no `.gitignore`.** O `analises-ia/*` já estava ignorado com o comentário
"dados reais de cliente" — dossiê de concorrente com transcrição de anúncio é a mesma coisa, e
**este repo é PÚBLICO**. Conferido no git: os dois arquivos de dados ignorados, só o `README.md`
rastreável.

⚠️ **O `.html` não é offline de verdade.** O CSS é inline, mas as **imagens são URLs remotas** do
Supabase Storage. Mandar o arquivo para alguém só funciona enquanto o bucket estiver público e os
arquivos existirem. **Cruzamento com a exclusão em cascata:** apagar a campanha leva
`autopsia/<id>/` junto e o `.html` salvo perde as imagens (o texto continua). Decisão do
Fernando: **está bom assim, é para uso local.** Embutir em base64 levaria o arquivo de 53 KB para
~20 MB.

---

## 🧹 Faxina da fila: 4 copies viraram 1 (03/08/2026)

A fila do `/copywriting` tinha 4 itens e o `/revisor` 2 — todos da **mesma campanha**
(Modelagem — Saga Adestramento). Eram 4 versões do mesmo produto, não produtos diferentes.

**A armadilha que quase virou perda:** só a copy **aprovada** (`MÉTODO DO CORREDOR`, 29/07) devia
ficar. Mas a `/video-maker` lê `workflow_copywriting` onde `prompts_videos` não é vazio — e isso
**só existia nos rascunhos**. Apagar os 3 esvaziaria a bancada de vídeo recém-construída.

Solução: **consolidar antes de apagar.** `prompts_videos` (1320) e `roteiros_video` (491) foram
copiados do rascunho mais recente para dentro da copy aprovada, e só então os 3 saíram. Resultado:
`/copywriting` 1 item · `/revisor` 0 · `/video-maker` 1 oferta preservada.

⚠️ **Herança suja, e ela importa:** os dois rascunhos tinham sido **reprovados pelo revisor de IA
por motivo real** — inventaram produto ("Método Guia Leve" R$19,90 e "Método Elo-Leve" R$27),
quando a oferta de referência é o "Obediência Canina" da Saga a R$80, e ambos tinham
`[INSERIR depoimento real]` no corpo. Os `roteiros_video` que foram movidos **citam "Método
Elo-Leve" e "garantia de trinta dias"**. Os `prompts_videos` (cenas visuais) estão limpos. Ver a
pendência 🅲 lá em cima.

Backup das 3 linhas apagadas: `backup-copies-apagadas.json`, no scratchpad da sessão.

**Lição:** antes de limpar fila, mapear **quem mais lê aquela tabela**. Aqui, três telas liam a
mesma `workflow_copywriting` com filtros diferentes, e só uma delas era óbvia.

---

## 🗑️ Exclusão em cascata: a esteira finalmente sabe apagar (03/08/2026)

**O problema, na palavra do Fernando:** "do jeito que tá, vão ficar pra sempre no dashboard".
Uma oferta que entrava pela Mineração, virava autópsia, produção, copy, revisão, design,
tracking, página publicada e vídeo **não tinha como sair**.

### O que o banco JÁ fazia sozinho (e ninguém sabia)

Conferido nas FKs reais, não na intenção: apagar `campanhas_producao` **já** cascateia para
`workflow_copywriting`, `workflow_design`, `workflow_tracking`, `workflow_video`,
`workflow_relatorios_trafego` e `video_jobs`. Metade do trabalho estava pronta desde sempre.

### Os três furos que o CASCADE não cobria

1. **`ads_minerados` e `autopsias`** — as setas apontam PARA eles
   (`campanhas_producao.ad_minerado_id` e `.autopsia_id`, ambas `SET NULL`). Sobrevivem à
   campanha. Precisam de `DELETE` explícito.
2. 🚨 **`lp_biblioteca` não tem FK nenhuma em `design_id`.** Nada cascateia, nada bloqueia. A
   página publicada ficava órfã em `/paginas` **em silêncio** — e isso já acontecia antes
   desta feature.
3. **Storage** — SQL não apaga arquivo. Nenhum dos 137 sairia.

### O que foi construído

| Arquivo | Papel |
|---|---|
| `src/lib/producao/exclusao.ts` | `levantarInventario()` (só lê) e `executarExclusao()` |
| `src/app/api/producao/excluir/route.ts` | `GET ?id=` devolve o inventário · `POST {id}` apaga |
| `src/app/producao/page.tsx` | Lixeira no card + modal com inventário e trava de digitação |

**Ordem de execução, e o porquê — isto não é detalhe:**

1. **Levantar os ids ANTES de qualquer `DELETE`.** Depois que a campanha sai, `autopsia_id` e
   `ad_minerado_id` deixam de existir: não há como descobrir o que era para apagar.
2. **Storage ANTES do banco.** Se o Storage falhar, o banco está intacto e dá para repetir. Na
   ordem inversa, uma falha deixaria arquivos órfãos **impossíveis de localizar**, porque os
   ids que davam o caminho já teriam ido embora.
3. **`lp_biblioteca` antes da campanha** — sem FK, e os `design_ids` somem pelo CASCADE; depois
   disso o `IN` fica sem alvo.

Storage é **best-effort** por decisão: arquivo que não sai custa disco, não corrompe dado. O
relatório devolve `arquivos_removidos` e `arquivos_falharam` separados, em vez de fingir sucesso.

### ⚠️ Duas armadilhas descobertas medindo o bucket de verdade

**A pasta da LP tem TRÊS níveis, não dois.** Existem `lp/<id>/`, `lp/<id>/web/` e
`lp/<id>/pagina/` — e a `pagina/` **nem é conhecida** pelo `imagensLp.ts`, que só sabe de
`web/`. O `list()` do Supabase **não é recursivo**: varrer só a raiz teria deixado **9 de 13
arquivos** para trás, calados. Os três níveis são explícitos no código.

**A autópsia é do ANUNCIANTE, não do produto.** `autopsias` é indexada por `page_id`. Duas
ofertas da mesma página compartilham uma autópsia, e apagar uma destrói o dossiê que a outra
ainda usa. Decisão consciente do Fernando: **avisa, não bloqueia** — o modal mostra quais
campanhas vão ficar sem dossiê, e o botão apaga assim mesmo.

### O que NÃO sai (de propósito)

**Cloudflare** continua manual. Mas o modal mostra a URL publicada **e o relatório a repete
depois de apagar, com botão de copiar** — sem isso o registro some e leva junto a única pista
de qual subdomínio remover. Também ficam de fora: `tracking_config` (pixels são globais),
`tracking_eventos` (só tem `pixel_id`), Meta Ads (`meta_campaigns` não tem relação nenhuma com
`campanhas_producao` no schema) e os arquivos locais em `lps/`.

### Como foi verificado (não foi só `tsc`)

`npx tsc --noEmit` limpo, e o `GET` conferido contra a campanha real: **87 arquivos = 74 da
autópsia + 4 + 4 + 5 das três pastas da LP**, batendo com a contagem no `storage.objects`.

Depois, teste ponta a ponta com uma campanha **sintética** completa (2 copies, design,
tracking, LP, video_job, autópsia com criativo e job, 7 arquivos no Storage nos 3 níveis):
inventário conferido item a item, exclusão executada, e as 10 tabelas + o Storage checados
depois — **tudo zero**. Banco devolvido ao estado exato de antes.

⚠️ **Lição do teste:** as primeiras rodadas do script morreram no meio e **deixaram lixo no
banco real** (19 linhas `ZZ-TESTE-EXCLUSAO`). Foram limpas — inclusive usando a própria
feature nas 5 campanhas, o que serviu de verificação extra. Script de teste que insere em
banco de produção precisa de cleanup no `finally`, não no final feliz.

### 🔖 Três órfãos PRÉ-EXISTENTES que apareceram na conferência

Não são regressão desta feature — já estavam lá. Ficam registrados porque a exclusão **não**
os alcança:

1. **32 arquivos em `autopsia/a0bf2707-aac4-4125-a5f7-71d4e03bcfa7/`** — não existe linha
   correspondente em `autopsias`. Sobra de uma autópsia apagada ou falhada.
2. **6 arquivos em `narracao/sem-campanha/`** — a rota de narração grava aí quando não recebe
   `campanha_id`. Sem dono, sem como atribuir.
3. **2 `video_jobs` com `campanha_id = null`** (os renders da bancada Remotion), com seus
   arquivos em `video/` e `anuncio/`. Nenhuma exclusão por campanha os alcança.

Somados, ~40 arquivos de lixo. Limpeza manual separada, se um dia valer o esforço.

Spec: [`docs/superpowers/specs/2026-08-03-exclusao-cascata-producao-design.md`](../docs/superpowers/specs/2026-08-03-exclusao-cascata-producao-design.md)

---

## 🧹 Faxina de UI — 3 blocos removidos de `/mineracao` e `/copywriting` (03/08/2026)

Pedido do Fernando: os painéis incomodavam e comiam espaço da copy. Saíram três blocos.

| Onde | O que saiu | Por que podia sair |
|---|---|---|
| `/mineracao` | Card flutuante "Mineração em Tempo Real" (bottom-right) | Números derivados no client (`criativos` era `produtos × 3`, chute), tapava os cards da grade |
| `/copywriting` | Coluna lateral "Atributos do Produto" (280px) | "Ângulos de Venda" e "Insight da IA" eram **texto hardcoded**, não vinham do banco; a imagem era um stock do Unsplash |
| `/copywriting` | Painel inferior "Sugestão da IA" (240px fixos) | Ocupava altura fixa do editor; o botão "Versões" era **casca** — sem `onClick` |

Imports órfãos removidos junto: `Database` na mineração, `Check`, `Sparkles` e `Clock` no
copywriting. Também caiu um `<div>` wrapper que ficou com filho único. `npx tsc --noEmit`
limpo, sem warning novo no `npm run lint`.

**Segunda rodada, mesma tela — o cabeçalho da `/mineracao`:**

| O que saiu | Nota |
|---|---|
| Barra de busca | **Funcionava** (filtrava a grade por título) — saiu por pedido, e junto foram o `.filter()`, o estado `search` e o import `Search` |
| A barra inteira do topo | Só existia para segurar a busca; com ela foi a borda divisória. ~90px recuperados |

O botão de refresh **foi verificado antes**: `onClick={fetchProdutos}`, função real que consulta
o Supabase — não era casca. Por isso **desceu** em vez de sair, para a toolbar de curadoria, como
botão rotulado `Atualizar` (ícone solto no meio de dois botões com texto ficava órfão). A toolbar
passou a ter as ações à esquerda e o destrutivo isolado à direita com `ml-auto` — clique errado
acontece justamente quando "Excluir" encosta no vizinho.

⚠️ Contraste com a faxina de 29/07 na `/design`: **lá 3 de 4 elementos eram casca; aqui os dois
funcionavam.** A regra continua a mesma — conferir o handler antes, e deixar a decisão de
remover para o Fernando quando a coisa funciona.

### 🔖 PARA LEMBRAR: como trazer de volta gancho / mecanismo / CTA

**Os dados NÃO foram perdidos.** As colunas `copy_gancho`, `copy_mecanismo` e `copy_cta`
continuam na tabela `workflow_producao`, continuam sendo geradas pelo agente de copywriting e
continuam sendo gravadas normalmente. **O que sumiu foi só a vitrine** — hoje elas não
aparecem em nenhuma tela do app, só direto no Supabase.

Se um dia quiser de volta, o markup exato está no histórico do git — pegue pelo commit que
registrar esta faxina (o painel ficava em `src/app/copywriting/page.tsx`, logo abaixo do
editor, com a classe `h-[240px] shrink-0 border-t`):

```bash
git log --oneline -S "copy_gancho" -- src/app/copywriting/page.tsx
git show <hash>^:src/app/copywriting/page.tsx
```

⚠️ **Se voltar, não volte igual.** Os 240px de altura fixa eram o problema real — o editor de
copy perdia essa altura mesmo quando os três campos estavam vazios. Duas saídas melhores:
tornar o painel **colapsável** (fechado por padrão), ou virar uma **quinta aba** ao lado de
"Prompts de Vídeo", reaproveitando o `activeTab` que já existe.

Também vale notar: os "Atributos do Produto" liam `activeItem.atributos_json` de verdade
(`nicho`, `preco`, `magnet`). Esse era o único ponto do app que exibia esse JSON — mesma
história, o dado está lá, a vitrine que não está.

---

## 📚 Arquivo mais antigo

Junho e julho — módulos fechados, causas-raiz de bugs antigos e custos medidos — em
[`docs/historico/NOTES-ate-2026-08-02.md`](../docs/historico/NOTES-ate-2026-08-02.md).
