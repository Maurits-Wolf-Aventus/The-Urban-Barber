import {
  bookingSettings,
  business,
  openingHours,
  type DayHours,
  type Weekday,
} from "@/config/site";

// datum als 2026-12-02, altijd Amsterdam
export type ISODate = string;

export type ZonedNow = { date: ISODate; minutes: number };

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function zonedNow(now: Date = new Date()): ZonedNow {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: business.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

function toUTCDate(iso: ISODate): Date | null {
  const match = ISO_DATE_RE.exec(iso);
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return date;
}

export function isValidISODate(iso: string): boolean {
  return toUTCDate(iso) !== null;
}

function fromUTCDate(date: Date): ISODate {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: ISODate, days: number): ISODate {
  const date = toUTCDate(iso);
  if (!date) throw new Error(`Ongeldige datum: ${iso}`);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUTCDate(date);
}

export function diffDays(from: ISODate, to: ISODate): number {
  const a = toUTCDate(from);
  const b = toUTCDate(to);
  if (!a || !b) return NaN;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function weekdayOf(iso: ISODate): Weekday {
  const date = toUTCDate(iso);
  if (!date) throw new Error(`Ongeldige datum: ${iso}`);
  return date.getUTCDay() as Weekday;
}

export function hoursFor(iso: ISODate): DayHours {
  return openingHours[weekdayOf(iso)];
}

export function timeToMinutes(time: string): number {
  const match = TIME_RE.exec(time);
  if (!match) return NaN;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function lastBookableDate(now: ZonedNow): ISODate {
  return addDays(now.date, bookingSettings.maxDaysAhead);
}

// starttijden waar de behandeling nog voor sluitingstijd klaar is
export function slotsForDate(iso: ISODate, durationMinutes: number, now: ZonedNow): string[] {
  if (!isValidISODate(iso)) return [];
  const offset = diffDays(now.date, iso);
  if (offset < 0 || offset > bookingSettings.maxDaysAhead) return [];

  const hours = hoursFor(iso);
  if (!hours) return [];

  const open = timeToMinutes(hours.open);
  const lastStart = timeToMinutes(hours.close) - durationMinutes;
  const earliest = offset === 0 ? now.minutes + bookingSettings.minLeadMinutes : -Infinity;

  const slots: string[] = [];
  for (let t = open; t <= lastStart; t += bookingSettings.slotIntervalMinutes) {
    if (t >= earliest) slots.push(minutesToTime(t));
  }
  return slots;
}

export function isBookableDate(iso: ISODate, durationMinutes: number, now: ZonedNow): boolean {
  return slotsForDate(iso, durationMinutes, now).length > 0;
}

export type AppointmentProblem = { field: "date" | "time"; message: string };

export function checkAppointmentTime(
  iso: string,
  time: string,
  durationMinutes: number,
  now: ZonedNow,
): AppointmentProblem | null {
  const dateProblem = (message: string): AppointmentProblem => ({ field: "date", message });
  if (!isValidISODate(iso)) return dateProblem("Die datum klopt niet.");
  if (diffDays(now.date, iso) < 0) return dateProblem("Die dag is al geweest.");
  if (diffDays(now.date, iso) > bookingSettings.maxDaysAhead) {
    return dateProblem(`Verder dan ${bookingSettings.maxDaysAhead} dagen vooruit kan niet.`);
  }
  if (!hoursFor(iso)) return dateProblem("Die dag zijn we dicht.");
  if (!TIME_RE.test(time)) return { field: "time", message: "Kies een tijd." };
  if (!slotsForDate(iso, durationMinutes, now).includes(time)) {
    return {
      field: "time",
      message: "Die tijd valt buiten openingstijd, of hij is al te laat om nog te kiezen.",
    };
  }
  return null;
}

const DAY_NAMES = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];

export function formatLongDate(iso: ISODate): string {
  const date = toUTCDate(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatMonthTitle(iso: ISODate): string {
  const date = toUTCDate(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat("nl-NL", { timeZone: "UTC", month: "long", year: "numeric" }).format(date);
}

// maandag eerst, aaneengesloten dagen op een regel
export function openingSummary(): { days: string; hours: string }[] {
  const order: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
  const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const groups: { from: Weekday; to: Weekday; hours: DayHours }[] = [];

  for (const day of order) {
    const hours = openingHours[day];
    const last = groups.at(-1);
    const same =
      last &&
      ((last.hours === null && hours === null) ||
        (last.hours && hours && last.hours.open === hours.open && last.hours.close === hours.close));
    if (last && same) last.to = day;
    else groups.push({ from: day, to: day, hours });
  }

  const open = groups
    .filter((g) => g.hours)
    .map((g) => ({
      days:
        g.from === g.to
          ? capitalize(DAY_NAMES[g.from])
          : `${capitalize(DAY_NAMES[g.from])} t/m ${DAY_NAMES[g.to]}`,
      hours: `${g.hours!.open}–${g.hours!.close}`,
    }));

  const closedDays = order.filter((d) => openingHours[d] === null).map((d) => DAY_NAMES[d]);
  if (closedDays.length) {
    const list =
      closedDays.length === 1
        ? closedDays[0]
        : `${closedDays.slice(0, -1).join(", ")} en ${closedDays.at(-1)}`;
    open.push({ days: capitalize(list), hours: "Gesloten" });
  }
  return open;
}

export function weekTable(): { day: string; hours: string }[] {
  const order: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
  return order.map((d) => {
    const h = openingHours[d];
    return {
      day: DAY_NAMES[d].charAt(0).toUpperCase() + DAY_NAMES[d].slice(1),
      hours: h ? `${h.open}–${h.close}` : "Gesloten",
    };
  });
}
