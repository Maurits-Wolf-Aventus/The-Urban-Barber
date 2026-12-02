"use client";

import Image from "next/image";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";

import { CheckIcon, ScissorsIcon } from "@/components/icons";
import { barbers, business, NO_PREFERENCE, services } from "@/config/site";
import { BOOK_EVENT, clearPendingBooking, takePendingBooking, type BookPreset } from "@/lib/booking-events";
import { formatDuration, formatPrice } from "@/lib/format";
import {
  formatLongDate,
  isBookableDate,
  lastBookableDate,
  slotsForDate,
  zonedNow,
  type ZonedNow,
} from "@/lib/schedule";
import { newSubmissionId, useSiteStatus } from "@/lib/use-site-status";
import {
  BOOKING_NOTE_MAX,
  hasErrors,
  validateBookingContact,
  validateBookingSelection,
  type BookingField,
  type BookingInput,
  type FieldErrors,
} from "@/lib/validation";

import { Calendar } from "./Calendar";
import styles from "./Booking.module.css";

type Step = 1 | 2 | 3 | 4;

const STEPS: { step: Step; label: string; title: string; fields: BookingField[] }[] = [
  { step: 1, label: "Behandeling", title: "Kies je behandeling", fields: ["serviceId"] },
  { step: 2, label: "Barbier", title: "Kies je barbier", fields: ["barberId"] },
  { step: 3, label: "Datum & tijd", title: "Kies datum en tijd", fields: ["date", "time"] },
  { step: 4, label: "Gegevens", title: "Je gegevens", fields: ["name", "email", "phone", "note"] },
];

const EMPTY: BookingInput = {
  serviceId: "",
  barberId: "",
  date: "",
  time: "",
  name: "",
  email: "",
  phone: "",
  note: "",
};

const CALL_US = `Bel ons gerust op ${business.phoneDisplay}.`;

type Submission =
  | { state: "idle" }
  | { state: "submitting" }
  | { state: "error"; message: string }
  | { state: "success"; mode: "live" | "request" };

// slots null = ophalen is mislukt
type SlotResult = { key: string; slots: string[] | null };

type FocusRequest = { target: "heading" | "success" | "invalid"; id: number } | null;

// tijd pas na hydratatie, anders klopt de kalender niet met de server html
let nowSnapshot: ZonedNow | null = null;
function readNow(): ZonedNow {
  const current = zonedNow();
  if (!nowSnapshot || nowSnapshot.date !== current.date || nowSnapshot.minutes !== current.minutes) {
    nowSnapshot = current;
  }
  return nowSnapshot;
}
function subscribeNow(onChange: () => void) {
  const timer = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(timer);
}

function pick(errors: FieldErrors<BookingField>, fields: BookingField[]): FieldErrors<BookingField> {
  return Object.fromEntries(
    Object.entries(errors).filter(([key]) => fields.includes(key as BookingField)),
  ) as FieldErrors<BookingField>;
}

function firstStepWithError(errors: FieldErrors<BookingField>): Step {
  return STEPS.find((s) => s.fields.some((f) => errors[f]))?.step ?? 4;
}

function firstIncompleteStep(values: BookingInput): Step {
  if (!values.serviceId) return 1;
  if (!values.barberId) return 2;
  if (!values.date || !values.time) return 3;
  return 4;
}

export function BookingForm() {
  const id = useId();
  const status = useSiteStatus();
  const live = status?.booking.mode === "live";
  const accepting = status?.booking.accepting ?? true;
  const now = useSyncExternalStore(subscribeNow, readNow, () => null);

  const [step, setStep] = useState<Step>(1);
  const [values, setValues] = useState<BookingInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<BookingField>>({});
  const [submission, setSubmission] = useState<Submission>({ state: "idle" });
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const [slotResult, setSlotResult] = useState<SlotResult>({ key: "", slots: null });
  const [slotReload, setSlotReload] = useState(0);
  const [focusRequest, setFocusRequest] = useState<FocusRequest>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const service = services.find((s) => s.id === values.serviceId);
  const barber = barbers.find((b) => b.id === values.barberId);

  const slotKey =
    live && step === 3 && values.date && values.serviceId
      ? [values.date, values.serviceId, values.barberId || NO_PREFERENCE].join("|")
      : null;
  const liveState = !slotKey
    ? "idle"
    : slotResult.key !== slotKey
      ? "loading"
      : slotResult.slots
        ? "ready"
        : "error";

  useEffect(() => {
    if (!slotKey) return;
    let active = true;
    const [date, serviceId, barberId] = slotKey.split("|");
    const params = new URLSearchParams({ date, service: serviceId, barber: barberId });
    fetch(`/api/availability?${params}`, { cache: "no-store" })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as { slots?: unknown } | null;
        if (!response.ok || !Array.isArray(body?.slots)) throw new Error();
        return body.slots.filter((s): s is string => typeof s === "string");
      })
      .then(
        (slots) => active && setSlotResult({ key: slotKey, slots }),
        () => active && setSlotResult({ key: slotKey, slots: null }),
      );
    return () => {
      active = false;
    };
  }, [slotKey, slotReload]);

  useEffect(() => {
    if (!focusRequest) return;
    if (focusRequest.target === "heading") headingRef.current?.focus();
    if (focusRequest.target === "success") successRef.current?.focus();
    if (focusRequest.target === "invalid") {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [focusRequest]);

  const requestFocus = (target: NonNullable<FocusRequest>["target"]) =>
    setFocusRequest((previous) => ({ target, id: (previous?.id ?? 0) + 1 }));

  function reloadSlots() {
    setSlotResult({ key: "", slots: null });
    setSlotReload((n) => n + 1);
  }

  function goTo(target: Step) {
    requestFocus("heading");
    setStep(target);
  }

  function withChange(prev: BookingInput, field: BookingField, value: string): BookingInput {
    const next = { ...prev, [field]: value };
    const nextService = services.find((s) => s.id === next.serviceId);

    if ((field === "serviceId" || field === "date") && next.date && nextService && now) {
      if (!isBookableDate(next.date, nextService.durationMinutes, now)) next.date = "";
      const slots = next.date ? slotsForDate(next.date, nextService.durationMinutes, now) : [];
      if (!slots.includes(next.time)) next.time = "";
    }
    if (live && (field === "serviceId" || field === "barberId" || field === "date")) next.time = "";
    return next;
  }

  function clearError(...fields: BookingField[]) {
    setErrors((current) => {
      if (!fields.some((f) => current[f])) return current;
      const copy = { ...current };
      for (const f of fields) delete copy[f];
      return copy;
    });
  }

  function update(field: BookingField, value: string) {
    const next = withChange(values, field, value);
    setValues(next);
    clearError(field, ...(field === "date" ? (["time"] as const) : []));
    if (submission.state === "error") setSubmission({ state: "idle" });
  }

  useEffect(() => {
    const onPreset = (event: Event) => {
      const preset = (event as CustomEvent<BookPreset>).detail ?? {};
      let next: BookingInput =
        submission.state === "success"
          ? { ...EMPTY, name: values.name, email: values.email, phone: values.phone }
          : values;
      if (preset.serviceId && services.some((s) => s.id === preset.serviceId)) {
        next = withChange(next, "serviceId", preset.serviceId);
      }
      if (preset.barberId && barbers.some((b) => b.id === preset.barberId)) {
        next = withChange(next, "barberId", preset.barberId);
      }
      setValues(next);
      setErrors({});
      setSubmission({ state: "idle" });
      setStep(preset.serviceId ? firstIncompleteStep(next) : 1);
      clearPendingBooking();
    };
    window.addEventListener(BOOK_EVENT, onPreset);
    return () => window.removeEventListener(BOOK_EVENT, onPreset);
  });

  useEffect(() => {
    const pending = takePendingBooking();
    if (pending) window.dispatchEvent(new CustomEvent<BookPreset>(BOOK_EVENT, { detail: pending }));
  }, []);

  function stepErrors(target: Step): FieldErrors<BookingField> {
    if (target === 4) return validateBookingContact(values);
    if (!now) return {};
    const found = pick(validateBookingSelection(values, now), STEPS[target - 1].fields);
    if (target === 3 && live && !found.time && values.time) {
      const available = liveState === "ready" && slotResult.slots?.includes(values.time);
      if (!available) found.time = "Die tijd is weg. Kies een andere.";
    }
    return found;
  }

  function validateOnBlur(field: "name" | "email" | "phone" | "note") {
    if (!values[field]) return;
    const message = validateBookingContact(values)[field];
    setErrors((current) => {
      if (current[field] === message) return current;
      const copy = { ...current };
      if (message) copy[field] = message;
      else delete copy[field];
      return copy;
    });
  }

  async function submit() {
    if (!now) return;
    const found = { ...validateBookingSelection(values, now), ...validateBookingContact(values) };
    if (hasErrors(found)) {
      setErrors(found);
      const target = firstStepWithError(found);
      if (target === 4) requestFocus("invalid");
      else goTo(target);
      return;
    }

    const sid = submissionId ?? newSubmissionId();
    setSubmissionId(sid);
    setSubmission({ state: "submitting" });
    try {
      const response = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, website: honeypot, submissionId: sid }),
      });
      const body = (await response.json().catch(() => null)) as {
        ok?: boolean;
        mode?: string;
        error?: string;
        code?: string;
        fieldErrors?: FieldErrors<BookingField>;
      } | null;

      if (response.ok && body?.ok) {
        setSubmissionId(null);
        requestFocus("success");
        setSubmission({ state: "success", mode: body.mode === "live" ? "live" : "request" });
        return;
      }
      if (response.status === 409 && body?.code === "slot_taken") {
        setSubmissionId(null);
        setValues({ ...values, time: "" });
        setErrors({ time: body.error });
        setSubmission({ state: "idle" });
        reloadSlots();
        goTo(3);
        return;
      }
      if (response.status === 422 && body?.fieldErrors) {
        setSubmissionId(null);
        setErrors(body.fieldErrors);
        setSubmission({ state: "error", message: body.error ?? "Kijk even naar de rode velden." });
        const target = firstStepWithError(body.fieldErrors);
        if (target === 4) requestFocus("invalid");
        else goTo(target);
        return;
      }
      setSubmission({
        state: "error",
        message: body?.error ?? `Versturen lukte niet. Probeer het nog een keer. ${CALL_US}`,
      });
    } catch {
      setSubmission({
        state: "error",
        message: `Geen verbinding. Check je internet en probeer het nog een keer. ${CALL_US}`,
      });
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submission.state === "submitting") return;
    if (step < 4) {
      const found = stepErrors(step);
      if (hasErrors(found)) {
        setErrors((current) => ({ ...current, ...found }));
        return;
      }
      goTo((step + 1) as Step);
      return;
    }
    void submit();
  }

  function startOver() {
    setValues({ ...EMPTY, name: values.name, email: values.email, phone: values.phone });
    setErrors({});
    setSubmission({ state: "idle" });
    goTo(1);
  }

  const fieldA11y = (field: BookingField) => ({
    id: `${id}-${field}`,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${id}-${field}-error` : undefined,
  });

  const errorText = (field: BookingField) =>
    errors[field] ? (
      <p id={`${id}-${field}-error`} className="field-error" role="alert">
        {errors[field]}
      </p>
    ) : null;

  const summary = (
    <dl className={styles.summary}>
      <SummaryRow label="Behandeling">
        {service ? `${service.name} · ${formatDuration(service.durationMinutes)}` : "–"}
      </SummaryRow>
      <SummaryRow label="Barbier">{barber ? barber.name : values.barberId ? "Geen voorkeur" : "–"}</SummaryRow>
      <SummaryRow label="Datum">{values.date ? formatLongDate(values.date) : "–"}</SummaryRow>
      <SummaryRow label={live ? "Tijd" : "Voorkeurstijd"}>{values.time || "–"}</SummaryRow>
    </dl>
  );

  if (submission.state === "success") {
    const firstName = values.name.split(" ")[0];
    const confirmed = submission.mode === "live";
    return (
      <div className={`${styles.card} ${styles.success}`}>
        <span className={styles.successIcon} aria-hidden="true">
          <CheckIcon />
        </span>
        <h3 ref={successRef} tabIndex={-1} className={styles.successTitle}>
          {confirmed ? "Je afspraak staat vast" : "Je aanvraag is verstuurd"}
        </h3>
        <p className={styles.successText} role="status">
          {confirmed
            ? `Bedankt ${firstName}. Hij staat in de agenda.`
            : `Bedankt ${firstName}. We bellen of mailen je nog even, dan staat hij vast.`}
        </p>
        {summary}
        <button type="button" className="btn btn-outline" onClick={startOver}>
          Nieuwe afspraak
        </button>
      </div>
    );
  }

  const current = STEPS[step - 1];
  const submitting = submission.state === "submitting";
  const requestSlots =
    service && values.date && now ? slotsForDate(values.date, service.durationMinutes, now) : [];
  const slots = live ? (liveState === "ready" ? (slotResult.slots ?? []) : []) : requestSlots;
  const slotGroups = [
    { label: "Ochtend", slots: slots.filter((s) => s < "12:00") },
    { label: "Middag", slots: slots.filter((s) => s >= "12:00") },
  ].filter((g) => g.slots.length);

  return (
    <form ref={formRef} className={styles.card} onSubmit={onSubmit} noValidate aria-label="Afspraak maken">
      {!accepting && (
        <p className={`notice notice-error ${styles.unavailable}`}>
          Online aanvragen doet het nu even niet. Bel ons op{" "}
          <a href={`tel:${business.phoneE164}`}>{business.phoneDisplay}</a> om een afspraak te maken.
        </p>
      )}

      <ol className={styles.progress}>
        {STEPS.map((s) => {
          const state = s.step === step ? "current" : s.step < step ? "done" : "todo";
          const content = (
            <>
              <span className={styles.stepNumber}>{state === "done" ? <CheckIcon /> : s.step}</span>
              <span className={styles.stepLabel}>{s.label}</span>
            </>
          );
          return (
            <li key={s.step} data-state={state} aria-current={state === "current" ? "step" : undefined}>
              {state === "done" ? (
                <button type="button" className={styles.stepLink} onClick={() => goTo(s.step)}>
                  {content}
                  <span className="visually-hidden"> (wijzigen)</span>
                </button>
              ) : (
                <span className={styles.stepLink}>{content}</span>
              )}
            </li>
          );
        })}
      </ol>

      <div key={step} className={styles.panel}>
        <h3 ref={headingRef} tabIndex={-1} className={styles.stepTitle}>
          <span className={styles.stepCount}>Stap {step} van 4</span>
          {current.title}
        </h3>

        {step === 1 && (
          <fieldset className={styles.fieldset}>
            <legend className="visually-hidden">Behandeling</legend>
            <div className={styles.services}>
              {services.map((s) => (
                <label key={s.id} className={styles.option} data-selected={values.serviceId === s.id || undefined}>
                  <input
                    type="radio"
                    name="serviceId"
                    value={s.id}
                    checked={values.serviceId === s.id}
                    onChange={() => update("serviceId", s.id)}
                    className={styles.radio}
                    aria-describedby={errors.serviceId ? `${id}-serviceId-error` : undefined}
                  />
                  <span className={styles.optionMain}>
                    <span className={styles.optionTitle}>{s.name}</span>
                    <span className={styles.optionMeta}>{formatDuration(s.durationMinutes)}</span>
                  </span>
                  <span className={styles.optionPrice} data-pending={s.price === null || undefined}>
                    {formatPrice(s)}
                  </span>
                </label>
              ))}
            </div>
            {errorText("serviceId")}
          </fieldset>
        )}

        {step === 2 && (
          <fieldset className={styles.fieldset}>
            <legend className="visually-hidden">Barbier</legend>
            <div className={styles.barbers}>
              {barbers.map((b) => (
                <label key={b.id} className={styles.barber} data-selected={values.barberId === b.id || undefined}>
                  <input
                    type="radio"
                    name="barberId"
                    value={b.id}
                    checked={values.barberId === b.id}
                    onChange={() => update("barberId", b.id)}
                    className={styles.radio}
                    aria-describedby={errors.barberId ? `${id}-barberId-error` : undefined}
                  />
                  <span className={styles.barberPhoto}>
                    <Image src={b.photo} alt="" fill sizes="180px" className={styles.barberImage} />
                  </span>
                  <span className={styles.barberName}>{b.name}</span>
                  <span className={styles.barberRole}>{b.role}</span>
                  <span className={styles.check} aria-hidden="true">
                    <CheckIcon />
                  </span>
                </label>
              ))}
              <label className={styles.barber} data-selected={values.barberId === NO_PREFERENCE || undefined}>
                <input
                  type="radio"
                  name="barberId"
                  value={NO_PREFERENCE}
                  checked={values.barberId === NO_PREFERENCE}
                  onChange={() => update("barberId", NO_PREFERENCE)}
                  className={styles.radio}
                  aria-describedby={errors.barberId ? `${id}-barberId-error` : undefined}
                />
                <span className={`${styles.barberPhoto} ${styles.barberAny}`}>
                  <ScissorsIcon />
                </span>
                <span className={styles.barberName}>Geen voorkeur</span>
                <span className={styles.barberRole}>Maakt niet uit wie</span>
                <span className={styles.check} aria-hidden="true">
                  <CheckIcon />
                </span>
              </label>
            </div>
            {errorText("barberId")}
          </fieldset>
        )}

        {step === 3 && (
          <div className={styles.dateTime}>
            <div>
              <p id={`${id}-date-label`} className={styles.subLabel}>
                Datum
              </p>
              {now && service ? (
                <Calendar
                  value={values.date}
                  onChange={(date) => update("date", date)}
                  today={now.date}
                  maxDate={lastBookableDate(now)}
                  isDisabled={(date) => !isBookableDate(date, service.durationMinutes, now)}
                  labelledBy={`${id}-date-label`}
                  describedBy={errors.date ? `${id}-date-error` : undefined}
                />
              ) : (
                <p className={styles.hint}>Kalender komt eraan…</p>
              )}
              {errorText("date")}
            </div>

            <fieldset className={styles.times}>
              <legend className={styles.subLabel}>{live ? "Beschikbare tijden" : "Voorkeurstijd"}</legend>
              {values.date && <p className={styles.selectedDate}>{formatLongDate(values.date)}</p>}

              {!values.date ? (
                <p className={styles.hint}>Kies eerst een datum.</p>
              ) : live && liveState === "loading" ? (
                <p className={styles.hint} role="status">
                  Beschikbare tijden laden…
                </p>
              ) : live && liveState === "error" ? (
                <p className="field-error" role="alert">
                  Tijden laden lukte niet.{" "}
                  <button type="button" className={styles.inlineButton} onClick={reloadSlots}>
                    Opnieuw proberen
                  </button>
                </p>
              ) : slotGroups.length === 0 ? (
                <p className={styles.hint}>Die dag zit vol, of we zijn dicht. Pak een andere datum.</p>
              ) : (
                slotGroups.map((group) => (
                  <div key={group.label} className={styles.slotGroup}>
                    <p className={styles.slotGroupLabel}>{group.label}</p>
                    <div className={styles.slots}>
                      {group.slots.map((slot) => (
                        <label key={slot} className={styles.slot} data-selected={values.time === slot || undefined}>
                          <input
                            type="radio"
                            name="time"
                            value={slot}
                            checked={values.time === slot}
                            onChange={() => update("time", slot)}
                            className={styles.radio}
                            aria-describedby={errors.time ? `${id}-time-error` : undefined}
                          />
                          {slot}
                        </label>
                      ))}
                    </div>
                  </div>
                ))
              )}
              {errorText("time")}
              {!live && values.date && slotGroups.length > 0 && (
                <p className={styles.hint}>
                  Dit is een voorkeur. We laten je nog weten of die tijd kan.
                </p>
              )}
            </fieldset>
          </div>
        )}

        {step === 4 && (
          <div className={styles.details}>
            {summary}
            <div className={styles.fields}>
              <div className={`field ${styles.full}`}>
                <label htmlFor={`${id}-name`}>Naam</label>
                <input
                  {...fieldA11y("name")}
                  className="input"
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={values.name}
                  onChange={(e) => update("name", e.target.value)}
                  onBlur={() => validateOnBlur("name")}
                  required
                />
                {errorText("name")}
              </div>
              <div className="field">
                <label htmlFor={`${id}-email`}>E-mailadres</label>
                <input
                  {...fieldA11y("email")}
                  className="input"
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  value={values.email}
                  onChange={(e) => update("email", e.target.value)}
                  onBlur={() => validateOnBlur("email")}
                  required
                />
                {errorText("email")}
              </div>
              <div className="field">
                <label htmlFor={`${id}-phone`}>Telefoonnummer</label>
                <input
                  {...fieldA11y("phone")}
                  className="input"
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  inputMode="tel"
                  value={values.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  onBlur={() => validateOnBlur("phone")}
                  required
                />
                {errorText("phone")}
              </div>
              <div className={`field ${styles.full}`}>
                <label htmlFor={`${id}-note`}>
                  Opmerking <span className="optional">(optioneel)</span>
                </label>
                <textarea
                  {...fieldA11y("note")}
                  className="input"
                  name="note"
                  rows={3}
                  maxLength={BOOKING_NOTE_MAX}
                  value={values.note}
                  onChange={(e) => update("note", e.target.value)}
                  onBlur={() => validateOnBlur("note")}
                />
                {errorText("note")}
              </div>
            </div>
            <div className="honeypot" aria-hidden="true">
              <label htmlFor={`${id}-website`}>Laat dit veld leeg</label>
              <input
                id={`${id}-website`}
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>
            {!live && (
              <p className={styles.hint}>
                Nog geen vaste afspraak. We laten het je weten als het rond is.
              </p>
            )}
          </div>
        )}
      </div>

      <div className={styles.footer}>
        {submission.state === "error" && (
          <p className="notice notice-error" role="alert">
            {submission.message}
          </p>
        )}
        <div className={styles.actions}>
          {step > 1 && (
            <button type="button" className="btn btn-outline" onClick={() => goTo((step - 1) as Step)}>
              Vorige
            </button>
          )}
          {step < 4 ? (
            <button type="submit" className="btn btn-primary">
              Volgende
            </button>
          ) : (
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !accepting}
              aria-busy={submitting || undefined}
            >
              {submitting ? "Bezig met versturen…" : "Afspraak aanvragen"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.summaryRow}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
