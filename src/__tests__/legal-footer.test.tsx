import { describe, it, expect, vi, afterEach } from "vitest";
import {
  render,
  screen,
  cleanup,
  within,
  act,
  waitFor,
} from "@testing-library/react";
import { Footer } from "@/components/layout/Footer";
import { organisation, legalNoticeCopy } from "@/data/organisation";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
    className?: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute("lang");
});

describe("organisation data", () => {
  it("has the KBO enterprise number in dotted format", () => {
    expect(organisation.enterpriseNumber).toBe("1036.998.789");
    expect(organisation.enterpriseNumber).toMatch(/^\d{4}\.\d{3}\.\d{3}$/);
  });

  it("enterprise number passes the Belgian modulo-97 check", () => {
    const digits = "1036.998.789".replace(/\./g, "");
    const base = Number(digits.slice(0, 8));
    const check = Number(digits.slice(8));
    expect(97 - (base % 97)).toBe(check);
    const actual = organisation.enterpriseNumber.replace(/\./g, "");
    expect(97 - (Number(actual.slice(0, 8)) % 97)).toBe(
      Number(actual.slice(8)),
    );
  });

  it("has the registered office", () => {
    expect(organisation.registeredOffice).toBe("Bosveld 2, 3150 Haacht");
  });
});

const expectedByLocale: Record<string, [string, string, string]> = {
  en: [
    "Enterprise number 1036.998.789",
    "Registered office Bosveld 2, 3150 Haacht",
    "RPR Leuven",
  ],
  nl: [
    "Ondernemingsnummer 1036.998.789",
    "Maatschappelijke zetel Bosveld 2, 3150 Haacht",
    "RPR Leuven",
  ],
  fr: [
    "Numéro d'entreprise 1036.998.789",
    "Siège social Bosveld 2, 3150 Haacht",
    "RPM Louvain",
  ],
  de: [
    "Unternehmensnummer 1036.998.789",
    "Sitz Bosveld 2, 3150 Haacht",
    "RPR Leuven",
  ],
  uk: [
    "Номер підприємства 1036.998.789",
    "Юридична адреса Bosveld 2, 3150 Haacht",
    "RPR Leuven",
  ],
};

const legalItems = () =>
  within(screen.getByRole("list"))
    .getAllByRole("listitem")
    .map((li) => li.textContent);

describe("Footer legal notice (all locales)", () => {
  it("has copy for exactly en, de, fr, nl, uk", () => {
    expect(Object.keys(legalNoticeCopy).sort()).toEqual([
      "de",
      "en",
      "fr",
      "nl",
      "uk",
    ]);
  });

  it.each(Object.keys(expectedByLocale))("renders %s lines", (code) => {
    document.documentElement.lang = code;
    render(<Footer />);
    expect(screen.getByRole("list")).toHaveAttribute("lang", code);
    expect(legalItems()).toEqual(expectedByLocale[code]);
  });

  it("follows a runtime html lang change", async () => {
    document.documentElement.lang = "en";
    render(<Footer />);
    expect(legalItems()).toEqual(expectedByLocale.en);
    await act(async () => {
      document.documentElement.lang = "fr";
    });
    await waitFor(() => expect(legalItems()).toEqual(expectedByLocale.fr));
    await act(async () => {
      document.documentElement.lang = "en";
    });
    await waitFor(() => expect(legalItems()).toEqual(expectedByLocale.en));
  });

  it.each(["xx", "constructor", ""])(
    "falls back to English for lang %j",
    (lang) => {
      document.documentElement.lang = lang;
      render(<Footer />);
      expect(legalItems()).toEqual(expectedByLocale.en);
    },
  );

  it("contains no em dash in any locale", () => {
    for (const code of Object.keys(expectedByLocale)) {
      document.documentElement.lang = code;
      const { unmount } = render(<Footer />);
      for (const text of legalItems()) {
        expect(text).not.toContain("—");
      }
      unmount();
    }
  });
});

describe("Footer legal notice (en)", () => {
  it.each([[undefined], ["en"]])(
    "shows the three English legal lines with html lang %s",
    (lang) => {
      if (lang) document.documentElement.lang = lang;
      render(<Footer />);
      const list = screen.getByRole("list");
      expect(list).toHaveAttribute("lang", "en");
      const items = within(list)
        .getAllByRole("listitem")
        .map((li) => li.textContent);
      expect(items).toEqual([
        "Enterprise number 1036.998.789",
        "Registered office Bosveld 2, 3150 Haacht",
        "RPR Leuven",
      ]);
    },
  );

  it("keeps the existing footer lines", () => {
    render(<Footer />);
    expect(screen.getByText(/European Resolve VZW/)).toBeInTheDocument();
    expect(screen.getByText("info@european-resolve.org")).toBeInTheDocument();
    expect(screen.getByText("Privacy Policy")).toBeInTheDocument();
    expect(
      screen.getByText(/We don't use cookies or tracking/),
    ).toBeInTheDocument();
  });
});
