"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type RefObject,
} from "react";
import { t } from "@/locales";
import {
  HELP_AREAS,
  LANGUAGES,
  submitApplication,
  type ApplicationPayload,
  type HelpArea,
  type Language,
  type Position,
} from "@/lib/volunteer";
import { ObfuscatedEmail } from "@/components/ui/ObfuscatedEmail";
import styles from "./VolunteerForm.module.css";

const CONTACT_EMAIL = "info@european-resolve.org";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FIELD_ORDER = [
  "position",
  "name",
  "email",
  "cityCountry",
  "languages",
  "availability",
  "consent",
] as const;

type FieldKey = (typeof FIELD_ORDER)[number];

const FORM_FIELD_KEYS = new Set([
  "position",
  "name",
  "email",
  "phone",
  "cityCountry",
  "languages",
  "helpAreas",
  "helpNote",
  "availability",
  "consent",
]);

type FormFieldKey = FieldKey | "phone" | "helpAreas" | "helpNote";

const SUMMARY_ORDER: FormFieldKey[] = [
  ...FIELD_ORDER,
  "phone",
  "helpAreas",
  "helpNote",
];

function mapServerValidationFields(
  fields: Record<string, string>,
): { errors: Partial<Record<FormFieldKey, string>>; mappable: boolean } {
  const errors: Partial<Record<FormFieldKey, string>> = {};
  let mappable = false;
  for (const key of Object.keys(fields)) {
    if (!FORM_FIELD_KEYS.has(key)) {
      continue;
    }
    mappable = true;
    switch (key) {
      case "position":
        errors.position = t("volunteer.error.positionClosed");
        break;
      case "email":
        errors.email = t("volunteer.error.emailInvalid");
        break;
      case "name":
        errors.name = t("volunteer.error.name");
        break;
      case "cityCountry":
        errors.cityCountry = t("volunteer.error.cityCountry");
        break;
      case "languages":
        errors.languages = t("volunteer.error.languages");
        break;
      case "availability":
        errors.availability = t("volunteer.error.availability");
        break;
      case "consent":
        errors.consent = t("volunteer.error.consent");
        break;
      case "phone":
      case "helpAreas":
      case "helpNote":
        errors[key] = t("volunteer.error.invalid");
        break;
    }
  }
  return { errors, mappable };
}

type SendErrorKind = "network" | "rateLimited" | "unavailable";

export type VolunteerFormProps = {
  positions: Position[];
  position: string;
  onPositionChange: (title: string) => void;
  onPositionClosed?: () => void;
  selectRef: RefObject<HTMLSelectElement | null>;
};

function CopyWithEmail({ message }: { message: string }) {
  const parts = message.split("{email}");
  if (parts.length === 1) {
    return <>{message}</>;
  }
  return (
    <>
      {parts[0]}
      <ObfuscatedEmail email={CONTACT_EMAIL} />
      {parts[1]}
    </>
  );
}

export function VolunteerForm({
  positions,
  position,
  onPositionChange,
  onPositionClosed,
  selectRef,
}: VolunteerFormProps) {
  const formId = useId();
  const summaryRef = useRef<HTMLDivElement>(null);
  const [hydrated, setHydrated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successPosition, setSuccessPosition] = useState<string | null>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const [submitAttempt, setSubmitAttempt] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FormFieldKey, string>>>(
    {},
  );
  const [sendErrorKind, setSendErrorKind] = useState<SendErrorKind | null>(null);
  const sendErrorRef = useRef<HTMLDivElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [cityCountry, setCityCountry] = useState("");
  const [languages, setLanguages] = useState<Set<Language>>(new Set());
  const [helpAreas, setHelpAreas] = useState<Set<HelpArea>>(new Set());
  const [helpNote, setHelpNote] = useState("");
  const [availability, setAvailability] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (successPosition !== null) {
      successHeadingRef.current?.focus();
    }
  }, [successPosition]);

  useEffect(() => {
    if (submitAttempt > 0 && Object.keys(fieldErrors).length > 0) {
      summaryRef.current?.focus();
    }
  }, [submitAttempt, fieldErrors]);

  useEffect(() => {
    if (submitAttempt > 0 && sendErrorKind !== null) {
      sendErrorRef.current?.focus();
    }
  }, [submitAttempt, sendErrorKind]);

  const validate = useCallback((): Partial<Record<FieldKey, string>> => {
    const errors: Partial<Record<FieldKey, string>> = {};
    if (!position) {
      errors.position = t("volunteer.error.position");
    }
    if (!name.trim()) {
      errors.name = t("volunteer.error.name");
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = t("volunteer.error.email");
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = t("volunteer.error.emailInvalid");
    }
    if (!cityCountry.trim()) {
      errors.cityCountry = t("volunteer.error.cityCountry");
    }
    if (languages.size === 0) {
      errors.languages = t("volunteer.error.languages");
    }
    if (!availability.trim()) {
      errors.availability = t("volunteer.error.availability");
    }
    if (!consent) {
      errors.consent = t("volunteer.error.consent");
    }
    return errors;
  }, [
    availability,
    cityCountry,
    consent,
    email,
    languages.size,
    name,
    position,
  ]);

  const clearFieldError = useCallback((field: FormFieldKey) => {
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
  }, []);

  const toggleLanguage = useCallback(
    (code: Language) => {
      setLanguages((current) => {
        const next = new Set(current);
        if (next.has(code)) {
          next.delete(code);
        } else {
          next.add(code);
        }
        if (fieldErrors.languages && next.size > 0) {
          clearFieldError("languages");
        }
        return next;
      });
    },
    [clearFieldError, fieldErrors.languages],
  );

  const toggleHelpArea = useCallback((area: HelpArea) => {
    setHelpAreas((current) => {
      const next = new Set(current);
      if (next.has(area)) {
        next.delete(area);
      } else {
        next.add(area);
      }
      return next;
    });
  }, []);

  const buildPayload = useCallback((): ApplicationPayload => {
    const payload: ApplicationPayload = {
      position,
      name: name.trim(),
      email: email.trim(),
      cityCountry: cityCountry.trim(),
      languages: LANGUAGES.filter((code) => languages.has(code)),
      helpAreas: HELP_AREAS.filter((area) => helpAreas.has(area)),
      availability: availability.trim(),
      consent: true,
      website,
    };
    const phoneTrim = phone.trim();
    if (phoneTrim) {
      payload.phone = phoneTrim;
    }
    const helpTrim = helpNote.trim();
    if (helpTrim) {
      payload.helpNote = helpTrim;
    }
    return payload;
  }, [
    availability,
    cityCountry,
    email,
    helpAreas,
    helpNote,
    languages,
    name,
    phone,
    position,
    website,
  ]);

  const focusField = (field: FormFieldKey) => {
    if (field === "helpAreas") {
      document.getElementById("volunteer-helpArea-events")?.focus();
      return;
    }
    if (field === "helpNote") {
      document.getElementById("volunteer-helpNote")?.focus();
      return;
    }
    if (field === "phone") {
      document.getElementById("volunteer-phone")?.focus();
      return;
    }
    if (field === "languages") {
      document.getElementById("volunteer-language-en")?.focus();
      return;
    }
    if (field === "consent") {
      document.getElementById("volunteer-consent")?.focus();
      return;
    }
    document.getElementById(`volunteer-${field}`)?.focus();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!hydrated || submitting || successPosition !== null) {
      return;
    }
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitAttempt((n) => n + 1);
      return;
    }
    if (website.trim() !== "") {
      return;
    }
    setFieldErrors({});
    setSendErrorKind(null);
    setSubmitting(true);
    const result = await submitApplication(buildPayload());
    setSubmitting(false);
    if (result.kind === "ok") {
      setSuccessPosition(position);
      return;
    }
  const showSendError = (kind: SendErrorKind) => {
      setFieldErrors({});
      setSendErrorKind(kind);
      setSubmitAttempt((n) => n + 1);
    };
    if (result.kind === "rateLimited") {
      showSendError("rateLimited");
      return;
    }
    if (result.kind === "network") {
      showSendError("network");
      return;
    }
    if (result.kind === "validation") {
      const { errors: serverErrors, mappable } = mapServerValidationFields(
        result.fields,
      );
      if (!mappable || Object.keys(serverErrors).length === 0) {
        showSendError("unavailable");
        return;
      }
      setSendErrorKind(null);
      setFieldErrors(serverErrors);
      setSubmitAttempt((n) => n + 1);
      if ("position" in result.fields) {
        onPositionClosed?.();
      }
      return;
    }
    showSendError("unavailable");
  };

  const describedBy = (field: FormFieldKey, hintId?: string) => {
    const ids: string[] = [];
    if (hintId) {
      ids.push(hintId);
    }
    if (fieldErrors[field]) {
      ids.push(`volunteer-${field}-error`);
    }
    return ids.length > 0 ? ids.join(" ") : undefined;
  };

  const summaryErrors = SUMMARY_ORDER.filter((key) => fieldErrors[key]).map(
    (key) => ({
      key,
      message: fieldErrors[key]!,
    }),
  );

  if (successPosition !== null) {
    return (
      <div className={styles.successRegion}>
        <h3
          id="volunteer-success-heading"
          className={styles.successHeading}
          tabIndex={-1}
          ref={successHeadingRef}
        >
          {t("volunteer.success.heading")}
        </h3>
        <p className={styles.successBody}>
          {t("volunteer.success.body", { position: successPosition })}
        </p>
      </div>
    );
  }

  return (
    <div className={styles.formRegion}>
      <form
        className={styles.form}
        id={formId}
        noValidate
        method="post"
        onSubmit={handleSubmit}
      >
        {sendErrorKind ? (
          <div
            ref={sendErrorRef}
            className={styles.summary}
            tabIndex={-1}
            aria-labelledby="volunteer-send-heading"
          >
            <h3 id="volunteer-send-heading" className={styles.summaryHeading}>
              {t("volunteer.error.sendHeading")}
            </h3>
            <p className={styles.sendErrorBody}>
              {sendErrorKind === "network" ? (
                t("volunteer.error.network")
              ) : sendErrorKind === "rateLimited" ? (
                t("volunteer.error.rateLimited")
              ) : (
                <CopyWithEmail message={t("volunteer.error.unavailable")} />
              )}
            </p>
          </div>
        ) : summaryErrors.length > 0 ? (
          <div
            ref={summaryRef}
            className={styles.summary}
            tabIndex={-1}
            aria-labelledby="volunteer-summary-heading"
          >
            <h3 id="volunteer-summary-heading" className={styles.summaryHeading}>
              {t("volunteer.error.summaryHeading")}
            </h3>
            <ul className={styles.summaryList}>
              {summaryErrors.map(({ key, message }) => (
                <li key={key}>
                  <a
                    href={`#volunteer-${key === "languages" ? "language-en" : key === "helpAreas" ? "helpArea-events" : key}`}
                    onClick={(e) => {
                      e.preventDefault();
                      focusField(key);
                    }}
                  >
                    {message}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <p className={styles.requiredNote}>{t("volunteer.form.requiredNote")}</p>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="volunteer-position">
            {t("volunteer.form.position")}
          </label>
          {fieldErrors.position ? (
            <p id="volunteer-position-error" className={styles.error}>
              {fieldErrors.position}
            </p>
          ) : null}
          <select
            ref={selectRef}
            id="volunteer-position"
            className={styles.control}
            value={position}
            onChange={(e) => {
              onPositionChange(e.target.value);
              if (fieldErrors.position && e.target.value) {
                clearFieldError("position");
              }
            }}
            required
            aria-invalid={fieldErrors.position ? true : undefined}
            aria-describedby={describedBy("position")}
          >
            {positions.length > 1 ? (
              <option value="">{t("volunteer.form.positionPlaceholder")}</option>
            ) : null}
            {positions.map((p) => (
              <option key={p.title} value={p.title}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="volunteer-name">
            {t("volunteer.form.name")}
          </label>
          {fieldErrors.name ? (
            <p id="volunteer-name-error" className={styles.error}>
              {fieldErrors.name}
            </p>
          ) : null}
          <input
            id="volunteer-name"
            className={styles.control}
            type="text"
            name="name"
            autoComplete="name"
            maxLength={100}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name && e.target.value.trim()) {
                clearFieldError("name");
              }
            }}
            required
            aria-invalid={fieldErrors.name ? true : undefined}
            aria-describedby={describedBy("name")}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="volunteer-email">
            {t("volunteer.form.email")}
          </label>
          {fieldErrors.email ? (
            <p id="volunteer-email-error" className={styles.error}>
              {fieldErrors.email}
            </p>
          ) : null}
          <input
            id="volunteer-email"
            className={styles.control}
            type="email"
            name="email"
            autoComplete="email"
            maxLength={254}
            spellCheck={false}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              const trimmed = e.target.value.trim();
              if (fieldErrors.email && trimmed && EMAIL_REGEX.test(trimmed)) {
                clearFieldError("email");
              } else if (fieldErrors.email && trimmed && !EMAIL_REGEX.test(trimmed)) {
                setFieldErrors((current) => ({
                  ...current,
                  email: t("volunteer.error.emailInvalid"),
                }));
              }
            }}
            required
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={describedBy("email")}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="volunteer-phone">
            {t("volunteer.form.phone")}
          </label>
          {fieldErrors.phone ? (
            <p id="volunteer-phone-error" className={styles.error}>
              {fieldErrors.phone}
            </p>
          ) : null}
          <input
            id="volunteer-phone"
            className={styles.control}
            type="tel"
            name="phone"
            autoComplete="tel"
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={fieldErrors.phone ? true : undefined}
            aria-describedby={describedBy("phone")}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="volunteer-cityCountry">
            {t("volunteer.form.cityCountry")}
          </label>
          <p id="volunteer-cityCountry-hint" className={styles.hint}>
            {t("volunteer.form.cityCountryHint")}
          </p>
          {fieldErrors.cityCountry ? (
            <p id="volunteer-cityCountry-error" className={styles.error}>
              {fieldErrors.cityCountry}
            </p>
          ) : null}
          <input
            id="volunteer-cityCountry"
            className={styles.control}
            type="text"
            name="cityCountry"
            maxLength={100}
            value={cityCountry}
            onChange={(e) => {
              setCityCountry(e.target.value);
              if (fieldErrors.cityCountry && e.target.value.trim()) {
                clearFieldError("cityCountry");
              }
            }}
            required
            aria-invalid={fieldErrors.cityCountry ? true : undefined}
            aria-describedby={describedBy("cityCountry", "volunteer-cityCountry-hint")}
          />
        </div>

        <fieldset className={styles.fieldset} id="volunteer-languages">
          <legend className={styles.legend}>{t("volunteer.form.languages")}</legend>
          <p id="volunteer-languages-hint" className={styles.hint}>
            {t("volunteer.form.languagesHint")}
          </p>
          {fieldErrors.languages ? (
            <p id="volunteer-languages-error" className={styles.error}>
              {fieldErrors.languages}
            </p>
          ) : null}
          {LANGUAGES.map((code) => (
            <label key={code} className={styles.checkboxRow} htmlFor={`volunteer-language-${code}`}>
              <input
                id={`volunteer-language-${code}`}
                type="checkbox"
                checked={languages.has(code)}
                onChange={() => toggleLanguage(code)}
                aria-invalid={fieldErrors.languages ? true : undefined}
                aria-describedby={describedBy("languages", "volunteer-languages-hint")}
              />
              {t(`volunteer.form.language.${code}`)}
            </label>
          ))}
        </fieldset>

        <fieldset className={styles.fieldset} id="volunteer-helpAreas">
          <legend className={styles.legend}>{t("volunteer.form.helpAreas")}</legend>
          {fieldErrors.helpAreas ? (
            <p id="volunteer-helpAreas-error" className={styles.error}>
              {fieldErrors.helpAreas}
            </p>
          ) : null}
          {HELP_AREAS.map((area) => (
            <label key={area} className={styles.checkboxRow} htmlFor={`volunteer-helpArea-${area}`}>
              <input
                id={`volunteer-helpArea-${area}`}
                type="checkbox"
                checked={helpAreas.has(area)}
                onChange={() => toggleHelpArea(area)}
                aria-invalid={fieldErrors.helpAreas ? true : undefined}
                aria-describedby={describedBy("helpAreas")}
              />
              {t(`volunteer.form.helpArea.${area}`)}
            </label>
          ))}
        </fieldset>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="volunteer-helpNote">
            {t("volunteer.form.helpNote")}
          </label>
          <p id="volunteer-helpNote-hint" className={styles.hint}>
            {t("volunteer.form.helpNoteHint")}
          </p>
          {fieldErrors.helpNote ? (
            <p id="volunteer-helpNote-error" className={styles.error}>
              {fieldErrors.helpNote}
            </p>
          ) : null}
          <textarea
            id="volunteer-helpNote"
            className={styles.control}
            name="helpNote"
            rows={4}
            maxLength={1000}
            value={helpNote}
            onChange={(e) => setHelpNote(e.target.value)}
            aria-invalid={fieldErrors.helpNote ? true : undefined}
            aria-describedby={describedBy("helpNote", "volunteer-helpNote-hint")}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="volunteer-availability">
            {t("volunteer.form.availability")}
          </label>
          <p id="volunteer-availability-hint" className={styles.hint}>
            {t("volunteer.form.availabilityHint")}
          </p>
          {fieldErrors.availability ? (
            <p id="volunteer-availability-error" className={styles.error}>
              {fieldErrors.availability}
            </p>
          ) : null}
          <textarea
            id="volunteer-availability"
            className={styles.control}
            name="availability"
            rows={3}
            maxLength={500}
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              if (fieldErrors.availability && e.target.value.trim()) {
                clearFieldError("availability");
              }
            }}
            required
            aria-invalid={fieldErrors.availability ? true : undefined}
            aria-describedby={describedBy(
              "availability",
              "volunteer-availability-hint",
            )}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.checkboxRow} htmlFor="volunteer-consent">
            <input
              id="volunteer-consent"
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (fieldErrors.consent && e.target.checked) {
                  clearFieldError("consent");
                }
              }}
              required
              aria-invalid={fieldErrors.consent ? true : undefined}
              aria-describedby={describedBy("consent")}
            />
            {t("volunteer.form.consent")}
          </label>
          {fieldErrors.consent ? (
            <p id="volunteer-consent-error" className={styles.error}>
              {fieldErrors.consent}
            </p>
          ) : null}
          <p className={styles.privacyLine}>
            <Link href="/privacy">{t("volunteer.form.privacyLink")}</Link>
          </p>
        </div>

        <div className={styles.honeypot} aria-hidden="true">
          <label htmlFor="website">{t("volunteer.form.honeypot")}</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <noscript>
          <p className={styles.noscript}>
            <CopyWithEmail message={t("volunteer.form.noscript")} />
          </p>
        </noscript>

        <button
          type="submit"
          className={styles.submit}
          disabled={!hydrated || submitting}
        >
          {submitting ? t("volunteer.form.submitting") : t("volunteer.form.submit")}
        </button>
      </form>
    </div>
  );
}