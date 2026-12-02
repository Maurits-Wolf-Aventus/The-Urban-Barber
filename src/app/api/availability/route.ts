import { connection, type NextRequest } from "next/server";

import { barbers, NO_PREFERENCE, services } from "@/config/site";
import { isValidISODate, slotsForDate, zonedNow } from "@/lib/schedule";
import { jsonError } from "@/lib/server/http";
import { fetchAvailability, isLiveSchedulingEnabled } from "@/lib/server/scheduling";

export async function GET(request: NextRequest) {
  await connection();
  const params = request.nextUrl.searchParams;
  if (!isLiveSchedulingEnabled()) {
    return jsonError(404, "De agenda staat niet aan.");
  }

  const date = params.get("date") ?? "";
  const service = services.find((s) => s.id === params.get("service"));
  const barberId = params.get("barber") ?? NO_PREFERENCE;
  if (!service || !isValidISODate(date)) return jsonError(400, "Die aanvraag klopt niet.");
  if (barberId !== NO_PREFERENCE && !barbers.some((b) => b.id === barberId)) {
    return jsonError(400, "Die barbier staat niet in de lijst.");
  }

  const allowed = slotsForDate(date, service.durationMinutes, zonedNow());
  if (!allowed.length) {
    return Response.json({ slots: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const provided = await fetchAvailability(
      date,
      barberId === NO_PREFERENCE ? "any" : barberId,
      service.durationMinutes,
    );
    const slots = allowed.filter((slot) => provided.includes(slot));
    return Response.json({ slots }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[availability]", error);
    return jsonError(502, "Tijden ophalen lukte niet. Probeer het zo nog eens.");
  }
}
