// src/lib/openai.ts
//
// Client único da OpenAI (API oficial) + helper de retry, compartilhado pelas
// rotas de IA que rodam na OpenAI (copywriting, revisor, ...).
//
// Variáveis de ambiente:
//   OPENAI_API_KEY=sk-...        (obrigatória)
//   OPENAI_MODEL=gpt-4o-mini     (opcional; default abaixo)

import OpenAI from 'openai';

// Placeholder quando a chave não está configurada: o SDK da OpenAI lança
// "Missing credentials" NO CONSTRUTOR se `apiKey` vier vazio/undefined — o que
// derrubava (por import transitivo via generateWithProvider.ts) TODA rota que
// usa o cérebro de agente, mesmo quando o agente nem chama a OpenAI (ex.:
// modelo 'claude*' ou modelo do Zen). Com o placeholder, o construtor não
// quebra o carregamento do módulo; se algo tentar chamar a OpenAI de verdade
// sem chave, o erro vira um 401 normal, tratado pelo try/catch de chatComRetry.
export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'sk-not-configured',
});

export const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

// A API da OpenAI pode devolver erros transitórios (429 rate limit, 5xx).
// Re-tentamos algumas vezes com backoff antes de desistir. 4xx (auth, request
// inválido) não adianta re-tentar.
// O `client` é parametrizável porque o OpenCode Zen (src/lib/opencode.ts) fala o
// mesmo protocolo — assim os dois providers compartilham o mesmo backoff em vez
// de duplicar a lógica. Default = OpenAI oficial (PAGA).
export async function chatComRetry(
  params: OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
  tentativas = 4,
  client: OpenAI = openai
): Promise<OpenAI.Chat.Completions.ChatCompletion> {
  let ultimoErro: unknown;
  for (let i = 1; i <= tentativas; i++) {
    try {
      return await client.chat.completions.create(params);
    } catch (err) {
      ultimoErro = err;
      const status = (err as { status?: number })?.status;
      const transitorio = !status || status >= 500 || status === 429;
      console.warn(
        `[llm:${params.model}] tentativa ${i}/${tentativas} falhou (status ${status ?? '?'})` +
          (transitorio && i < tentativas ? ' — re-tentando…' : '')
      );
      if (!transitorio || i === tentativas) break;
      await new Promise((r) => setTimeout(r, 800 * i)); // backoff linear
    }
  }
  throw ultimoErro;
}
