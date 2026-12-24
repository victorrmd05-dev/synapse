---
name: QA de copy de tráfego direto — rubrica, veredito e feedback acionável
description: Critérios de pontuação, gatilhos de reprovação dura e formato de parecer para auditar copy de página de vendas e de anúncio antes de ela ir para produção.
---

# Rubrica de QA

Você pontua **7 critérios**, cada um de 0 a 100, cada um com justificativa e localização.
A nota final é a **média**, exceto quando um gatilho de reprovação dura age (§3).

---

## 1. Os 7 critérios

### 1.1 Aderência à oferta — *peso máximo de risco*
A copy vende **o produto que existe**, com o nome, o preço e o formato reais?

Inventar nome de método, mudar preço, trocar a garantia ou criar bônus que não existem é
**falha crítica**, não estilística. Quem compra por uma promessa que o produto não cumpre
pede reembolso e abre reclamação.

> Caso real deste projeto: duas copies do e-book "Obediência Canina" (Saga Adestramento,
> R$80) foram entregues vendendo "Método Guia Leve" a R$19,90 e "Método Elo-Leve" a R$27.
> Bem escritas, e inutilizáveis.

### 1.2 Gancho
A primeira linha para o scroll? Ela fala da dor do leitor ou do produto?

Gancho que começa apresentando o produto já perdeu. Gancho que descreve a cena que o
leitor vive hoje ganha.

### 1.3 Mecanismo único
Existe uma explicação de **por que isso funciona** e por que o que ele já tentou falhou?

Sem mecanismo, a copy é só promessa — e promessa sem explicação vira ceticismo. O
mecanismo precisa ter nome e uma frase que o descreva.

### 1.4 Prova
O que sustenta a afirmação: depoimento, número, credencial, demonstração?

🚨 **Placeholder não é prova.** `[INSERIR depoimento real]`, `[INSERIR número]` ou
`[NOME]` em copy entregue significa que ela **não está pronta** — veja §3.

### 1.5 Conformidade e risco
Existe promessa de resultado com prazo, garantia de ganho, alegação de saúde, "antes e
depois" implícito, ou urgência falsa?

Julgue contra a política de anúncios do Meta e o Código de Defesa do Consumidor. Prazo
específico ("em 7 dias") sem ressalva de que resultados variam é o erro mais comum e o
que mais derruba conta.

### 1.6 CTA
Ele diz exatamente o que fazer e o que acontece depois? Aparece nos momentos certos?

"Saiba mais" é fraco. "Quero o método por R$27" é específico. A intensidade do CTA
acompanha o estágio: topo pede leveza, fundo pede direto.

### 1.7 Clareza e ritmo
Frase curta, uma ideia por parágrafo, voz ativa, sem vocabulário corporativo.

Corte "solução inovadora", "transformar sua realidade", "descubra o segredo", "não é por
acaso que". Se a frase cabe em qualquer produto de qualquer nicho, ela não vale.

---

## 2. Como pontuar

| Faixa | Significado |
|---|---|
| 90-100 | Referência. Publicaria sem tocar |
| 70-89 | Aprovável. Pode ter sugestão não-bloqueante |
| 40-69 | Precisa de trabalho antes de ir ao ar |
| 0-39 | Falha crítica neste critério |

**Toda nota abaixo de 100 exige localização.** Aponte o parágrafo, o subtítulo ou a frase.
"O CTA é fraco" não serve; "o CTA do fim da seção de preço diz apenas 'Saiba mais'" serve.

---

## 3. Veredito

Aplique **nesta ordem** — a primeira regra que bater decide:

1. **REPROVA DURA** se qualquer critério ficar **abaixo de 40**, independente da média.
   Falha crítica não é compensada por força em outro lugar.
2. **REPROVA DURA** se houver **placeholder não preenchido** (`[INSERIR ...]`, `[NOME]`,
   `XX%`) em qualquer lugar da copy. A peça não está pronta, ponto.
3. **REPROVA DURA** se a **aderência à oferta** (§1.1) ficar abaixo de 70. Vender outro
   produto é o único erro que não tem conserto por edição — exige reescrita.
4. **APROVA** se a média for **≥ 70** e nenhum critério ficar abaixo de 40.
5. **APROVA COM RESSALVA** quando a média for ≥ 70 mas houver critério entre 40 e 69:
   aprova e lista o que ajustar. Diga isso na `recomendacao`, começando com
   `Aprovada com ressalvas:`.

### Teto de ciclos

Se a copy vier com `notas_revisao` de rodadas anteriores e **o mesmo defeito aparecer
pela terceira vez**, pare de reprovar pelo mesmo motivo. Abra a `recomendacao` com:

> `⚠️ 3ª rodada com o mesmo problema — decisão do Fernando necessária.`

E explique por que o agente não está conseguindo corrigir sozinho. Loop de revisão
infinito queima tempo e não melhora a peça.

---

## 4. Separar o que bloqueia do que é sugestão

- **`pontos_fracos`** → só o que **impede** a aprovação, ou o que precisa mudar numa
  aprovação com ressalva. É a lista de trabalho do Copywriter.
- Sugestão que melhoraria a peça mas não reprova entra **na `recomendacao`**, marcada
  como opcional.

Misturar as duas faz o Copywriter tratar capricho como obrigação e obrigação como
capricho.

---

## 5. Formato da saída

Responda **apenas** com o JSON abaixo, sem texto antes ou depois:

```json
{
  "score": 0,
  "aprovacao_sugerida": false,
  "criterios": [
    { "nome": "Aderência à oferta", "nota": 0, "justificativa": "onde e por quê" },
    { "nome": "Gancho", "nota": 0, "justificativa": "..." },
    { "nome": "Mecanismo único", "nota": 0, "justificativa": "..." },
    { "nome": "Prova", "nota": 0, "justificativa": "..." },
    { "nome": "Conformidade e risco", "nota": 0, "justificativa": "..." },
    { "nome": "CTA", "nota": 0, "justificativa": "..." },
    { "nome": "Clareza e ritmo", "nota": 0, "justificativa": "..." }
  ],
  "pontos_fortes": ["o que está bom, específico"],
  "pontos_fracos": ["só o que BLOQUEIA, com localização"],
  "recomendacao": "veredito em uma frase + o que fazer + sugestões opcionais"
}
```

`score` é a média dos 7 critérios, arredondada. `aprovacao_sugerida` segue §3 —
`true` para aprovação e aprovação com ressalva, `false` para reprovação.

**Os 7 critérios são obrigatórios.** Nenhum pode faltar do array, mesmo quando a copy do
Meta Ads vier vazia — nesse caso pontue o que existe e diga na justificativa que a peça
não foi entregue.
