/**
 * Best-effort daily limit per IP, held in memory. Each server instance counts
 * separately and forgets on restart, so this slows casual abuse only. The spend
 * cap on the xAI account is the real ceiling.
 */
const hits = new Map();
const MAX_KEYS = 10_000;

export function rateLimit(request, bucket) {
  const limit = Number(process.env.RATE_LIMIT_PER_DAY) || 10;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const key = `${day}:${bucket}:${ip}`;

  if (hits.size > MAX_KEYS) hits.clear();
  const count = (hits.get(key) || 0) + 1;
  hits.set(key, count);
  return count <= limit;
}
