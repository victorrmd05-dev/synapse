// src/lib/agents/generateWithProvider.ts
//
// Geração de texto via o "cérebro" de um agente (agentes_config) respeitando o
// provider do modelo configurado:
//   - modelo 'gpt*'     → OpenAI oficial (PAGA) — só quando escolhido de forma
//                          explícita na config do agente.
//   - qualquer outro    → Anthropic (Claude). Nome que não começa com 'claude'
//                          cai no modelo padrão do Claude.
// Usado por rotas que precisam de JSON estruturado do agente (diagnose, optimize).
//
// O OpenCode Zen (gratuito) saiu em 15/11/2026: a chave expirou e o modelo
// default ficou indisponível. Não há mais fallback — se o Claude falhar, o erro
// sobe para a rota, em vez de trocar de provider em silêncio.

import type { AgentConfig } from './buildSystemPrompt';
import { gerarComClaude } from '@/lib/anthropic';
import { chatComRetry } from '@/lib/openai';

export async function gerarJSONComAgente(
  config: AgentConfig,
  system: string,
  user: string
): Promise<{ raw: string; provider: string }> {
  // PAGO — só por escolha explícita (modelo 'gpt*' na config do agente).
  if (config.modelo.startsWith('gpt')) {
    const resp = await chatComRetry({
      model: config.modelo,
      max_tokens: config.max_tokens,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });
    return { raw: resp.choices[0]?.message?.content || '', provider: config.modelo };
  }

  // `model` undefined = modelo padrão do gerarComClaude.
  const model = config.modelo.startsWith('claude') ? config.modelo : undefined;
  const raw = await gerarComClaude({ model, max_tokens: config.max_tokens, system, user });
  return { raw, provider: model || 'claude (padrão)' };
}

/** Extrai um objeto JSON mesmo se vier embrulhado em cercas markdown ou texto. */
export function parseJSONFlexivel<T = any>(raw: string): T {
  let txt = raw.trim();
  if (txt.startsWith('```')) {
    txt = txt.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  }
  const start = txt.indexOf('{');
  const end = txt.lastIndexOf('}');
  if (start !== -1 && end !== -1) txt = txt.slice(start, end + 1);
  return JSON.parse(txt) as T;
}
