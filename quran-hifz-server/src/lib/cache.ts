import type { Request, Response, NextFunction } from 'express';

/**
 * In-memory read cache (per server instance; a cold start begins empty).
 * Entries live TTL_MS and are all dropped by clearCache(), which app.ts calls
 * after every successful write request. Each entry carries the generation it
 * started in, so a load already in flight during a write is never served
 * afterwards. Another Vercel instance may stay stale for up to the TTL.
 */
const TTL_MS = 2 * 60_000;
const MAX_ENTRIES = 200;
let gen = 0;
const store = new Map<string, { at: number; gen: number; value: unknown }>();

export function clearCache(): void {
  gen++;
  store.clear();
}

function fresh(key: string): { value: unknown } | undefined {
  const hit = store.get(key);
  return hit && hit.gen === gen && Date.now() - hit.at < TTL_MS ? hit : undefined;
}

function put(key: string, value: unknown, startedGen: number): void {
  if (startedGen !== gen) return; // a write happened meanwhile
  const now = Date.now();
  for (const [k, e] of store) if (e.gen !== gen || now - e.at >= TTL_MS) store.delete(k);
  if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value!);
  store.set(key, { at: now, gen, value });
}

/** `load()` once per key per TTL; concurrent callers share the same promise. */
export function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = fresh(key);
  if (hit) return hit.value as Promise<T>;
  const value = load();
  put(key, value, gen);
  value.catch(() => { if (store.get(key)?.value === value) store.delete(key); });
  return value;
}

/**
 * Route middleware: replays a cached successful JSON body. Only for handlers
 * whose response depends on nothing but the URL and the supervisor's gender.
 */
export function cacheJson(req: Request, res: Response, next: NextFunction): void {
  // Same as supervisorGenderOf(req) — inlined to avoid a cache ↔ scope import cycle.
  const supervisorGender = req.user?.role === 'supervisor' ? (req.user.supervisorGender ?? '') : '';
  const key = `json:${supervisorGender}:${req.originalUrl}`;
  const hit = fresh(key);
  if (hit) { res.json(hit.value); return; }
  const startedGen = gen;
  const json = res.json.bind(res);
  res.json = (body: unknown) => {
    if (res.statusCode < 400) put(key, body, startedGen);
    return json(body);
  };
  next();
}
