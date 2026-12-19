// Small in-memory limiter (one Node process). Keys are not trusted for identity, only for throttling.

export function createLimiter({ max, windowMs, blockMs = windowMs }) {
  const hits = new Map();   // key -> timestamps
  const blocked = new Map(); // key -> unblock time
  const sweep = () => {
    const now = Date.now();
    for (const [k, t] of blocked) if (t <= now) blocked.delete(k);
    for (const [k, list] of hits) if (!list.some((t) => now - t < windowMs)) hits.delete(k);
  };
  return {
    isBlocked(key) {
      const until = blocked.get(key);
      return !!until && until > Date.now();
    },
    // Records one event; returns true if the key is now blocked.
    hit(key) {
      const now = Date.now();
      if (hits.size > 10000) sweep();
      const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
      list.push(now);
      hits.set(key, list);
      if (list.length >= max) { blocked.set(key, now + blockMs); return true; }
      return false;
    },
    reset(key) { hits.delete(key); blocked.delete(key); },
  };
}

// The hosting proxy appends the real client address as the LAST X-Forwarded-For entry;
// earlier entries are whatever the client sent and can be forged.
export function clientIp(request) {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const parts = xff.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return request.headers.get('x-real-ip') || 'unknown';
}
