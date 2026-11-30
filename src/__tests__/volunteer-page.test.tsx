import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import VolunteerPage, { metadata } from "@/app/volunteer/page";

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

const P_EVENT = {
  title: "Event volunteer",
  description: "Help on the day of an event",
  timeCommitment: "4 hours per event",
  location: "Brussels",
  deadline: "2027-01-15",
};

const P_TRANSLATOR = {
  title: "Translator",
  description: "Translate event pages into Ukrainian",
  timeCommitment: "2 hours per week",
  location: "Remote",
  deadline: null,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("volunteer page (POS-03)", () => {
  it("pre-renders the open positions", async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ positions: [P_EVENT, P_TRANSLATOR] }),
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(await VolunteerPage());

    expect(
      screen.getByRole("heading", { level: 1, name: "Volunteer with European Resolve" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^European Resolve is a Brussels-based NGO/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Open positions" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Event volunteer" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Translator" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Help on the day of an event")).toBeInTheDocument();
    expect(
      screen.getByText("Translate event pages into Ukrainian"),
    ).toBeInTheDocument();
    expect(screen.getByText("4 hours per event")).toBeInTheDocument();
    expect(screen.getByText("Remote")).toBeInTheDocument();
    expect(screen.getAllByText("Time commitment").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Location").length).toBeGreaterThan(0);
  const applyBy = screen.getAllByText(/Apply by/);
    expect(applyBy).toHaveLength(1);
    expect(applyBy[0]).toHaveTextContent("Apply by 15 January 2027");

    expect(fetchMock).toHaveBeenCalled();
    const calls = fetchMock.mock.calls as unknown as [string][];
    expect(calls[0][0]).toBe("https://api.european-resolve.org/positions");
  });

  it("exports the volunteer metadata", () => {
    expect(metadata.title).toBe("Volunteer | European Resolve");
    expect(metadata.description).toBe(
      "Help European Resolve turn concern into action. See the open volunteer positions and apply online.",
    );
    expect(metadata.alternates?.canonical).toBe(
      "https://european-resolve.org/volunteer",
    );
    expect(metadata.openGraph?.title).toBe("Volunteer with European Resolve");
    expect(metadata.openGraph?.description).toBe(
      "Help European Resolve turn concern into action. See the open volunteer positions and apply online.",
    );
    expect(metadata.openGraph?.url).toBe(
      "https://european-resolve.org/volunteer",
    );
    expect(metadata.openGraph?.siteName).toBe("European Resolve");
    expect(
      (metadata.openGraph as { type?: string } | undefined)?.type,
    ).toBe("website");
    expect(metadata.openGraph).not.toHaveProperty("images");
    expect(
      (metadata.twitter as { card?: string } | undefined)?.card,
    ).toBe("summary");
    expect(metadata.twitter?.title).toBe("Volunteer with European Resolve");
  });
});