import { business } from "@/config/site";
import { deliver, isDeliveryConfigured } from "@/lib/server/delivery";
import {
  isBot,
  jsonError,
  previousResult,
  readGuardedJson,
  rememberResult,
  submissionId,
} from "@/lib/server/http";
import { hasErrors, sanitizeContact, validateContact } from "@/lib/validation";

const CALL_US = `Bel ons gerust op ${business.phoneDisplay}.`;

export async function POST(request: Request) {
  const parsed = await readGuardedJson(request, { name: "contact", limit: 5, windowMs: 10 * 60_000 });
  if ("response" in parsed) return parsed.response;
  const { body } = parsed;

  if (isBot(body)) return jsonError(400, `Dat bericht kunnen we niet aannemen. ${CALL_US}`);

  const id = submissionId(body);
  const earlier = previousResult(id);
  if (earlier) return Response.json(earlier);

  const input = sanitizeContact(body);
  const errors = validateContact(input);
  if (hasErrors(errors)) {
    return jsonError(422, "Kijk even naar de rode velden.", { fieldErrors: errors });
  }

  if (!isDeliveryConfigured()) {
    console.error("[contact] Geen bezorgkanaal geconfigureerd; bericht niet verwerkt.");
    return jsonError(503, `Het formulier doet het nu even niet. ${CALL_US}`, {
      code: "not_configured",
    });
  }

  try {
    await deliver({
      kind: "contact",
      subject: `Contactformulier: ${input.subject}`,
      fields: [
        ["Naam", input.name],
        ["E-mail", input.email],
        ["Onderwerp", input.subject],
        ["Bericht", input.message],
      ],
      replyTo: { name: input.name, email: input.email },
      data: input,
    });
  } catch (error) {
    console.error("[contact] bezorging mislukt", error);
    return jsonError(502, `Je bericht is niet aangekomen. Probeer het later nog eens. ${CALL_US}`);
  }

  const result = { ok: true };
  rememberResult(id, result);
  return Response.json(result);
}
