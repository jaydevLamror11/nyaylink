import { Redis } from '@upstash/redis';

export interface ProviderCooldownState {
  coolingUntil: number; // Unix timestamp in ms
  failCount: number;
  reason?: string;
}

export interface ProviderUsageStats {
  requests: number;
  tokens: number;
  audioSeconds: number;
  characters: number;
}

// In-memory fallback stores
declare global {
  // eslint-disable-next-line no-var
  var __nyaylink_memory_cooldowns: Map<string, ProviderCooldownState> | undefined;
  // eslint-disable-next-line no-var
  var __nyaylink_memory_usage: Map<string, ProviderUsageStats> | undefined;
  // eslint-disable-next-line no-var
  var __nyaylink_memory_ratelimits: Map<string, number> | undefined;
  // eslint-disable-next-line no-var
  var __nyaylink_memory_sticky: Map<string, string> | undefined;
}

if (!globalThis.__nyaylink_memory_cooldowns) {
  globalThis.__nyaylink_memory_cooldowns = new Map();
}
if (!globalThis.__nyaylink_memory_usage) {
  globalThis.__nyaylink_memory_usage = new Map();
}
if (!globalThis.__nyaylink_memory_ratelimits) {
  globalThis.__nyaylink_memory_ratelimits = new Map();
}
if (!globalThis.__nyaylink_memory_sticky) {
  globalThis.__nyaylink_memory_sticky = new Map();
}

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    try {
      return new Redis({ url, token });
    } catch (e) {
      console.warn('[AI Storage] Failed to initialize Upstash Redis, falling back to in-memory:', e);
      return null;
    }
  }
  return null;
}

function getTodayKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
}

function getMonthKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export async function getProviderCooldown(providerName: string): Promise<ProviderCooldownState | null> {
  const redis = getRedisClient();
  const key = `cooldown:${providerName}`;
  const now = Date.now();

  if (redis) {
    try {
      const data = await redis.get<ProviderCooldownState>(key);
      if (data && data.coolingUntil > now) {
        return data;
      }
      return null;
    } catch {
      // fallback to memory
    }
  }

  const memory = globalThis.__nyaylink_memory_cooldowns!.get(key);
  if (memory && memory.coolingUntil > now) {
    return memory;
  }
  return null;
}

export async function setProviderCooldown(
  providerName: string,
  durationSeconds: number,
  reason?: string
): Promise<ProviderCooldownState> {
  const key = `cooldown:${providerName}`;
  const prev = (await getProviderCooldown(providerName)) || { failCount: 0, coolingUntil: 0 };
  const failCount = prev.failCount + 1;
  const coolingUntil = Date.now() + durationSeconds * 1000;
  const state: ProviderCooldownState = { coolingUntil, failCount, reason };

  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.set(key, state, { ex: Math.max(durationSeconds, 60) });
      return state;
    } catch {
      // fallback to memory
    }
  }

  globalThis.__nyaylink_memory_cooldowns!.set(key, state);
  return state;
}

export async function clearProviderCooldown(providerName: string): Promise<void> {
  const key = `cooldown:${providerName}`;
  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.del(key);
    } catch {
      // ignore
    }
  }
  globalThis.__nyaylink_memory_cooldowns!.delete(key);
}

export async function recordProviderUsage(
  providerName: string,
  usage: Partial<ProviderUsageStats>
): Promise<void> {
  const today = getTodayKey();
  const dayKey = `usage:day:${providerName}:${today}`;
  const monthKey = `usage:month:${providerName}:${getMonthKey()}`;

  const incRequests = usage.requests || 0;
  const incTokens = usage.tokens || 0;
  const incAudioSeconds = usage.audioSeconds || 0;
  const incCharacters = usage.characters || 0;

  const redis = getRedisClient();
  if (redis) {
    try {
      const p = redis.pipeline();
      if (incRequests) p.hincrby(dayKey, 'requests', incRequests);
      if (incTokens) p.hincrby(dayKey, 'tokens', incTokens);
      if (incAudioSeconds) p.hincrby(dayKey, 'audioSeconds', incAudioSeconds);
      if (incCharacters) {
        p.hincrby(dayKey, 'characters', incCharacters);
        p.hincrby(monthKey, 'characters', incCharacters);
      }
      p.expire(dayKey, 86400 * 2);
      p.expire(monthKey, 86400 * 35);
      await p.exec();
      return;
    } catch {
      // fallback to memory
    }
  }

  // Memory store
  const existing = globalThis.__nyaylink_memory_usage!.get(dayKey) || {
    requests: 0,
    tokens: 0,
    audioSeconds: 0,
    characters: 0,
  };

  existing.requests += incRequests;
  existing.tokens += incTokens;
  existing.audioSeconds += incAudioSeconds;
  existing.characters += incCharacters;
  globalThis.__nyaylink_memory_usage!.set(dayKey, existing);
}

export async function getProviderUsage(providerName: string): Promise<ProviderUsageStats> {
  const today = getTodayKey();
  const dayKey = `usage:day:${providerName}:${today}`;

  const redis = getRedisClient();
  if (redis) {
    try {
      const data = await redis.hgetall<Record<string, number>>(dayKey);
      if (data) {
        return {
          requests: Number(data.requests || 0),
          tokens: Number(data.tokens || 0),
          audioSeconds: Number(data.audioSeconds || 0),
          characters: Number(data.characters || 0),
        };
      }
    } catch {
      // fallback to memory
    }
  }

  return (
    globalThis.__nyaylink_memory_usage!.get(dayKey) || {
      requests: 0,
      tokens: 0,
      audioSeconds: 0,
      characters: 0,
    }
  );
}

// Conversation stickiness
export async function getStickyProvider(sessionId: string): Promise<string | null> {
  if (!sessionId) return null;
  const key = `sticky:${sessionId}`;
  const redis = getRedisClient();
  if (redis) {
    try {
      return await redis.get<string>(key);
    } catch {
      // fallback to memory
    }
  }
  return globalThis.__nyaylink_memory_sticky!.get(key) || null;
}

export async function setStickyProvider(sessionId: string, providerName: string): Promise<void> {
  if (!sessionId) return;
  const key = `sticky:${sessionId}`;
  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.set(key, providerName, { ex: 3600 * 4 }); // 4 hours stickiness
      return;
    } catch {
      // fallback to memory
    }
  }
  globalThis.__nyaylink_memory_sticky!.set(key, providerName);
}

// Hourly Rate Limiter (Session ID + IP)
export async function checkRateLimit(
  service: 'chat' | 'stt' | 'tts',
  identifier: string,
  limitPerHour: number
): Promise<{ allowed: boolean; remaining: number; resetInSeconds: number }> {
  const now = new Date();
  const hourKey = `${now.getUTCFullYear()}-${now.getUTCMonth()}-${now.getUTCDate()}:${now.getUTCHours()}`;
  const key = `ratelimit:${service}:${identifier}:${hourKey}`;

  // Next hour reset calculation
  const nextHour = new Date(now);
  nextHour.setUTCMinutes(60, 0, 0);
  const resetInSeconds = Math.max(1, Math.floor((nextHour.getTime() - now.getTime()) / 1000));

  const redis = getRedisClient();
  if (redis) {
    try {
      const current = await redis.incr(key);
      if (current === 1) {
        await redis.expire(key, 3600);
      }
      const allowed = current <= limitPerHour;
      return {
        allowed,
        remaining: Math.max(0, limitPerHour - current),
        resetInSeconds,
      };
    } catch {
      // fallback to memory
    }
  }

  // Memory fallback
  const current = (globalThis.__nyaylink_memory_ratelimits!.get(key) || 0) + 1;
  globalThis.__nyaylink_memory_ratelimits!.set(key, current);
  const allowed = current <= limitPerHour;

  return {
    allowed,
    remaining: Math.max(0, limitPerHour - current),
    resetInSeconds,
  };
}
