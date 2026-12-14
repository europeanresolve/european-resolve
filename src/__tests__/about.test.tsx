vi.mock("server-only", () => ({}));

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import AboutPage, { metadata } from "@/app/about/page";
import Home, { metadata as homeMeta } from "@/app/page";
import { members } from "@/data/members";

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

const stubWork = () =>
  vi.stubGlobal(
    "fetch",
    vi.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          activities: [
            {
              slug: "carols",
              title: "Carols at Schuman",
              date: "2025-03-01",
              category: "Street action",
              impact: null,
              summary: null,
              campaign: null,
            },
            {
              slug: "op-ed",
              title: "Op-ed in La Libre",
              date: "2025-02-01",
              category: "Media",
              impact: null,
              summary: null,
              campaign: null,
            },
          ],
        }),
      }),
    ),
  );

beforeEach(() => {
  stubWork();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const EM_DASH = "\u2014";

const LEAD =
  "We exist to turn Europe's concern into resolve, and resolve into action.";
const MISSION_BODY =
  "Our work brings together research, policy advocacy, public engagement and civic mobilisation, with the aim of producing evidence that decision-makers can use and helping citizens take part in the choices ahead. We are independent, non-partisan and pro-European.";
const HISTORY = [
  "In 2025, the discussion on using Russia's frozen assets to support Ukraine picked up again. Following it closely, a few of us felt we could no longer simply observe. We wanted to contribute.",
  "There were seven of us, from different countries and professional backgrounds, with experience in policy, research, civic work and technology. We started meeting informally and called ourselves Frozen Assets Action. Our goal was to add new perspectives to the debate: to show that using the assets is legally sound, carefully designed, that the risks can be managed, and that it is a responsible way to support Ukraine's defence.",
  "Over the following months, we realised this was more than a single campaign for us. The frozen assets debate reflected something broader that we kept coming back to in our conversations: Europe usually understands its challenges well, from the war on our continent to pressure on our democracies and our preparedness for crises. What is often harder is moving from analysis to action.",
  "We decided we wanted to work on exactly that, together and for the long term. So we founded an organisation and named it after what we hope to strengthen: European Resolve.",
];

describe("/about page", () => {
  it("renders one h1 About us and sections mission, history, team in order", () => {
    const { container } = render(<AboutPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "About us" }),
    ).toBeInTheDocument();
    const ids = Array.from(container.querySelectorAll("section[id]")).map(
      (s) => s.id,
    );
    expect(ids).toEqual(["mission", "history", "team"]);
  });

  it("renders the final Mission and History copy verbatim", () => {
    render(<AboutPage />);
    for (const text of [LEAD, MISSION_BODY, ...HISTORY]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it("renders h2 Mission, History, Team and one h3 per member in order", () => {
    render(<AboutPage />);
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["Mission", "History", "Team"]);
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
    ).toEqual(members.map((m) => m.name));
  });

  it("links every Team card to /about/team/<slug>, distinct, in members order", () => {
    const { container } = render(<AboutPage />);
    const hrefs = Array.from(container.querySelectorAll("section#team a")).map(
      (a) => a.getAttribute("href"),
    );
    expect(hrefs).toEqual(members.map((m) => "/about/team/" + m.slug));
    expect(new Set(hrefs).size).toBe(members.length);
  });

  it("exports title, description and canonical metadata", () => {
    expect(metadata.title).toBe("About us | European Resolve");
    expect(metadata.description).toBe(
      "The mission, history and team of European Resolve, an independent, non-partisan and pro-European civil society organisation based in Brussels.",
    );
    expect(metadata.alternates?.canonical).toBe(
      "https://european-resolve.org/about",
    );
  });

  it("contains no em dash in rendered text or metadata", () => {
    const { container } = render(<AboutPage />);
    expect(container.textContent).not.toContain(EM_DASH);
    expect(String(metadata.title)).not.toContain(EM_DASH);
    expect(String(metadata.description)).not.toContain(EM_DASH);
  });
});

describe("homepage", () => {
  it("renders the Mission lead teaser and More about us link, no #about or #team", async () => {
    const { container } = render(await Home());
    expect(screen.getByText(LEAD)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "More about us" })).toHaveAttribute(
      "href",
      "/about",
    );
    expect(container.querySelector("#about")).toBeNull();
    expect(container.querySelector("#team")).toBeNull();
    expect(
      screen.queryByText(/Research, dialogue, and civic action/),
    ).toBeNull();
  });

  it("teaser matches the /about Mission lead (drift guard)", async () => {
    const { container: about } = render(<AboutPage />);
    const lead = about.querySelector("#mission p")?.textContent;
    cleanup();
    const { container: home } = render(await Home());
    const teaser = home.querySelector("h1 + p")?.textContent;
    expect(lead).toBe(LEAD);
    expect(teaser).toBe(LEAD);
  });

  it("contains no em dash and keeps its metadata", async () => {
    const { container } = render(await Home());
    expect(container.textContent).not.toContain(EM_DASH);
    expect(homeMeta.title).toBe("European Resolve");
    expect(homeMeta.description).toBe(
      "Research, dialogue, and civic action to reinforce European security and democracy.",
    );
    expect(String(homeMeta.title)).not.toContain(EM_DASH);
    expect(String(homeMeta.description)).not.toContain(EM_DASH);
  });
});

describe("LegacyHashRedirect hop (LINK-03)", () => {
  const realLocation = window.location;
  const stubLocation = (hash: string, search = "") => {
    const replace = vi.fn();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { hash, search, replace },
    });
    return replace;
  };

  afterEach(() => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: realLocation,
    });
  });

  it.each([
    ["#team", "/about#team"],
    ["#about", "/about#mission"],
  ])("homepage at %s replaces history with %s", async (hash, target) => {
    const replace = stubLocation(hash);
    render(await Home());
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith(target);
  });

  it.each(["", "#mission"])("homepage at %j does not redirect", async (hash) => {
    const replace = stubLocation(hash);
    render(await Home());
    expect(replace).not.toHaveBeenCalled();
  });
});
