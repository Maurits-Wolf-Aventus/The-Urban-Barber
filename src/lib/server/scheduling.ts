// geen SCHEDULING_API_URL = aanvraag, de zaak bevestigt zelf
// met url: GET /availability?date&barber&duration -> { slots }
// POST /bookings -> 201 of 409 als de tijd weg is

export type BookingRecord = {
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  barber: string; // id, of "any"
  date: string;
  time: string;
  timeZone: string;
  customer: { name: string; email: string; phone: string; note: string };
};

export type CreateResult = { status: "created"; reference?: string } | { status: "conflict" };

export class SchedulingError extends Error {}

function config() {
  const url = process.env.SCHEDULING_API_URL;
  if (!url) return null;
  return { url: url.replace(/\/+$/, ""), key: process.env.SCHEDULING_API_KEY };
}

export function isLiveSchedulingEnabled(): boolean {
  return config() !== null;
}

function headers(key: string | undefined): Record<string, string> {
  const result: Record<string, string> = { Accept: "application/json" };
  if (key) result.Authorization = `Bearer ${key}`;
  return result;
}

export async function fetchAvailability(
  date: string,
  barber: string,
  durationMinutes: number,
): Promise<string[]> {
  const cfg = config();
  if (!cfg) throw new SchedulingError("Agenda staat niet aan");
  const params = new URLSearchParams({ date, barber, duration: String(durationMinutes) });
  const response = await fetch(`${cfg.url}/availability?${params}`, {
    headers: headers(cfg.key),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new SchedulingError(`Beschikbaarheid: status ${response.status}`);
  const body = (await response.json()) as { slots?: unknown };
  if (!Array.isArray(body.slots)) throw new SchedulingError("Beschikbaarheid: ongeldig antwoord");
  return body.slots.filter((slot): slot is string => typeof slot === "string");
}

export async function createBooking(record: BookingRecord): Promise<CreateResult> {
  const cfg = config();
  if (!cfg) throw new SchedulingError("Agenda staat niet aan");
  const response = await fetch(`${cfg.url}/bookings`, {
    method: "POST",
    headers: { ...headers(cfg.key), "Content-Type": "application/json" },
    body: JSON.stringify(record),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 409) return { status: "conflict" };
  if (!response.ok) throw new SchedulingError(`Boeken: status ${response.status}`);
  const body = (await response.json().catch(() => ({}))) as { reference?: unknown };
  return {
    status: "created",
    reference: typeof body.reference === "string" ? body.reference : undefined,
  };
}
