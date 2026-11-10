import { NextRequest } from 'next/server';
import { runWithFallback, AllProvidersFailedError } from '@/lib/ai/router';
import { azureTTSProvider } from '@/lib/ai/providers/tts-azure';
import { sarvamTTSProvider } from '@/lib/ai/providers/tts-sarvam';
import { TTSProvider } from '@/lib/ai/types';
import { checkRateLimit } from '@/lib/ai/storage';
import { resolveLanguage } from '@/lib/languages';
import { AI_CONFIG } from '@/lib/ai/config';

const TTS_PROVIDERS: TTSProvider[] = [azureTTSProvider, sarvamTTSProvider];

const TTS_QUOTA_MAP = {
  [azureTTSProvider.name]: AI_CONFIG.tts.azure.quota,
  [sarvamTTSProvider.name]: AI_CONFIG.tts.sarvam.quota,
};

export async function POST(req: NextRequest) {
  try {
    if (!TTS_PROVIDERS.some((provider) => provider.isConfigured())) {
      return Response.json(
        { error: 'Voice playback is not configured in this preview. Please read the response on screen.' },
        { status: 503 }
      );
    }
    const body = await req.json();
    const { text, language = 'hi-IN', gender = 'Female' } = body as {
      text: string;
      language?: string;
      gender?: 'Female' | 'Male';
    };

    if (!text || text.trim().length === 0) {
      return new Response(JSON.stringify({ error: 'Text parameter is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const langInfo = resolveLanguage(language);

    // Abuse & Rate limiting (40 TTS sentences / hour)
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
    const cookieSession = req.cookies.get('nyaylink_session_id')?.value || `anon_${ip.replace(/[^a-zA-Z0-9]/g, '')}`;

    const rateCheck = await checkRateLimit('tts', cookieSession, 40);
    if (!rateCheck.allowed) {
      return new Response(
        JSON.stringify({
          error: 'Voice playback limit reached for this hour.',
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

    let routerResult;
    try {
      routerResult = await runWithFallback(
        'tts',
        TTS_PROVIDERS,
        async (provider, signal) => {
          return await provider.synthesize(text, {
            language: langInfo.code,
            gender,
            signal,
          });
        },
        {
          quotaConfigMap: TTS_QUOTA_MAP,
        }
      );
    } catch (err) {
      if (err instanceof AllProvidersFailedError) {
        // Return 204 No Content so client cleanly falls back to window.speechSynthesis
        return new Response(null, {
          status: 204,
          headers: {
            'X-Fallback-Reason': 'All TTS providers unavailable or language unsupported',
          },
        });
      }
      throw err;
    }

    const { result, provider } = routerResult;

    return new Response(new Uint8Array(result.audioBuffer), {
      status: 200,
      headers: {
        'Content-Type': result.contentType || 'audio/mpeg',
        'Content-Length': String(result.audioBuffer.length),
        'X-Provider-Used': provider.name,
      },
    });
  } catch (err) {
    console.error('[API /api/tts Error]:', err);
    // Return 204 on server error as well to allow client-side speechSynthesis fallback
    return new Response(null, {
      status: 204,
      headers: { 'X-Fallback-Reason': 'Internal TTS error' },
    });
  }
}
