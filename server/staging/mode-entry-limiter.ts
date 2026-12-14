interface AttemptKeys {
  identityKey: string;
  ipKey: string;
}

interface WindowState {
  startedAt: number;
  count: number;
}

const WINDOW_MS = 60_000;
const IDENTITY_LIMIT = 5;
const IP_LIMIT = 20;
const identityWindows = new Map<string, WindowState>();
const ipWindows = new Map<string, WindowState>();
let lastSweep = 0;

function currentWindow(map: Map<string, WindowState>, key: string, now: number): WindowState | undefined {
  const current = map.get(key);
  return current && now - current.startedAt < WINDOW_MS ? current : undefined;
}

function canConsume(map: Map<string, WindowState>, key: string, limit: number, now: number): boolean {
  return Boolean(key) && (currentWindow(map, key, now)?.count ?? 0) < limit;
}

function recordAttempt(map: Map<string, WindowState>, key: string, now: number): void {
  const current = currentWindow(map, key, now);
  if (!current) map.set(key, { startedAt: now, count: 1 });
  else current.count += 1;
}

/** In-memory, per-process fixed-window limiter for the staging-only mode-entry route. */
export function consumeStagingModeAttempt(keys: AttemptKeys, now = Date.now()): boolean {
  if (!keys || typeof keys.identityKey !== "string" || typeof keys.ipKey !== "string") return false;
  if (!keys.identityKey || !keys.ipKey) return false;

  if (now - lastSweep >= WINDOW_MS) {
    for (const map of [identityWindows, ipWindows]) {
      for (const [key, state] of map) {
        if (now - state.startedAt >= WINDOW_MS) map.delete(key);
      }
    }
    lastSweep = now;
  }

  // Check both limits before mutating either counter, avoiding cross-key lockout.
  if (!canConsume(identityWindows, keys.identityKey, IDENTITY_LIMIT, now)
      || !canConsume(ipWindows, keys.ipKey, IP_LIMIT, now)) return false;
  recordAttempt(identityWindows, keys.identityKey, now);
  recordAttempt(ipWindows, keys.ipKey, now);
  return true;
}
