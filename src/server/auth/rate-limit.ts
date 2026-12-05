/**
 * Simple in-memory fixed-window limiter for login attempts.
 * Per process only: if the app ever runs as several instances, move this
 * to a shared store (e.g. Redis or a database table).
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; resetAt: number }>();

export function isRateLimited(key: string, now = Date.now()): boolean {
  const entry = attempts.get(key);
  return !!entry && entry.resetAt > now && entry.count >= MAX_ATTEMPTS;
}

export function recordFailure(key: string, now = Date.now()) {
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  else entry.count++;
  if (attempts.size > 10_000) {
    for (const [k, v] of attempts) if (v.resetAt <= now) attempts.delete(k);
  }
}

export function clearFailures(key: string) {
  attempts.delete(key);
}
