const MAX_BODY_BYTES = 10_000;

export function jsonError(status: number, error: string, extra: Record<string, unknown> = {}) {
  return Response.json({ ok: false, error, ...extra }, { status });
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "onbekend";
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const allowed = new Set<string>();
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (host) allowed.add(host);
  if (process.env.SITE_URL) {
    try {
      allowed.add(new URL(process.env.SITE_URL).host);
    } catch {}
  }
  return allowed.has(originHost);
}

// per ip, alleen in dit proces. bij meerdere servers telt het per server.
const buckets = new Map<string, { count: number; resetAt: number }>();

function rateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 5_000) {
    for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  bucket.count += 1;
  return bucket.count > limit;
}

type GuardOptions = { name: string; limit: number; windowMs: number };

export async function readGuardedJson(
  request: Request,
  { name, limit, windowMs }: GuardOptions,
): Promise<{ body: Record<string, unknown> } | { response: Response }> {
  if (!isSameOrigin(request)) {
    return { response: jsonError(403, "Dit verzoek mag niet.") };
  }
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return { response: jsonError(415, "Ongeldig verzoek.") };
  }
  if (rateLimited(`${name}:${clientIp(request)}`, limit, windowMs)) {
    return {
      response: jsonError(429, "Te veel keer achter elkaar. Wacht een paar minuten."),
    };
  }

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return { response: jsonError(413, "Dat is te lang om te versturen.") };
  try {
    const body: unknown = JSON.parse(text);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return { body: body as Record<string, unknown> };
  } catch {
    return { response: jsonError(400, "Ongeldig verzoek.") };
  }
}

// zelfde formulier twee keer klikken mag niet twee mails worden
const processed = new Map<string, { expiresAt: number; result: Record<string, unknown> }>();
const SUBMISSION_ID_RE = /^[a-zA-Z0-9-]{8,64}$/;

export function submissionId(body: Record<string, unknown>): string | null {
  const id = body.submissionId;
  return typeof id === "string" && SUBMISSION_ID_RE.test(id) ? id : null;
}

export function previousResult(id: string | null): Record<string, unknown> | null {
  if (!id) return null;
  const entry = processed.get(id);
  if (!entry || entry.expiresAt < Date.now()) return null;
  return entry.result;
}

export function rememberResult(id: string | null, result: Record<string, unknown>) {
  if (!id) return;
  const now = Date.now();
  if (processed.size > 2_000) {
    for (const [k, v] of processed) if (v.expiresAt < now) processed.delete(k);
  }
  processed.set(id, { expiresAt: now + 30 * 60_000, result });
}

// verborgen veld. mensen laten het leeg, bots vaak niet
export function isBot(body: Record<string, unknown>): boolean {
  return typeof body.website === "string" && body.website.trim() !== "";
}
