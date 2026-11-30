import { describe, it, expect, vi, afterEach } from "vitest";
import {
  render,
  screen,
  cleanup,
  waitFor,
  fireEvent,
  within,
} from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { VolunteerClient } from "@/components/ui/VolunteerClient";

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

function stubFetchSequence(
  ...responses: Array<{
    ok: boolean;
    status: number;
    json?: () => Promise<unknown>;
  }>
) {
  let i = 0;
  const fn = vi.fn(() => {
    const spec = responses[i++] ?? responses[responses.length - 1];
    return Promise.resolve({
      ok: spec.ok,
      status: spec.status,
      json: spec.json ?? (async () => ({})),
    });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("positions states (D-11 to D-14)", () => {
  it("renders checking state when initialPositions is null (static)", () => {
    const html = renderToStaticMarkup(
      <VolunteerClient initialPositions={null} />,
    );

    expect(html).toContain("Checking open positions");
    expect(html).toContain('role="status"');
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<li");
  });

  it("renders empty notice when initialPositions is [] (static)", () => {
    const html = renderToStaticMarkup(<VolunteerClient initialPositions={[]} />);

    expect(html).toContain("No open positions right now");
    expect(html).not.toContain("<form");
  });

  it("renders cards when initialPositions has items (static)", () => {
    const html = renderToStaticMarkup(
      <VolunteerClient initialPositions={[P_EVENT]} />,
    );

    expect(html).toContain("Event volunteer");
  });

  it("replaces build list when refresh returns new positions", async () => {
    stubFetchSequence({
      ok: true,
      status: 200,
      json: async () => ({ positions: [P_TRANSLATOR] }),
    });

    render(<VolunteerClient initialPositions={[P_EVENT]} />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 3, name: "Translator" }),
      ).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("heading", { level: 3, name: "Event volunteer" }),
    ).not.toBeInTheDocument();

    const fetchMock = global.fetch as ReturnType<typeof vi.fn>;
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("shows empty notice when refresh returns []", async () => {
    stubFetchSequence({
      ok: true,
      status: 200,
      json: async () => ({ positions: [] }),
    });

    render(<VolunteerClient initialPositions={[P_EVENT]} />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "No open positions right now" }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Check back later or write to/)).toBeInTheDocument();
    expect(screen.getByText("info[at]european-resolve.org")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 3, name: "Event volunteer" }),
    ).not.toBeInTheDocument();
  });

  it("keeps build list when refresh fails with list present", async () => {
    stubFetchSequence({
      ok: false,
      status: 503,
      json: async () => ({ error: "positions_unavailable" }),
    });

    render(<VolunteerClient initialPositions={[P_EVENT]} />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 3, name: "Event volunteer" }),
      ).toBeInTheDocument();
    });
    expect(
      screen.queryByText("We couldn't load the open positions"),
    ).not.toBeInTheDocument();
  });

  it("shows load error when build and refresh both fail", async () => {
    stubFetchSequence({
      ok: false,
      status: 503,
      json: async () => ({ error: "positions_unavailable" }),
    });

    render(<VolunteerClient initialPositions={null} />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: "We couldn't load the open positions",
        }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText("info[at]european-resolve.org")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Try again" }),
    ).toBeInTheDocument();
  });

  it("Try again refetches after load error", async () => {
    let resolveSecond: (value: unknown) => void = () => {};
    const secondResponse = new Promise<unknown>((resolve) => {
      resolveSecond = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({ error: "positions_unavailable" }),
      })
      .mockImplementationOnce(() =>
        secondResponse.then(() => ({
          ok: true,
          status: 200,
          json: async () => ({ positions: [P_EVENT] }),
        })),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<VolunteerClient initialPositions={null} />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Try again" }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(screen.getByText(/Checking open positions/)).toBeInTheDocument();

    resolveSecond(null);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 3, name: "Event volunteer" }),
      ).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shows cards when build null and refresh succeeds", async () => {
    stubFetchSequence({
      ok: true,
      status: 200,
      json: async () => ({ positions: [P_EVENT] }),
    });

    render(<VolunteerClient initialPositions={null} />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 3, name: "Event volunteer" }),
      ).toBeInTheDocument();
    });
  });
});

describe("description markdown (D-09, D-10)", () => {
  function renderPosition(description: string) {
    const position = { ...P_EVENT, description };
    stubFetchSequence({
      ok: true,
      status: 200,
      json: async () => ({ positions: [position] }),
    });
    render(<VolunteerClient initialPositions={[position]} />);
    return within(screen.getByRole("article"));
  }

  it("renders bold, italic and lists", () => {
    const card = renderPosition(
      "**Bold** and _italic_\n\n- one\n- two",
    );

    expect(card.getByText("Bold").tagName).toBe("STRONG");
    expect(card.getByText("italic").tagName).toBe("EM");
    expect(card.getByRole("listitem", { name: "one" })).toBeInTheDocument();
    expect(card.getByRole("listitem", { name: "two" })).toBeInTheDocument();
  });

  it("renders a safe https link", () => {
    const card = renderPosition("[Read more](https://example.org/x)");

    const link = card.getByRole("link", { name: "Read more" });
    expect(link).toHaveAttribute("href", "https://example.org/x");
    expect(link).not.toHaveAttribute("target");
    expect(link).not.toHaveAttribute("title");
  });

  it("renders a mailto link", () => {
    const card = renderPosition("[Mail](mailto:info@example.org)");
    const mailLink = card.getByRole("link", { name: "Mail" });
    expect(mailLink).toHaveAttribute("href", "mailto:info@example.org");
  });

  it("blocks javascript: links", () => {
    const card = renderPosition("[Bad](javascript:alert(1))");

    expect(card.getByText("Bad")).toBeInTheDocument();
    expect(card.queryByRole("link", { name: "Bad" })).not.toBeInTheDocument();
    expect(
      card.container.querySelector("[href*='javascript']"),
    ).not.toBeInTheDocument();
  });

  it("does not render raw HTML as elements", () => {
    const card = renderPosition(
      "<script>alert(1)</script><img src=x onerror=alert(1)>",
    );

    expect(card.container.querySelector("script")).toBeNull();
    expect(card.container.querySelector("img")).toBeNull();
  });

  it("unwraps disallowed headings to text", () => {
    const card = renderPosition("# Big heading");

    expect(card.getByText("Big heading")).toBeInTheDocument();
    expect(card.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
    expect(card.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });
});