import { barbers, NO_PREFERENCE, services } from "@/config/site";
import { checkAppointmentTime, type ZonedNow } from "@/lib/schedule";

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function validateName(value: string): string | undefined {
  if (!value) return "Vul je naam in.";
  if (value.length < 2) return "Die naam is wel heel kort.";
  if (value.length > 80) return "Die naam is te lang voor het veld.";
}

export function validateEmail(value: string): string | undefined {
  if (!value) return "Vul je e-mail in.";
  if (value.length > 120 || !EMAIL_RE.test(value)) return "Dat e-mailadres klopt niet.";
}

export function normalizePhone(value: string): string {
  return value.replace(/[\s\-().]/g, "");
}

export function validatePhone(value: string): string | undefined {
  if (!value) return "Vul je nummer in.";
  const digits = normalizePhone(value);
  const dutch = /^0\d{9}$/.test(digits);
  const international = /^(\+|00)[1-9]\d{7,13}$/.test(digits);
  if (!dutch && !international) return "Dat nummer klopt niet. Bijvoorbeeld 06 12345678.";
}

export type BookingField = "serviceId" | "barberId" | "date" | "time" | "name" | "email" | "phone" | "note";

export type BookingInput = Record<BookingField, string>;

export const BOOKING_NOTE_MAX = 500;

export function sanitizeBooking(raw: Record<string, unknown>): BookingInput {
  return {
    serviceId: clean(raw.serviceId, 60),
    barberId: clean(raw.barberId, 60),
    date: clean(raw.date, 10),
    time: clean(raw.time, 5),
    name: clean(raw.name, 120),
    email: clean(raw.email, 160),
    phone: clean(raw.phone, 40),
    note: clean(raw.note, BOOKING_NOTE_MAX + 50),
  };
}

export function validateBookingSelection(
  input: Pick<BookingInput, "serviceId" | "barberId" | "date" | "time">,
  now: ZonedNow,
): FieldErrors<BookingField> {
  const errors: FieldErrors<BookingField> = {};
  const service = services.find((s) => s.id === input.serviceId);
  if (!service) errors.serviceId = "Kies eerst een behandeling.";
  if (input.barberId !== NO_PREFERENCE && !barbers.some((b) => b.id === input.barberId)) {
    errors.barberId = "Kies iemand, of 'geen voorkeur'.";
  }
  if (!input.date) errors.date = "Kies een dag.";
  else if (service) {
    const problem = checkAppointmentTime(input.date, input.time, service.durationMinutes, now);
    if (problem) errors[problem.field] = problem.message;
  }
  return errors;
}

export function validateBookingContact(
  input: Pick<BookingInput, "name" | "email" | "phone" | "note">,
): FieldErrors<BookingField> {
  const errors: FieldErrors<BookingField> = {};
  const name = validateName(input.name);
  const email = validateEmail(input.email);
  const phone = validatePhone(input.phone);
  if (name) errors.name = name;
  if (email) errors.email = email;
  if (phone) errors.phone = phone;
  if (input.note.length > BOOKING_NOTE_MAX) {
    errors.note = `Houd de opmerking onder de ${BOOKING_NOTE_MAX} tekens.`;
  }
  return errors;
}

export function validateBooking(input: BookingInput, now: ZonedNow): FieldErrors<BookingField> {
  return { ...validateBookingSelection(input, now), ...validateBookingContact(input) };
}

export type ContactField = "name" | "email" | "subject" | "message";
export type ContactInput = Record<ContactField, string>;

export const CONTACT_MESSAGE_MAX = 2000;

export function sanitizeContact(raw: Record<string, unknown>): ContactInput {
  return {
    name: clean(raw.name, 120),
    email: clean(raw.email, 160),
    subject: clean(raw.subject, 160),
    message: clean(raw.message, CONTACT_MESSAGE_MAX + 50),
  };
}

export function validateContact(input: ContactInput): FieldErrors<ContactField> {
  const errors: FieldErrors<ContactField> = {};
  const name = validateName(input.name);
  const email = validateEmail(input.email);
  if (name) errors.name = name;
  if (email) errors.email = email;
  if (!input.subject) errors.subject = "Zet er een onderwerp bij.";
  else if (input.subject.length > 120) errors.subject = "Dat onderwerp is te lang.";
  if (!input.message) errors.message = "Schrijf even wat je wilt vragen.";
  else if (input.message.length < 10) errors.message = "Iets langer graag, een paar woorden is te weinig.";
  else if (input.message.length > CONTACT_MESSAGE_MAX) {
    errors.message = `Houd het onder de ${CONTACT_MESSAGE_MAX} tekens.`;
  }
  return errors;
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}
