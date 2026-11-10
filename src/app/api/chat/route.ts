import { NextRequest } from 'next/server';
import { runWithFallback, AllProvidersFailedError, RouterExecutionResult } from '@/lib/ai/router';
import { groqLLMProvider } from '@/lib/ai/providers/llm-groq';
import { cerebrasLLMProvider } from '@/lib/ai/providers/llm-cerebras';
import { geminiLLMProvider } from '@/lib/ai/providers/llm-gemini';
import { openrouterLLMProvider } from '@/lib/ai/providers/llm-openrouter';
import { LLMProvider, ChatMessage } from '@/lib/ai/types';
import { SYSTEM_PROMPT, INTAKE_DELIMITER, IntakeSchema, IntakeAssessment, buildIntakeExtractionPrompt } from '@/lib/ai/prompts';
import { redactMessages } from '@/lib/privacy/redact';
import { checkRateLimit, getStickyProvider, setStickyProvider } from '@/lib/ai/storage';
import { getAskStrings } from '@/lib/i18n/ask';
import { AI_CONFIG } from '@/lib/ai/config';
import { resolveLanguage } from '@/lib/languages';

const LLM_PROVIDERS: LLMProvider[] = [
  groqLLMProvider,
  cerebrasLLMProvider,
  geminiLLMProvider,
  openrouterLLMProvider,
];

const LLM_QUOTA_MAP = {
  [groqLLMProvider.name]: AI_CONFIG.llm.groq.quota,
  [cerebrasLLMProvider.name]: AI_CONFIG.llm.cerebras.quota,
  [geminiLLMProvider.name]: AI_CONFIG.llm.gemini.quota,
  [openrouterLLMProvider.name]: AI_CONFIG.llm.openrouter.quota,
};

export async function POST(req: NextRequest) {
  try {
    if (!LLM_PROVIDERS.some((provider) => provider.isConfigured())) {
      return Response.json(
        { error: 'AI guidance is not configured in this preview. You can still browse the advocate directory. No legal advice has been generated.' },
        { status: 503 }
      );
    }
    const body = await req.json();
    const { messages, language = 'hi-IN', sessionId } = body as {
      messages: ChatMessage[];
      language?: string;
      sessionId?: string;
    };

    const langInfo = resolveLanguage(language);
    const i18n = getAskStrings(langInfo.code);

    // 1. Validate messages
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'Messages array is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const latestUserMsg = messages[messages.length - 1];
    if (latestUserMsg?.content && latestUserMsg.content.length > 4000) {
      return new Response(
        JSON.stringify({ error: 'Input message exceeds maximum length of 4,000 characters.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Identify client session for rate limiting & stickiness
    const cookieSession = req.cookies.get('nyaylink_session_id')?.value;
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
    const effectiveSessionId = sessionId || cookieSession || `anon_${ip.replace(/[^a-zA-Z0-9]/g, '')}`;

    // 3. Abuse & rate limiting (20 chat messages / hour)
    const rateCheck = await checkRateLimit('chat', effectiveSessionId, 20);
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

    // 4. Resolve sticky provider if previously established
    const preferredProviderName = await getStickyProvider(effectiveSessionId);

    // 5. Ensure system prompt is present
    const cleanHistory = messages.filter((m) => m.role !== 'system');
    // Keep last 8 turns as requested
    const truncatedHistory = cleanHistory.slice(-8);
    const fullConversation: ChatMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...truncatedHistory,
    ];

    // 6. Execute streaming with fallback
    let routerResult: RouterExecutionResult<
      { stream: ReadableStream<Uint8Array>; rawResponse: Response },
      LLMProvider
    >;
    try {
      routerResult = await runWithFallback(
        'llm',
        LLM_PROVIDERS,
        async (provider, signal) => {
          // If provider trains on data, redact Indian PII before dispatching
          const outgoingMessages = provider.trainsOnData
            ? redactMessages(fullConversation)
            : fullConversation;

          return await provider.chatStream(outgoingMessages, {
            signal,
            language: langInfo.code,
          });
        },
        {
          preferredProviderName,
          quotaConfigMap: LLM_QUOTA_MAP,
        }
      );
    } catch (err) {
      if (err instanceof AllProvidersFailedError) {
        return new Response(
          JSON.stringify({
            error: i18n.overloadedMessage,
            details: err.attempts,
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        );
      }
      throw err;
    }

    const { result, provider } = routerResult;

    // Record stickiness for subsequent turns
    await setStickyProvider(effectiveSessionId, provider.name);

    // 7. Transform stream: filter out <<<INTAKE>>> from client stream, parse intake JSON, emit as final SSE event
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    let accumulatedText = '';
    let intakeEmitted = false;

    const transformStream = new TransformStream({
      async transform(chunk, controller) {
        const text = decoder.decode(chunk, { stream: true });
        accumulatedText += text;

        // Parse SSE lines from provider (e.g. data: {"choices": [{"delta": {"content": "..."}}]})
        const lines = text.split('\n');
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const dataStr = trimmed.slice(5).trim();
          if (dataStr === '[DONE]') continue;

          try {
            const parsed = JSON.parse(dataStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              // Only stream text that appears before <<<INTAKE>>>
              if (!accumulatedText.includes(INTAKE_DELIMITER)) {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
              }
            }
          } catch {
            // Raw stream chunk fallback
          }
        }
      },

      async flush(controller) {
        // Extract visible reply and intake JSON
        let visibleReply = accumulatedText;
        let parsedIntake: IntakeAssessment | null = null;

        if (accumulatedText.includes(INTAKE_DELIMITER)) {
          const parts = accumulatedText.split(INTAKE_DELIMITER);
          visibleReply = parts[0].trim();
          const intakeJsonRaw = parts[1]?.trim() || '';

          // Clean markdown wrappers if any
          const cleanJsonStr = intakeJsonRaw
            .replace(/```(?:json)?/gi, '')
            .replace(/```/g, '')
            .trim();

          try {
            const parsedObj = JSON.parse(cleanJsonStr);
            const validated = IntakeSchema.safeParse(parsedObj);
            if (validated.success) {
              parsedIntake = validated.data;
            }
          } catch {
            // Will trigger dedicated retry below
          }
        }

        // Retry intake extraction once if not valid
        if (!parsedIntake && (provider as LLMProvider).chatComplete) {
          try {
            const retryPrompt = buildIntakeExtractionPrompt(
              cleanHistory.map((m) => `${m.role}: ${m.content}`).join('\n'),
              visibleReply
            );

            const retryRaw = await (provider as LLMProvider).chatComplete!([
              { role: 'system', content: 'You are an accurate legal intake JSON extractor.' },
              { role: 'user', content: retryPrompt },
            ]);

            const cleanRetryStr = retryRaw
              .replace(/```(?:json)?/gi, '')
              .replace(/```/g, '')
              .trim();

            const retryObj = JSON.parse(cleanRetryStr);
            const retryValidated = IntakeSchema.safeParse(retryObj);
            if (retryValidated.success) {
              parsedIntake = retryValidated.data;
            }
          } catch (retryErr) {
            console.warn('[AI Intake Extraction Retry Failed]', retryErr);
          }
        }

        // Emit final intake event
        if (parsedIntake && !intakeEmitted) {
          intakeEmitted = true;
          controller.enqueue(
            encoder.encode(`event: intake\ndata: ${JSON.stringify(parsedIntake)}\n\n`)
          );
        }

        // Emit done event with provider name
        controller.enqueue(
          encoder.encode(
            `event: done\ndata: ${JSON.stringify({ provider: provider.name })}\n\n`
          )
        );
      },
    });

    const outputStream = result.stream.pipeThrough(transformStream);

    return new Response(outputStream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Provider-Used': provider.name,
      },
    });
  } catch (err) {
    console.error('[API /api/chat Error]:', err);
    return new Response(
      JSON.stringify({
        error: 'An unexpected error occurred while processing your consultation.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
