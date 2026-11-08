import { AI_CONFIG } from '../config';
import { LLMProvider, ChatMessage } from '../types';

function estimateTokens(text: string): number {
  return Math.ceil((text || '').length / 3.5);
}

function trimMessagesForCerebras(messages: ChatMessage[], maxLimit = 6500): ChatMessage[] {
  if (messages.length <= 2) return messages;

  const systemMsg = messages.find((m) => m.role === 'system');
  const nonSystemMsgs = messages.filter((m) => m.role !== 'system');

  let currentTokens = systemMsg ? estimateTokens(systemMsg.content) : 0;
  const trimmed: ChatMessage[] = [];

  // Traverse from most recent backwards
  for (let i = nonSystemMsgs.length - 1; i >= 0; i--) {
    const msg = nonSystemMsgs[i];
    const msgTokens = estimateTokens(msg.content);
    if (currentTokens + msgTokens > maxLimit && trimmed.length > 0) {
      break;
    }
    trimmed.unshift(msg);
    currentTokens += msgTokens;
  }

  return systemMsg ? [systemMsg, ...trimmed] : trimmed;
}

export const cerebrasLLMProvider: LLMProvider = {
  name: 'Cerebras',
  service: 'llm',
  trainsOnData: AI_CONFIG.llm.cerebras.trainsOnData,

  isConfigured: () => {
    const key = process.env.CEREBRAS_API_KEY;
    return !!(key && key.trim().length > 0);
  },

  chatStream: async (messages: ChatMessage[], options = {}) => {
    const apiKey = process.env.CEREBRAS_API_KEY!;
    const safeMessages = trimMessagesForCerebras(messages, 6500);

    const res = await fetch(`${AI_CONFIG.llm.cerebras.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: AI_CONFIG.llm.cerebras.model,
        messages: safeMessages,
        temperature: 0.3,
        stream: true,
      }),
      signal: options.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`[Cerebras LLM] HTTP ${res.status}: ${errText || res.statusText}`);
    }

    if (!res.body) {
      throw new Error('[Cerebras LLM] Response body is empty');
    }

    return {
      stream: res.body,
      rawResponse: res,
    };
  },

  chatComplete: async (messages: ChatMessage[], options = {}) => {
    const apiKey = process.env.CEREBRAS_API_KEY!;
    const safeMessages = trimMessagesForCerebras(messages, 6500);

    const res = await fetch(`${AI_CONFIG.llm.cerebras.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: AI_CONFIG.llm.cerebras.model,
        messages: safeMessages,
        temperature: 0.1,
        stream: false,
      }),
      signal: options.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`[Cerebras Complete] HTTP ${res.status}: ${errText || res.statusText}`);
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content || '';
  },
};
