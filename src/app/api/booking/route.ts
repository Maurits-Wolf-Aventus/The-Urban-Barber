import { barbers, business, NO_PREFERENCE, services } from "@/config/site";
import { formatDuration } from "@/lib/format";
import { formatLongDate, zonedNow } from "@/lib/schedule";
import { deliver, isDeliveryConfigured } from "@/lib/server/delivery";
import {
  isBot,
  jsonError,
  previousResult,
  readGuardedJson,
  rememberResult,
  submissionId,
} from "@/lib/server/http";
import { createBooking, fetchAvailability, isLiveSchedulingEnabled } from "@/lib/server/scheduling";
import { hasErrors, normalizePhone, sanitizeBooking, validateBooking } from "@/lib/validation";

const CALL_US = `Bel ons gerust op ${business.phoneDisplay}.`;

export async function POST(request: Request) {
  const parsed = await readGuardedJson(request, { name: "booking", limit: 6, windowMs: 10 * 60_000 });
  if ("response" in parsed) return parsed.response;
  const { body } = parsed;

  if (isBot(body)) return jsonError(400, `Die aanvraag kunnen we niet aannemen. ${CALL_US}`);

  const id = submissionId(body);
  const earlier = previousResult(id);
  if (earlier) return Response.json(earlier);

  const input = sanitizeBooking(body);
  const errors = validateBooking(input, zonedNow());
  if (hasErrors(errors)) {
    return jsonError(422, "Kijk even naar de rode velden.", { fieldErrors: errors });
  }

  const service = services.find((s) => s.id === input.serviceId)!;
  const barber = barbers.find((b) => b.id === input.barberId);
  const barberLabel = input.barberId === NO_PREFERENCE ? "Geen voorkeur" : barber!.name;
  const phone = normalizePhone(input.phone);
  const live = isLiveSchedulingEnabled();

  if (!live && !isDeliveryConfigured()) {
    console.error("[booking] Geen bezorgkanaal geconfigureerd; aanvraag niet verwerkt.");
    return jsonError(503, `Online aanvragen doet het nu even niet. ${CALL_US}`, {
      code: "not_configured",
    });
  }

  let reference: string | undefined;
  if (live) {
    const slotTaken = () =>
      jsonError(409, "Die tijd is net weg. Kies een andere.", { code: "slot_taken" });
    try {
      const open = await fetchAvailability(input.date, barber?.id ?? "any", service.durationMinutes);
      if (!open.includes(input.time)) return slotTaken();

      const created = await createBooking({
        serviceId: service.id,
        serviceName: service.name,
        durationMinutes: service.durationMinutes,
        barber: barber?.id ?? "any",
        date: input.date,
        time: input.time,
        timeZone: business.timeZone,
        customer: { name: input.name, email: input.email, phone, note: input.note },
      });
      if (created.status === "conflict") return slotTaken();
      reference = created.reference;
    } catch (error) {
      console.error("[booking] agendasysteem", error);
      return jsonError(502, `Vastzetten in de agenda lukte niet. Probeer het later nog eens. ${CALL_US}`);
    }
  }

  const when = `${formatLongDate(input.date)} om ${input.time}`;
  const notification = {
    kind: "booking" as const,
    subject: `${live ? "Nieuwe afspraak" : "Afspraakaanvraag"}: ${service.name}, ${when}`,
    fields: [
      ["Type", live ? "Bevestigde afspraak (agenda)" : "Aanvraag, nog bevestigen"],
      ["Behandeling", `${service.name} (${formatDuration(service.durationMinutes)})`],
      ["Barbier", barberLabel],
      ["Datum en tijd", when],
      ["Naam", input.name],
      ["E-mail", input.email],
      ["Telefoon", phone],
      ["Opmerking", input.note || "-"],
      ...(reference ? [["Referentie", reference]] : []),
    ] as [string, string][],
    replyTo: { name: input.name, email: input.email },
    data: {
      mode: live ? "live" : "request",
      reference,
      service: { id: service.id, name: service.name, durationMinutes: service.durationMinutes },
      barber: barber ? { id: barber.id, name: barber.name } : null,
      date: input.date,
      time: input.time,
      timeZone: business.timeZone,
      customer: { name: input.name, email: input.email, phone, note: input.note },
    },
  };

  try {
    await deliver(notification);
  } catch (error) {
    if (!live) {
      console.error("[booking] bezorging mislukt", error);
      return jsonError(502, `De aanvraag is niet aangekomen. Probeer het later nog eens. ${CALL_US}`);
    }
    // agenda heeft hem al, de mail naar de zaak mag dan mislukken
    console.error("[booking] melding aan de zaak mislukt (afspraak staat wel in de agenda)", error);
  }

  const result = { ok: true, mode: live ? "live" : "request" };
  rememberResult(id, result);
  return Response.json(result);
}
