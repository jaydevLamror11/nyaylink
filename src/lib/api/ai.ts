import { API_CONFIGURED, API_URL } from './http';
import { ApiError } from './types';
import { setApiStatus } from './status';
import { readSSE } from './sse';
import { IntakeSchema, type IntakeAssessment } from '@/lib/ai/prompts';

/** AI POSTs are sent once. Retrying a write automatically can repeat a message or consume a voice quota. */
async function request(path: string, init: RequestInit = {}): Promise<Response> {
  if (!API_CONFIGURED) throw new ApiError('not_configured', 'The API is not configured.');
  const controller = new AbortController();
  const abort = () => controller.abort();
  init.signal?.addEventListener('abort', abort, { once: true });
  if (init.signal?.aborted) controller.abort();
  const waking = setTimeout(() => setApiStatus({ waking: true }), 6000);
  const timeout = setTimeout(abort, 90000);
  try {
    const res = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal, credentials: 'include', cache: 'no-store' });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new ApiError(data?.error?.code ?? 'ai_unavailable', data?.error?.message ?? 'AI guidance is temporarily unavailable.', res.status);
    }
    setApiStatus({ unreachable: false });
    return res;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (!init.signal?.aborted) setApiStatus({ unreachable: true });
    throw new ApiError(controller.signal.aborted ? 'timeout' : 'network_error', 'Could not reach the AI service. Please try again.');
  } finally {
    clearTimeout(waking);
    clearTimeout(timeout);
    setApiStatus({ waking: false });
    init.signal?.removeEventListener('abort', abort);
  }
}

const json = (value: unknown): RequestInit => ({ headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });

export interface AIProviderStatus {
  service: string; provider: string; model: string; enabled: boolean;
  cooldownSeconds: number; requestsToday: number; sarvamExhausted: boolean;
}
export interface AIStatus { providers: AIProviderStatus[]; sarvamExhausted: boolean; sarvamTrainingOptOutConfirmed: boolean }
export interface SavedConversation { id: string; language: string; summary: string; deleteAfter: string }
export interface ConversationData { id: string; language: string; intake: IntakeAssessment | null; turns: { role: 'user' | 'assistant'; content: string }[]; saved: boolean }

export const aiApi = {
  async availability(): Promise<{ chat: boolean; voice: boolean }> {
    return (await request('/ai/availability')).json();
  },
  async chat(input: { message: string; language: string; consultationId?: string; saveConversation: boolean },
    callbacks: { meta: (id: string) => void; token: (text: string) => void; intake: (intake: IntakeAssessment | null) => void },
    signal?: AbortSignal): Promise<void> {
    const response = await request('/ai/chat', { method: 'POST', ...json(input), signal });
    if (!response.body) throw new ApiError('ai_unavailable', 'No AI response received.');
    let completed = false;
    const deadline = AbortSignal.timeout(120000);
    const streamingSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
    try {
      await readSSE(response.body, (event, raw) => {
        const data = raw as Record<string, unknown>;
        if (event === 'meta' && typeof data.consultationId === 'string') callbacks.meta(data.consultationId);
        if (event === 'token' && typeof data.text === 'string') callbacks.token(data.text);
        if (event === 'intake') callbacks.intake(data.intake ? IntakeSchema.parse(data.intake) : null);
        if (event === 'done') completed = true;
        if (event === 'error') throw new ApiError(String(data.code), String(data.message));
      }, streamingSignal);
      if (!completed) throw new ApiError('ai_unavailable', 'The reply was interrupted. Please try again.');
    } finally { /* readSSE releases its reader on completion or cancellation. */ }
  },
  async stt(audio: Blob, language: string, signal?: AbortSignal): Promise<string> {
    return (await (await request(`/ai/stt?language=${encodeURIComponent(language)}`, {
      method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: audio, signal,
    })).json()).text;
  },
  async tts(text: string, language: string, signal?: AbortSignal): Promise<Blob | null> {
    const res = await request('/ai/tts', { method: 'POST', ...json({ text, language }), signal });
    return res.status === 204 ? null : res.blob();
  },
  async consent(id: string, saveConversation: boolean): Promise<void> {
    await request(`/ai/consultations/${encodeURIComponent(id)}/consent`, { method: 'PATCH', ...json({ saveConversation }) });
  },
  async listSaved(): Promise<SavedConversation[]> { return (await request('/ai/consultations')).json(); },
  async conversation(id: string): Promise<ConversationData> { return (await request(`/ai/consultations/${encodeURIComponent(id)}`)).json(); },
  async deleteConversation(id: string): Promise<void> { await request(`/ai/consultations/${encodeURIComponent(id)}`, { method: 'DELETE' }); },
  async status(): Promise<AIStatus> { return (await request('/admin/ai-status')).json(); },
  async resetSarvam(): Promise<void> { await request('/admin/ai-status/reset-sarvam', { method: 'POST' }); },
};
