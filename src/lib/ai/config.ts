/**
 * AI Provider Configurations, Endpoints, Model IDs, Timeouts & Quotas
 */

export interface ProviderQuotaLimit {
  dailyRequests?: number;
  dailyTokens?: number;
  dailyAudioSeconds?: number;
  monthlyCharacters?: number;
}

export const AI_CONFIG = {
  timeouts: {
    sttMs: 20_000, // 20s
    llmMs: 25_000, // 25s
    ttsMs: 15_000, // 15s
  },

  cooldown: {
    initialSeconds: 60,
    maxSeconds: 900, // 15 minutes
    multiplier: 2,
  },

  // Proactive cutoff threshold (90% of quota)
  quotaThresholdPercentage: 0.9,

  // LLM Configurations
  llm: {
    groq: {
      name: 'Groq',
      baseUrl: 'https://api.groq.com/openai/v1',
      model: 'openai/gpt-oss-120b',
      fallbackModel: 'llama-3.3-70b-versatile',
      trainsOnData: false,
      quota: {
        dailyRequests: 14_400,
        dailyTokens: 500_000,
      } as ProviderQuotaLimit,
    },
    cerebras: {
      name: 'Cerebras',
      baseUrl: 'https://api.cerebras.ai/v1',
      model: 'gpt-oss-120b',
      fallbackModel: 'llama3.1-70b',
      trainsOnData: false,
      maxContextTokens: 8_000, // 8K free tier context limit
      quota: {
        dailyRequests: 14_400,
        dailyTokens: 1_000_000,
      } as ProviderQuotaLimit,
    },
    gemini: {
      name: 'Google Gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: 'gemini-2.0-flash',
      fallbackModel: 'gemini-1.5-flash',
      trainsOnData: true,
      quota: {
        dailyRequests: 1_500,
        dailyTokens: 1_000_000,
      } as ProviderQuotaLimit,
    },
    openrouter: {
      name: 'OpenRouter',
      baseUrl: 'https://openrouter.ai/api/v1',
      // Primary model and free fallback models array
      models: [
        'meta-llama/llama-3.3-70b-instruct:free',
        'google/gemini-2.0-flash-exp:free',
        'mistralai/mistral-7b-instruct:free',
      ],
      trainsOnData: true,
      quota: {
        dailyRequests: 200,
      } as ProviderQuotaLimit,
    },
  },

  // Speech-To-Text Configurations
  stt: {
    groq: {
      name: 'Groq Whisper',
      baseUrl: 'https://api.groq.com/openai/v1',
      model: 'whisper-large-v3',
      trainsOnData: false,
      quota: {
        dailyRequests: 2_000,
      } as ProviderQuotaLimit,
    },
    sarvam: {
      name: 'Sarvam Saaras',
      baseUrl: 'https://api.sarvam.ai',
      endpoint: '/speech-to-text',
      model: 'saaras:v3',
      trainsOnData: false,
      quota: {
        dailyAudioSeconds: 3_600,
      } as ProviderQuotaLimit,
    },
  },

  // Text-To-Speech Configurations
  tts: {
    azure: {
      name: 'Azure Speech',
      trainsOnData: false,
      quota: {
        monthlyCharacters: 500_000,
      } as ProviderQuotaLimit,
    },
    sarvam: {
      name: 'Sarvam Bulbul',
      baseUrl: 'https://api.sarvam.ai',
      endpoint: '/text-to-speech',
      model: 'bulbul:v3',
      trainsOnData: false,
      quota: {
        dailyRequests: 1_000,
        monthlyCharacters: 1_000_000,
      } as ProviderQuotaLimit,
    },
  },
} as const;
