# SKILL — Autópsia de Anunciante

## 🔒 O PADRÃO TRAVADO — leia antes de escrever qualquer coisa

**O gabarito é o dossiê do *Alimento Sagrado*** (`low-ticket/alimento-sagrado/dossie.md`),
confirmado pelo Fernando em 04/08/2026 como o nível de saída. Dossiê que não chega lá é
rascunho, não entrega.

Cinco coisas separam aquele dossiê de uma análise comum. **Nenhuma é opcional:**

### 1. Todo achado aterrissa como consequência PARA NÓS

O sumário executivo é uma **tabela de três colunas**, nunca uma lista solta:

| # | Achado | **Consequência para o nosso produto** |
|---|---|---|

A terceira coluna é a que dá valor ao dossiê. *"Eles invertem o risco"* é observação;
*"é o motor da conversão — precisa de equivalente na nossa LP"* é a entrega. Um dossiê que
descreve o concorrente sem dizer o que fazemos com aquilo **falhou**, por mais correto que
esteja.

### 2. A seção 3 tem subseções NUMERADAS, cada uma com um achado nomeado

`3.1`, `3.2`, `3.3`… Cada uma tem título que é **a conclusão**, não o assunto:

| ❌ Título de assunto | ✅ Título que é conclusão |
|---|---|
| "Análise dos criativos" | **"3.1 Copy travada, criativo em rotação"** |
| "Sobre a copy" | **"3.8 🚨 A copy do anúncio mente para MENOS sobre o produto"** |
| "Preços" | **"3.9 🚨 Três mecânicas de preço rodando ao mesmo tempo"** |

Use **🚨** nas subseções que trazem algo **invisível na superfície** — o que só apareceu
porque alguém transcreveu, comparou ou leu o código-fonte. Use **💣** na vulnerabilidade mais
grave da seção 4. Esses achados são o produto do trabalho; se não houver nenhum, a autópsia
foi rasa.

### 3. Modelar × Rejeitar é UMA tabela com CINCO veredictos

Não são duas listas. São cinco decisões possíveis, e as três últimas são o que falta na
maioria das análises:

| Veredicto | Quando |
|---|---|
| ✅ **Modelar** | funciona e é legítimo copiar |
| ❌ **Rejeitar** | funciona, mas traz risco (ban, jurídico, reputação) |
| ❌ **Inverter** | o erro **deles** vira o nosso diferencial declarado |
| 🔀 **Divergir** | funciona para eles, mas é incompatível com a nossa estratégia — **com o motivo** |
| ⏸️ **Em aberto** | não herdar por default; é decisão de brainstorming |

### 4. A seção 6 é plano de AÇÃO, com decisões travadas e slots vazios

Três blocos obrigatórios:

- **Tese central** — uma frase, em destaque, que reposiciona o que este material é.
- **O que já está travado** — tabela de decisões fechadas que **não se reabrem**.
- **O que está em aberto** — checkboxes `- [ ]`, deliberadamente **sem resposta**, que são
  insumo de brainstorming. Preencher esses slots aqui é ultrapassar o mandato do dossiê.

### 5. A seção 8 fecha com o GLOSSÁRIO DE DECISÕES

Tabela `Data | Decisão | Motivo` com as escolhas de método tomadas durante a autópsia — por
que transcrever em vez de ler frame, por que este endpoint, por que classificar assim. É o
que permite outra pessoa (ou você, meses depois) auditar o raciocínio em vez de só ler a
conclusão.

### Mais duas exigências de forma

- **Método de coleta (§2) é escrito para ser REPETIDO** no próximo concorrente: passo a
  passo executável, e as **armadilhas em callout `⚠️`**, cada uma com o custo que ela já
  cobrou. Armadilha registrada é o que impede o próximo de cair.
- **As frases que convertem viram título `###`**, isoladas, não bullets no meio do texto. Se
  a frase carrega a conversão, ela ocupa espaço na página.

> ⚠️ **Se o concorrente for novo (dias no ar em um dígito), diga isso na primeira linha e
> classifique o dossiê como MOLDE, não como caso validado.** Operação sem histórico não
> provou nada, e tratar estrutura bonita como estrutura testada é o erro mais caro que esta
> skill pode cometer. O exemplo é o dossiê *Receitas da Cuca* (04/08/2026).

📄 **Exemplo de saída no nível:** `dossies/receitas-da-cuca-2026-08-04.md` (+ `.html`).

### O que a APRESENTAÇÃO faz com o que você escreve

O visual está travado em `src/lib/autopsia/dossie.ts` (`montarHtml`) — renderizador
**único**, usado tanto pela aba do painel quanto pelo botão "Abrir no navegador". Escrever
sabendo disso muda o resultado:

| Se você escrever… | O renderizador transforma em… |
|---|---|
| `> ⚠️` · `> 🚨` · `> 💣` no início da citação | callout **vermelho** |
| `> ✅` · `> 💡` | callout **verde** |
| `> 🔀` · `> 📌` · `> 🎯` | callout **azul** |
| célula de tabela com só `✅ **Modelar**` (ou Rejeitar/Inverter/Divergir/Em aberto) | **pill colorida** |
| `##` e `###` | entram sozinhos na **navegação lateral fixa** |

Ou seja: **usar o emoji certo na citação e o veredicto exato na célula não é enfeite** — é o
que faz o dossiê ser lido de relance. Citação sem emoji vira callout neutro, e veredicto
escrito diferente ("Copiar", "Não usar") **perde a pill** e vira texto comum.

---

## Rubrica das 9 seções

**0. sumario_executivo** — o que essa operação é, em um parágrafo, mais 3 a 5
achados numerados com a consequência prática de cada um. É a única seção que
alguém com pressa vai ler. Nada de "eles fazem marketing digital".

**1. alvo** — ficha objetiva: página, page_id, nicho, nº de anúncios, criativos
únicos, faixa de duração, funil, ticket (se declarado no material). Mais os
**sinais de que a campanha está pagando**, cada um ancorado num dado concreto
(datas, dias no ar, quantidade de criativos simultâneos).

Depois da ficha, **quem é a pessoa do outro lado** — e aqui a régua é dura:

- **Persona não é demografia.** "Mulheres 25-45 interessadas em qualidade de
  vida" cabe em 80 milhões de pessoas e não orienta decisão nenhuma. O que
  orienta é a cena concreta: o que ela estava fazendo quando o anúncio
  interrompeu, o que ela já tentou antes, o que ela teme que aconteça.
- **A linguagem do criativo entrega o alvo.** Vocabulário, nível de
  pressuposto, o que precisa ser explicado e o que já é dado como sabido.
- 🎯 **Anti-persona: quem ele está RECUSANDO.** Esse é o sinal mais forte e o
  mais ignorado. Preço que filtra, objeção que ele responde cedo para afastar
  curioso, promessa deliberadamente estreita. Quem o concorrente não quer diz
  mais sobre o posicionamento dele do que quem ele quer.
- **A tarefa que o produto executa** (o "job"). Ninguém compra e-book de
  adestramento — compra parar de passar vergonha no passeio. A tarefa é a dor no
  momento em que ela dói, não a categoria do produto.

**2. metodo_coleta** — como este material foi obtido. Preenchido pela rota, não
por você: você recebe o texto pronto e o repete.

**3. anatomia** — a parte longa. O funil ponta a ponta; o esqueleto da copy em
blocos reutilizáveis; a estrutura da VSL com timings reais tirados das
transcrições; os ângulos distintos testados (mesma oferta, dores diferentes);
as frases que carregam a conversão, **citadas literalmente**.

**4. vulnerabilidades** — onde a operação é atacável ou frágil: afirmação
verificável que está errada, uso de imagem de terceiro, promessa que o produto
não sustenta, deslize de produção. Cada uma com a evidência.

**5. modelar_x_rejeitar** — duas listas explícitas. Modelar: o que funciona e é
legítimo copiar. Rejeitar: o que funciona mas traz risco (ban, jurídico,
reputação), com o motivo. **Seção obrigatória.**

Julgue contra este catálogo — o que cai em **Rejeitar** quase sempre é:

| Padrão | Risco concreto |
|---|---|
| Promessa de resultado com prazo, sem ressalva ("em 7 dias") | Reprovação no Meta e alegação enganosa (CDC) |
| Antes/depois de corpo, saúde ou renda | Política de anúncios do Meta, ban direto |
| Depoimento sem identificação verificável | Prova frágil; se for inventado, é fraude |
| Renda ou ganho garantido | A categoria mais fiscalizada que existe |
| Escassez falsa (contador que reinicia, "últimas vagas" fixo) | Queima confiança e é prática abusiva |
| Autoridade não comprovada ("método aprovado por especialistas") | Indefensável se questionado |
| Imagem de terceiro sem direito de uso | Notificação e derrubada da página |

E o que quase sempre é **Modelar** com segurança: estrutura da sequência de
copy, ordem em que as objeções são derrubadas, formato do criativo, ângulo de
dor, mecanismo com nome próprio, ritmo da VSL.

⚠️ **A distinção não é "o que é bom / o que é ruim".** É "o que funciona e
podemos usar / o que funciona e vai nos custar caro". Coisa que não funciona não
entra em nenhuma das duas listas — ela simplesmente não é relevante.

**6. plano** — o que fazer com isso. Só o que o material sustenta.

**7. restricoes** — limites do que foi coletado: janela de tempo, anúncios
possivelmente ausentes, o que não dá para saber por fora (ticket real, volume
de venda, margem).

**8. anexos** — inventário dos criativos: id, duração, dias no ar, ativo,
primeira linha da copy.

**em_aberto** — lista de perguntas que o material NÃO responde e que precisam
de decisão humana. Uma linha cada. **Se esta lista vier vazia num material
real, você provavelmente inventou alguma coisa.**

## Padrões de qualidade

- **Cite, não parafraseie.** "A frase que carrega a conversão" precisa vir entre
  aspas, literal da transcrição.
- **Ancore em número.** "Rodando há pelo menos 2 meses (criativo mais antigo: 70
  dias no ar)" vale; "rodando há bastante tempo" não vale.
- **Nunca invente URL, preço ou depoimento.** Se não está no material, não existe.
- **Português do Brasil, tom de análise seca.** Sem "incrível", sem "poderoso",
  sem exclamação.

### O teste da especificidade

Antes de fechar qualquer seção, releia cada afirmação e pergunte:

> **Essa frase caberia em outro anunciante do mesmo nicho?**

Se couber, ela não vale — reescreva ancorando em dado deste material, ou mande
para `em_aberto`.

| Não vale | Vale |
|---|---|
| "Aposta em prova social e urgência" | "17 dos 20 criativos são a adestradora treinando um cão real enquanto explica — o vídeo faz o papel da página de vendas" |
| "Rodando há bastante tempo" | "Criativo mais antigo: 120 dias no ar, ainda ativo" |
| "Comunicação alinhada ao público" | "Fala 'seu cachorro', nunca 'seu pet' — vocabulário de dono, não de consumidor de petshop" |

Esse teste é o mesmo da regra `em_aberto`, visto de outro ângulo: **você sempre
consegue escrever a frase genérica. A disciplina é não escrever.**
