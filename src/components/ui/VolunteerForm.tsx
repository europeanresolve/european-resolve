"use client";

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
  type HelpArea,
  type Language,
  type Position,
} from "@/lib/volunteer";
import styles from "./VolunteerForm.module.css";

export type VolunteerFormProps = {
  positions: Position[];
  position: string;
  onPositionChange: (title: string) => void;
  selectRef: RefObject<HTMLSelectElement | null>;
};

export function VolunteerForm({
  positions,
  position,
  onPositionChange,
  selectRef,
}: VolunteerFormProps) {
  const formId = useId();
  const [hydrated, setHydrated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successPosition, setSuccessPosition] = useState<string | null>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cityCountry, setCityCountry] = useState("");
  const [languages, setLanguages] = useState<Set<Language>>(new Set());
  const [helpAreas] = useState<Set<HelpArea>>(new Set());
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

  const toggleLanguage = useCallback((code: Language) => {
    setLanguages((current) => {
      const next = new Set(current);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  }, []);

  const buildPayload = useCallback(() => {
    const payloadLanguages = LANGUAGES.filter((code) => languages.has(code));
    const payloadHelpAreas = HELP_AREAS.filter((area) => helpAreas.has(area));
  return {
      position,
      name: name.trim(),
      email: email.trim(),
      cityCountry: cityCountry.trim(),
      languages: payloadLanguages,
      helpAreas: payloadHelpAreas,
      availability: availability.trim(),
      consent: true as const,
      website,
    };
  }, [
    availability,
    cityCountry,
    consent,
    email,
    helpAreas,
    languages,
    name,
    position,
    website,
  ]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!hydrated || submitting || successPosition !== null) {
      return;
    }
    if (!consent) {
      return;
    }
    setSubmitting(true);
    const result = await submitApplication(buildPayload());
    setSubmitting(false);
    if (result.kind === "ok") {
      setSuccessPosition(position);
    }
  };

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
        <div className={styles.field}>
          <label className={styles.label} htmlFor="volunteer-position">
            {t("volunteer.form.position")}
          </label>
          <select
            ref={selectRef}
            id="volunteer-position"
            className={styles.control}
            value={position}
            onChange={(e) => onPositionChange(e.target.value)}
            required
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
          <input
            id="volunteer-name"
            className={styles.control}
            type="text"
            name="name"
            autoComplete="name"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="volunteer-email">
            {t("volunteer.form.email")}
          </label>
          <input
            id="volunteer-email"
            className={styles.control}
            type="email"
            name="email"
            autoComplete="email"
            maxLength={254}
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="volunteer-cityCountry">
            {t("volunteer.form.cityCountry")}
          </label>
          <input
            id="volunteer-cityCountry"
            className={styles.control}
            type="text"
            name="cityCountry"
            maxLength={100}
            value={cityCountry}
            onChange={(e) => setCityCountry(e.target.value)}
            required
          />
        </div>

        <fieldset className={styles.fieldset} id="volunteer-languages">
          <legend className={styles.legend}>{t("volunteer.form.languages")}</legend>
          {LANGUAGES.map((code) => (
            <label key={code} className={styles.checkboxRow} htmlFor={`volunteer-language-${code}`}>
              <input
                id={`volunteer-language-${code}`}
                type="checkbox"
                checked={languages.has(code)}
                onChange={() => toggleLanguage(code)}
              />
              {t(`volunteer.form.language.${code}`)}
            </label>
          ))}
        </fieldset>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="volunteer-availability">
            {t("volunteer.form.availability")}
          </label>
          <textarea
            id="volunteer-availability"
            className={styles.control}
            name="availability"
            rows={3}
            maxLength={500}
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            required
          />
        </div>

        <label className={styles.checkboxRow} htmlFor="volunteer-consent">
          <input
            id="volunteer-consent"
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            required
          />
          {t("volunteer.form.consent")}
        </label>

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