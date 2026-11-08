import { NextResponse } from 'next/server';
import { getProviderCooldown, getProviderUsage } from '@/lib/ai/storage';
import { AI_CONFIG } from '@/lib/ai/config';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (process.env.NODE_ENV !== 'development' && process.env.ENABLE_ADMIN_PAGE !== 'true') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const providers = [
    {
      service: 'LLM',
      name: 'Groq',
      isConfigured: !!process.env.GROQ_API_KEY,
      quota: AI_CONFIG.llm.groq.quota,
      model: AI_CONFIG.llm.groq.model,
    },
    {
      service: 'LLM',
      name: 'Cerebras',
      isConfigured: !!process.env.CEREBRAS_API_KEY,
      quota: AI_CONFIG.llm.cerebras.quota,
      model: AI_CONFIG.llm.cerebras.model,
    },
    {
      service: 'LLM',
      name: 'Gemini',
      isConfigured: !!process.env.GEMINI_API_KEY,
      quota: AI_CONFIG.llm.gemini.quota,
      model: AI_CONFIG.llm.gemini.model,
    },
    {
      service: 'LLM',
      name: 'OpenRouter',
      isConfigured: !!process.env.OPENROUTER_API_KEY,
      quota: AI_CONFIG.llm.openrouter.quota,
      model: AI_CONFIG.llm.openrouter.models[0],
    },
    {
      service: 'STT',
      name: 'Groq Whisper',
      isConfigured: !!process.env.GROQ_API_KEY,
      quota: AI_CONFIG.stt.groq.quota,
      model: AI_CONFIG.stt.groq.model,
    },
    {
      service: 'STT',
      name: 'Sarvam STT',
      isConfigured: !!process.env.SARVAM_API_KEY,
      quota: AI_CONFIG.stt.sarvam.quota,
      model: AI_CONFIG.stt.sarvam.model,
    },
    {
      service: 'TTS',
      name: 'Azure TTS',
      isConfigured: !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION),
      quota: AI_CONFIG.tts.azure.quota,
      model: 'Neural TTS',
    },
    {
      service: 'TTS',
      name: 'Sarvam TTS',
      isConfigured: !!process.env.SARVAM_API_KEY,
      quota: AI_CONFIG.tts.sarvam.quota,
      model: AI_CONFIG.tts.sarvam.model,
    },
  ];

  const now = Date.now();
  const statusList = await Promise.all(
    providers.map(async (p) => {
      const cooldown = await getProviderCooldown(p.name);
      const usage = await getProviderUsage(p.name);

      const isCooling = cooldown && cooldown.coolingUntil > now;
      const remainingSeconds = isCooling ? Math.ceil((cooldown.coolingUntil - now) / 1000) : 0;

      return {
        service: p.service,
        name: p.name,
        isConfigured: p.isConfigured,
        model: p.model,
        isCooling: !!isCooling,
        coolingRemainingSeconds: remainingSeconds,
        coolingReason: cooldown?.reason,
        usage: {
          requests: usage.requests,
          characters: usage.characters,
          tokens: usage.tokens,
        },
        quota: p.quota,
      };
    })
  );

  return NextResponse.json({ providers: statusList });
}
