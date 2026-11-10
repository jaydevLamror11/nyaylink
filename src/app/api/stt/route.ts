import { NextRequest } from 'next/server';
import { runWithFallback, AllProvidersFailedError } from '@/lib/ai/router';
import { groqSTTProvider } from '@/lib/ai/providers/stt-groq';
import { sarvamSTTProvider } from '@/lib/ai/providers/stt-sarvam';
import { STTProvider } from '@/lib/ai/types';
import { checkRateLimit } from '@/lib/ai/storage';
import { getAskStrings } from '@/lib/i18n/ask';
import { resolveLanguage } from '@/lib/languages';
import { AI_CONFIG } from '@/lib/ai/config';

const STT_PROVIDERS: STTProvider[] = [groqSTTProvider, sarvamSTTProvider];

const STT_QUOTA_MAP = {
  [groqSTTProvider.name]: AI_CONFIG.stt.groq.quota,
  [sarvamSTTProvider.name]: AI_CONFIG.stt.sarvam.quota,
};

export async function POST(req: NextRequest) {
  try {
    if (!STT_PROVIDERS.some((provider) => provider.isConfigured())) {
      return Response.json(
        { error: 'Voice transcription is not configured in this preview. Please type your question instead.' },
        { status: 503 }
      );
    }
    const formData = await req.formData();
    const audioFile = formData.get('file') as Blob | null;
    const languageParam = (formData.get('language') as string) || 'hi-IN';

    const langInfo = resolveLanguage(languageParam);
    const i18n = getAskStrings(langInfo.code);

    if (!audioFile) {
      return new Response(JSON.stringify({ error: 'No audio file provided in request.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Abuse & Rate limiting (30 STT chunks / hour)
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
    const cookieSession = req.cookies.get('nyaylink_session_id')?.value || `anon_${ip.replace(/[^a-zA-Z0-9]/g, '')}`;

    const rateCheck = await checkRateLimit('stt', cookieSession, 30);
    if (!rateCheck.allowed) {
      return new Response(
        JSON.stringify({
          error: i18n.rateLimitedMessage,
          retryAfter: rateCheck.resetInSeconds,
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(rateCheck.resetInSeconds),
          },
        }
      );
    }

    const audioArrayBuffer = await audioFile.arrayBuffer();
    const buffer = Buffer.from(audioArrayBuffer);

    const routerResult = await runWithFallback(
      'stt',
      STT_PROVIDERS,
      async (provider, signal) => {
        return await provider.transcribe(buffer, {
          language: langInfo.code,
          mimeType: audioFile.type || 'audio/webm',
          signal,
        });
      },
      {
        quotaConfigMap: STT_QUOTA_MAP,
      }
    );

    return new Response(
      JSON.stringify({
        text: routerResult.result.text,
        provider: routerResult.provider.name,
        latencyMs: routerResult.latencyMs,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    if (err instanceof AllProvidersFailedError) {
      return new Response(
        JSON.stringify({
          error: "Voice processing services are currently busy. You can type your question directly.",
          details: err.attempts,
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    console.error('[API /api/stt Error]:', err);
    return new Response(
      JSON.stringify({ error: 'Failed to transcribe audio clip.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
