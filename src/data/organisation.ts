import type { LocaleCode } from "@/locales";

export const organisation = {
  enterpriseNumber: "1036.998.789",
  registeredOffice: "Bosveld 2, 3150 Haacht",
} as const;

export type LegalNoticeCopy = {
  enterpriseNumberLabel: string;
  registeredOfficeLabel: string;
  court: string;
};

// The court district is derived from the registered office (Haacht is in the Leuven judicial arrondissement); it is not in the KBO extract.
export const legalNoticeCopy: Record<LocaleCode, LegalNoticeCopy> = {
  en: {
    enterpriseNumberLabel: "Enterprise number",
    registeredOfficeLabel: "Registered office",
    court: "RPR Leuven",
  },
  nl: {
    enterpriseNumberLabel: "Ondernemingsnummer",
    registeredOfficeLabel: "Maatschappelijke zetel",
    court: "RPR Leuven",
  },
  fr: {
    enterpriseNumberLabel: "Numéro d'entreprise",
    registeredOfficeLabel: "Siège social",
    court: "RPM Louvain",
  },
  de: {
    enterpriseNumberLabel: "Unternehmensnummer",
    registeredOfficeLabel: "Sitz",
    court: "RPR Leuven",
  },
  uk: {
    enterpriseNumberLabel: "Номер підприємства",
    registeredOfficeLabel: "Юридична адреса",
    court: "RPR Leuven",
  },
};
