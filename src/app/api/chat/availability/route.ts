import { groqLLMProvider } from '@/lib/ai/providers/llm-groq';
import { cerebrasLLMProvider } from '@/lib/ai/providers/llm-cerebras';
import { geminiLLMProvider } from '@/lib/ai/providers/llm-gemini';
import { openrouterLLMProvider } from '@/lib/ai/providers/llm-openrouter';
import { groqSTTProvider } from '@/lib/ai/providers/stt-groq';
import { sarvamSTTProvider } from '@/lib/ai/providers/stt-sarvam';

export const dynamic = 'force-dynamic';

/** Public, secret-free signal for the UI: is guidance / voice transcription set up at all? */
export async function GET() {
  const chat = [groqLLMProvider, cerebrasLLMProvider, geminiLLMProvider, openrouterLLMProvider].some((p) =>
    p.isConfigured(),
  );
  const voice = [groqSTTProvider, sarvamSTTProvider].some((p) => p.isConfigured());
  return Response.json({ chat, voice }, { headers: { 'Cache-Control': 'no-store' } });
}
