/**
 * API Cache Utility
 *
 * Two-layer cache to avoid 429 rate-limit errors:
 * 1. In-memory dedup — same request already in flight? Reuse the promise.
 * 2. localStorage cache — serve cached response with TTL when backend returns 429.
 */

const CACHE_PREFIX = "sentinelr_cache_";
const DEFAULT_TTL_MS = 30_000; // 30 seconds
const STALE_TTL_MS = 120_000; // 2 minutes — use stale cache when 429

// In-memory store for deduplicating in-flight requests
const inFlight = new Map();
let cacheGeneration = 0;

function buildKey(endpoint, options = {}) {
  const body = options.body ? `|${options.body}` : "";
  return `${options.method || "GET"}:${endpoint}${body}`;
}

function getCache(key) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (Date.now() - entry.timestamp > STALE_TTL_MS) {
      localStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    return entry;
  } catch {
    return null;
  }
}

function setCache(key, data) {
  try {
    localStorage.setItem(
      CACHE_PREFIX + key,
      JSON.stringify({ data, timestamp: Date.now() })
    );
  } catch {
    // localStorage full — clear old entries
    clearExpiredCache();
  }
}

function clearExpiredCache() {
  try {
    const now = Date.now();
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(CACHE_PREFIX)) {
        try {
          const entry = JSON.parse(localStorage.getItem(key));
          if (now - entry.timestamp > STALE_TTL_MS) {
            keysToRemove.push(key);
          }
        } catch { /* skip corrupt entries */ }
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch { /* ignore */ }
}

/**
 * Wraps a fetch call with caching and deduplication.
 *
 * @param {string} endpoint - API endpoint path
 * @param {object} options  - fetch options (method, body, headers, etc.)
 * @param {function} fetchFn - the actual fetch function to call
 * @returns {Promise<any>}
 */
export async function cachedFetch(endpoint, options, fetchFn) {
  const key = buildKey(endpoint, options);
  const requestGeneration = cacheGeneration;

  // 1. Dedup: if same request is already in flight, return the existing promise
  if (inFlight.has(key)) {
    return inFlight.get(key);
  }

  let promise;
  promise = (async () => {
    try {
      const data = await fetchFn();
      // Do not restore data from a request that a later mutation invalidated.
      if (requestGeneration === cacheGeneration) {
        setCache(key, data);
      }
      return data;
    } catch (err) {
      // On failure (including 429 after retries), try cache
      const cached = getCache(key);
      if (cached) {
        console.warn(`[apiCache] Serving stale cache for ${endpoint} (${Math.round((Date.now() - cached.timestamp) / 1000)}s old)`);
        return cached.data;
      }
      throw err;
    } finally {
      if (inFlight.get(key) === promise) {
        inFlight.delete(key);
      }
    }
  })();

  inFlight.set(key, promise);
  return promise;
}

/**
 * Clear cached API reads after a successful mutation.
 * A generation guard prevents older in-flight GETs from repopulating stale data.
 */
export function invalidateApiCache() {
  cacheGeneration += 1;
  inFlight.clear();

  try {
    const keysToRemove = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith(CACHE_PREFIX)) keysToRemove.push(key);
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
  } catch {
    // localStorage can be unavailable in SSR or privacy-restricted contexts.
  }
}
