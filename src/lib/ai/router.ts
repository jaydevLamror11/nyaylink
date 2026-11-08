import { AI_CONFIG, ProviderQuotaLimit } from './config';
import { BaseProvider, AIServiceType } from './types';
import {
  getProviderCooldown,
  setProviderCooldown,
  clearProviderCooldown,
  getProviderUsage,
  recordProviderUsage,
} from './storage';

export class AllProvidersFailedError extends Error {
  public attempts: Array<{ provider: string; reason: string }>;
  constructor(service: string, attempts: Array<{ provider: string; reason: string }>) {
    super(`[AI Router] All ${service.toUpperCase()} providers failed or are unavailable.`);
    this.name = 'AllProvidersFailedError';
    this.attempts = attempts;
  }
}

/**
 * Checks if a provider has reached >=90% of any configured quota limit
 */
async function isProviderOverQuota(
  providerName: string,
  quota?: ProviderQuotaLimit
): Promise<{ overQuota: boolean; reason?: string }> {
  if (!quota) return { overQuota: false };

  const threshold = AI_CONFIG.quotaThresholdPercentage; // 0.9 (90%)
  const usage = await getProviderUsage(providerName);

  if (quota.dailyRequests && usage.requests >= quota.dailyRequests * threshold) {
    return {
      overQuota: true,
      reason: `Daily requests exceeded 90% limit (${usage.requests}/${quota.dailyRequests})`,
    };
  }

  if (quota.dailyTokens && usage.tokens >= quota.dailyTokens * threshold) {
    return {
      overQuota: true,
      reason: `Daily tokens exceeded 90% limit (${usage.tokens}/${quota.dailyTokens})`,
    };
  }

  if (quota.dailyAudioSeconds && usage.audioSeconds >= quota.dailyAudioSeconds * threshold) {
    return {
      overQuota: true,
      reason: `Daily audio seconds exceeded 90% limit (${usage.audioSeconds}/${quota.dailyAudioSeconds})`,
    };
  }

  if (quota.monthlyCharacters && usage.characters >= quota.monthlyCharacters * threshold) {
    return {
      overQuota: true,
      reason: `Monthly characters exceeded 90% limit (${usage.characters}/${quota.monthlyCharacters})`,
    };
  }

  return { overQuota: false };
}

/**
 * Extracts retry-after duration in seconds from an error or response
 */
function parseRetryAfter(err: unknown): number | null {
  if (err && typeof err === 'object') {
    const errorAny = err as Record<string, unknown>;
    // Check error response headers if available
    const response = errorAny.response as Response | undefined;
    if (response && response.headers) {
      const retryHeader = response.headers.get('retry-after');
      if (retryHeader) {
        const parsed = parseInt(retryHeader, 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    }

    // Check message string for retry-after hints
    const msg = String(errorAny.message || '');
    const match = msg.match(/retry(?:-after|\s+in)\s*(\d+)/i);
    if (match && match[1]) {
      const sec = parseInt(match[1], 10);
      if (!isNaN(sec) && sec > 0) return sec;
    }
  }
  return null;
}

/**
 * Executes a task with an enforced timeout
 */
function withTimeout<T>(promise: Promise<T>, timeoutMs: number, timeoutMsg: string): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(timeoutMsg)), timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

export interface RouterExecutionResult<T, P extends BaseProvider = BaseProvider> {
  result: T;
  provider: P;
  latencyMs: number;
}

/**
 * Generic runWithFallback for LLM, STT, and TTS services
 */
export async function runWithFallback<T, P extends BaseProvider>(
  service: AIServiceType,
  providers: P[],
  task: (provider: P, signal: AbortSignal) => Promise<T>,
  options: {
    preferredProviderName?: string | null;
    quotaConfigMap?: Record<string, ProviderQuotaLimit | undefined>;
  } = {}
): Promise<RouterExecutionResult<T, P>> {
  // Determine service timeout
  const timeoutMs =
    service === 'stt'
      ? AI_CONFIG.timeouts.sttMs
      : service === 'tts'
        ? AI_CONFIG.timeouts.ttsMs
        : AI_CONFIG.timeouts.llmMs;

  // Reorder providers if a preferred sticky provider is requested
  const orderedProviders: P[] = [];
  if (options.preferredProviderName) {
    const preferred = providers.find(
      (p) => p.name.toLowerCase() === options.preferredProviderName!.toLowerCase()
    );
    if (preferred) {
      orderedProviders.push(preferred);
    }
  }
  for (const p of providers) {
    if (!orderedProviders.includes(p)) {
      orderedProviders.push(p);
    }
  }

  const attemptsLog: Array<{ provider: string; reason: string }> = [];

  for (const provider of orderedProviders) {
    // 1. Check if configured
    if (!provider.isConfigured()) {
      continue;
    }

    // 2. Check cooldown state
    const cooldown = await getProviderCooldown(provider.name);
    if (cooldown) {
      const remainingSec = Math.max(1, Math.round((cooldown.coolingUntil - Date.now()) / 1000));
      attemptsLog.push({
        provider: provider.name,
        reason: `Cooling down (${remainingSec}s remaining)`,
      });
      continue;
    }

    // 3. Proactive 90% quota check
    const quota = options.quotaConfigMap?.[provider.name];
    const { overQuota, reason } = await isProviderOverQuota(provider.name, quota);
    if (overQuota) {
      attemptsLog.push({
        provider: provider.name,
        reason: reason || 'Proactive quota cutoff (>90% consumed)',
      });
      continue;
    }

    // 4. Attempt execution
    const startTime = Date.now();
    const abortController = new AbortController();

    try {
      const result = await withTimeout(
        task(provider, abortController.signal),
        timeoutMs,
        `Timed out after ${timeoutMs}ms`
      );

      const latencyMs = Date.now() - startTime;
      console.log(
        `[AI Router] Service: ${service.toUpperCase()} | Provider: ${provider.name} | Status: SUCCESS | Latency: ${latencyMs}ms`
      );

      // Successfully processed: clear cooldown if any
      await clearProviderCooldown(provider.name);

      // Record default request count
      await recordProviderUsage(provider.name, { requests: 1 });

      return {
        result,
        provider,
        latencyMs,
      };
    } catch (err: unknown) {
      const latencyMs = Date.now() - startTime;
      const errorMsg = err instanceof Error ? err.message : String(err);

      // Determine cooldown period
      const retryAfterSeconds = parseRetryAfter(err);
      let cooldownSeconds = retryAfterSeconds || AI_CONFIG.cooldown.initialSeconds;

      // Exponential backoff doubling if repeated
      if (!retryAfterSeconds) {
        const prevCooldown = await getProviderCooldown(provider.name);
        const failCount = prevCooldown ? prevCooldown.failCount + 1 : 1;
        cooldownSeconds = Math.min(
          AI_CONFIG.cooldown.maxSeconds,
          AI_CONFIG.cooldown.initialSeconds * Math.pow(AI_CONFIG.cooldown.multiplier, failCount - 1)
        );
      }

      await setProviderCooldown(provider.name, cooldownSeconds, errorMsg);

      console.warn(
        `[AI Router] Service: ${service.toUpperCase()} | Provider: ${provider.name} | Status: FAILED | Latency: ${latencyMs}ms | Cooling: ${cooldownSeconds}s | Error: ${errorMsg}`
      );

      attemptsLog.push({
        provider: provider.name,
        reason: errorMsg,
      });

      // Try next provider
      continue;
    }
  }

  // If loop completes without return, all providers failed
  throw new AllProvidersFailedError(service, attemptsLog);
}
