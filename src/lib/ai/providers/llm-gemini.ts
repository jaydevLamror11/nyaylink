import { AI_CONFIG } from '../config';
import { LLMProvider, ChatMessage } from '../types';

export const geminiLLMProvider: LLMProvider = {
  name: 'Gemini',
  service: 'llm',
  trainsOnData: AI_CONFIG.llm.gemini.trainsOnData,

  isConfigured: () => {
    const key = process.env.GEMINI_API_KEY;
    return !!(key && key.trim().length > 0);
  },

  chatStream: async (messages: ChatMessage[], options = {}) => {
    const apiKey = process.env.GEMINI_API_KEY!;
    const res = await fetch(`${AI_CONFIG.llm.gemini.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: AI_CONFIG.llm.gemini.model,
        messages,
        temperature: 0.3,
        stream: true,
      }),
      signal: options.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`[Gemini LLM] HTTP ${res.status}: ${errText || res.statusText}`);
    }

    if (!res.body) {
      throw new Error('[Gemini LLM] Response body is empty');
    }

    return {
      stream: res.body,
      rawResponse: res,
    };
  },

  chatComplete: async (messages: ChatMessage[], options = {}) => {
    const apiKey = process.env.GEMINI_API_KEY!;
    const res = await fetch(`${AI_CONFIG.llm.gemini.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: AI_CONFIG.llm.gemini.model,
        messages,
        temperature: 0.1,
        stream: false,
      }),
      signal: options.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`[Gemini Complete] HTTP ${res.status}: ${errText || res.statusText}`);
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content || '';
  },
};
