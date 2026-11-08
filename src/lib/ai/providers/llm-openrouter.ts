import { AI_CONFIG } from '../config';
import { LLMProvider, ChatMessage } from '../types';

export const openrouterLLMProvider: LLMProvider = {
  name: 'OpenRouter',
  service: 'llm',
  trainsOnData: AI_CONFIG.llm.openrouter.trainsOnData,

  isConfigured: () => {
    const key = process.env.OPENROUTER_API_KEY;
    return !!(key && key.trim().length > 0);
  },

  chatStream: async (messages: ChatMessage[], options = {}) => {
    const apiKey = process.env.OPENROUTER_API_KEY!;
    const res = await fetch(`${AI_CONFIG.llm.openrouter.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://nyaylink.in',
        'X-Title': 'NyayLink Legal Intake',
      },
      body: JSON.stringify({
        models: AI_CONFIG.llm.openrouter.models,
        model: AI_CONFIG.llm.openrouter.models[0],
        messages,
        temperature: 0.3,
        stream: true,
      }),
      signal: options.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`[OpenRouter LLM] HTTP ${res.status}: ${errText || res.statusText}`);
    }

    if (!res.body) {
      throw new Error('[OpenRouter LLM] Response body is empty');
    }

    return {
      stream: res.body,
      rawResponse: res,
    };
  },

  chatComplete: async (messages: ChatMessage[], options = {}) => {
    const apiKey = process.env.OPENROUTER_API_KEY!;
    const res = await fetch(`${AI_CONFIG.llm.openrouter.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://nyaylink.in',
        'X-Title': 'NyayLink Legal Intake',
      },
      body: JSON.stringify({
        models: AI_CONFIG.llm.openrouter.models,
        model: AI_CONFIG.llm.openrouter.models[0],
        messages,
        temperature: 0.1,
        stream: false,
      }),
      signal: options.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`[OpenRouter Complete] HTTP ${res.status}: ${errText || res.statusText}`);
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content || '';
  },
};
