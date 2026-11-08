export type AIServiceType = 'llm' | 'stt' | 'tts';

export interface BaseProvider {
  name: string;
  service: AIServiceType;
  supportedLanguages?: string[];
  trainsOnData: boolean;
  isConfigured: () => boolean;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMProvider extends BaseProvider {
  service: 'llm';
  chatStream: (
    messages: ChatMessage[],
    options?: { signal?: AbortSignal; language?: string }
  ) => Promise<{
    stream: ReadableStream<Uint8Array>;
    rawResponse: Response;
  }>;
  chatComplete?: (
    messages: ChatMessage[],
    options?: { signal?: AbortSignal }
  ) => Promise<string>;
}

export interface STTProvider extends BaseProvider {
  service: 'stt';
  transcribe: (
    audioBuffer: Buffer | Blob,
    options: {
      language: string; // e.g. 'hi-IN' or 'hi'
      mimeType?: string;
      signal?: AbortSignal;
    }
  ) => Promise<{
    text: string;
    durationSeconds?: number;
  }>;
}

export interface TTSProvider extends BaseProvider {
  service: 'tts';
  synthesize: (
    text: string,
    options: {
      language: string; // e.g. 'hi-IN'
      gender?: 'Female' | 'Male';
      signal?: AbortSignal;
    }
  ) => Promise<{
    audioBuffer: Buffer;
    contentType: string; // e.g. 'audio/mpeg'
    characterCount: number;
  }>;
}
