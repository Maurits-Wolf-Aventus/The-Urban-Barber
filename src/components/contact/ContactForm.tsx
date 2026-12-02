"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { business } from "@/config/site";
import { newSubmissionId, useSiteStatus } from "@/lib/use-site-status";
import {
  CONTACT_MESSAGE_MAX,
  hasErrors,
  validateContact,
  type ContactField,
  type ContactInput,
  type FieldErrors,
} from "@/lib/validation";

import styles from "./Contact.module.css";

const EMPTY: ContactInput = { name: "", email: "", subject: "", message: "" };
const CALL_US = `Bel ons gerust op ${business.phoneDisplay}.`;

type State =
  | { state: "idle" }
  | { state: "submitting" }
  | { state: "error"; message: string }
  | { state: "success" };

export function ContactForm() {
  const id = useId();
  const status = useSiteStatus();
  const accepting = status?.contact.accepting ?? true;

  const [values, setValues] = useState<ContactInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<ContactField>>({});
  const [result, setResult] = useState<State>({ state: "idle" });
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const [invalidFocus, setInvalidFocus] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (invalidFocus) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [invalidFocus]);

  useEffect(() => {
    if (result.state === "success") successRef.current?.focus();
  }, [result.state]);

  function update(field: ContactField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => {
        const copy = { ...current };
        delete copy[field];
        return copy;
      });
    }
    if (result.state === "error") setResult({ state: "idle" });
  }

  function validateOnBlur(field: ContactField) {
    if (!values[field]) return;
    const message = validateContact(values)[field];
    setErrors((current) => {
      if (current[field] === message) return current;
      const copy = { ...current };
      if (message) copy[field] = message;
      else delete copy[field];
      return copy;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (result.state === "submitting") return;

    const found = validateContact(values);
    if (hasErrors(found)) {
      setErrors(found);
      setInvalidFocus((n) => n + 1);
      return;
    }

    const sid = submissionId ?? newSubmissionId();
    setSubmissionId(sid);
    setResult({ state: "submitting" });
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, website: honeypot, submissionId: sid }),
      });
      const body = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: FieldErrors<ContactField>;
      } | null;

      if (response.ok && body?.ok) {
        setSubmissionId(null);
        setResult({ state: "success" });
        return;
      }
      if (response.status === 422 && body?.fieldErrors) {
        setSubmissionId(null);
        setErrors(body.fieldErrors);
        setInvalidFocus((n) => n + 1);
        setResult({ state: "idle" });
        return;
      }
      setResult({
        state: "error",
        message: body?.error ?? `Versturen lukte niet. Probeer het nog een keer. ${CALL_US}`,
      });
    } catch {
      setResult({
        state: "error",
        message: `Geen verbinding. Check je internet en probeer het nog een keer. ${CALL_US}`,
      });
    }
  }

  if (result.state === "success") {
    return (
      <div className={styles.formCard}>
        <p ref={successRef} tabIndex={-1} className={styles.successTitle} role="status">
          Je bericht is verstuurd
        </p>
        <p className={styles.successText}>
          Bedankt {values.name.split(" ")[0]}. We reageren zo snel we kunnen.
        </p>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => {
            setValues(EMPTY);
            setResult({ state: "idle" });
          }}
        >
          Nieuw bericht
        </button>
      </div>
    );
  }

  const a11y = (field: ContactField) => ({
    id: `${id}-${field}`,
    name: field,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${id}-${field}-error` : undefined,
    onBlur: () => validateOnBlur(field),
  });

  const errorText = (field: ContactField) =>
    errors[field] ? (
      <p id={`${id}-${field}-error`} className="field-error" role="alert">
        {errors[field]}
      </p>
    ) : null;

  const submitting = result.state === "submitting";

  return (
    <form ref={formRef} className={styles.formCard} onSubmit={onSubmit} noValidate aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className={styles.formTitle}>
        Stuur een bericht
      </h3>

      {!accepting && (
        <p className="notice notice-error">
          Het formulier doet het nu even niet. Bel ons op{" "}
          <a href={`tel:${business.phoneE164}`}>{business.phoneDisplay}</a>.
        </p>
      )}

      <div className={styles.fields}>
        <div className="field">
          <label htmlFor={`${id}-name`}>Naam</label>
          <input
            {...a11y("name")}
            className="input"
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            required
          />
          {errorText("name")}
        </div>
        <div className="field">
          <label htmlFor={`${id}-email`}>E-mailadres</label>
          <input
            {...a11y("email")}
            className="input"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
            required
          />
          {errorText("email")}
        </div>
        <div className={`field ${styles.full}`}>
          <label htmlFor={`${id}-subject`}>Onderwerp</label>
          <input
            {...a11y("subject")}
            className="input"
            type="text"
            maxLength={120}
            value={values.subject}
            onChange={(e) => update("subject", e.target.value)}
            required
          />
          {errorText("subject")}
        </div>
        <div className={`field ${styles.full}`}>
          <label htmlFor={`${id}-message`}>Bericht</label>
          <textarea
            {...a11y("message")}
            className="input"
            rows={5}
            maxLength={CONTACT_MESSAGE_MAX}
            value={values.message}
            onChange={(e) => update("message", e.target.value)}
            required
          />
          {errorText("message")}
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

      {result.state === "error" && (
        <p className="notice notice-error" role="alert">
          {result.message}
        </p>
      )}

      <button
        type="submit"
        className={`btn btn-primary ${styles.submit}`}
        disabled={submitting || !accepting}
        aria-busy={submitting || undefined}
      >
        {submitting ? "Bezig met versturen…" : "Bericht versturen"}
      </button>
    </form>
  );
}
