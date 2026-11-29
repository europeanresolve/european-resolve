"use client";

import { useSyncExternalStore } from "react";
import { legalNoticeCopy, organisation } from "@/data/organisation";
import styles from "./Footer.module.css";

// The page language is the html lang attribute that LocaleProvider writes on every locale change.
const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  return () => observer.disconnect();
};
const getSnapshot = () => document.documentElement.lang;
const getServerSnapshot = () => "en";

export function LegalNotice() {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const key = Object.hasOwn(legalNoticeCopy, lang) ? lang : "en";
  const copy =
    legalNoticeCopy[key as keyof typeof legalNoticeCopy] ?? legalNoticeCopy.en;

  return (
    <ul className={styles.legalDetails} lang={key}>
      <li>{`${copy.enterpriseNumberLabel} ${organisation.enterpriseNumber}`}</li>
      <li>{`${copy.registeredOfficeLabel} ${organisation.registeredOffice}`}</li>
      <li>{copy.court}</li>
    </ul>
  );
}
