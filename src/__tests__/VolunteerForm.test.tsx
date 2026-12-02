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
import { BACKEND_URL } from "@/lib/volunteer";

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

async function fillRequired(
  positionTitle: string = "Event volunteer",
) {
  await waitFor(() => {
    expect(screen.getByLabelText("Position")).toBeInTheDocument();
  });
  const select = screen.getByLabelText("Position");
  if (select instanceof HTMLSelectElement && select.value !== positionTitle) {
    fireEvent.change(select, { target: { value: positionTitle } });
  }
  fireEvent.change(screen.getByLabelText("Full name"), {
    target: { value: "Ada Lovelace" },
  });
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "ada@example.org" },
  });
  fireEvent.change(screen.getByLabelText("City and country"), {
    target: { value: "Brussels, Belgium" },
  });
  fireEvent.click(screen.getByRole("checkbox", { name: "English" }));
  fireEvent.change(screen.getByLabelText(/^Availability/), {
    target: { value: "Weekday evenings" },
  });
  fireEvent.click(
    screen.getByRole("checkbox", {
      name: /^I agree that European Resolve stores/,
    }),
  );
}

function getSummary() {
  return screen.getByRole("heading", {
    name: "Please check your application",
  }).parentElement!;
}

type RecordedCall = { url: string; init?: RequestInit };

function stubBackend(options: {
  positions?: unknown;
  positionQueue?: unknown[];
  submitStatus?: number;
  submitBody?: unknown;
  submitReject?: Error;
  submitQueue?: Array<{ status: number; body?: unknown; reject?: Error }>;
  holdSubmit?: { resolve: (value: unknown) => void; promise: Promise<unknown> };
}) {
  const calls: RecordedCall[] = [];
  let positionIndex = 0;
  let submitIndex = 0;
  const fn = vi.fn((url: string, init?: RequestInit) => {
    calls.push({ url, init });
    if (url.endsWith("/positions")) {
      const queue = options.positionQueue as
        | Array<unknown[] | { fail: true; status: number }>
        | undefined;
      if (queue && positionIndex < queue.length) {
        const entry = queue[positionIndex++]!;
        if (typeof entry === "object" && entry !== null && "fail" in entry) {
          const fail = entry as { fail: true; status: number };
          return Promise.resolve({
            ok: false,
            status: fail.status,
            json: async () => ({ error: "positions_unavailable" }),
          });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ positions: entry }),
        });
      }
      const positions = options.positions ?? [P_EVENT];
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ positions }),
      });
    }
    if (url.endsWith("/volunteer-applications")) {
      if (options.submitReject) {
        return Promise.reject(options.submitReject);
      }
      if (options.holdSubmit) {
        return options.holdSubmit.promise as Promise<Response>;
      }
      const queue = options.submitQueue;
      if (queue && submitIndex < queue.length) {
        const item = queue[submitIndex++]!;
        if (item.reject) {
          return Promise.reject(item.reject);
        }
        return Promise.resolve({
          ok: item.status === 201,
          status: item.status,
          json: async () => item.body ?? { id: "abc" },
        });
      }
      return Promise.resolve({
        ok: options.submitStatus === 201,
        status: options.submitStatus ?? 201,
        json: async () => options.submitBody ?? { id: "abc" },
      });
    }
    return Promise.reject(new Error(`unexpected url: ${url}`));
  });
  vi.stubGlobal("fetch", fn);
  return { calls, fetchMock: fn };
}

async function fillRequiredWithHelpEvent(
  positionTitle: string = "Event volunteer",
) {
  await fillRequired(positionTitle);
}

function getSendErrorRegion() {
  const heading = screen.getByRole("heading", {
    name: "Your application was not sent",
  });
  return heading.parentElement!;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("apply end to end (FORM-01, D-17)", () => {
  it("sends the application and shows the thank-you panel", async () => {
    const { calls } = stubBackend({ submitStatus: 201 });

    render(<VolunteerClient initialPositions={[P_EVENT]} />);

    await waitFor(() => {
      expect(screen.getByLabelText("Position")).toHaveValue("Event volunteer");
    });

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "  Ada Lovelace " },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.org" },
    });
    fireEvent.change(screen.getByLabelText("City and country"), {
      target: { value: "Brussels, Belgium" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "English" }));
    fireEvent.change(screen.getByLabelText(/^Availability/), {
      target: { value: "Weekday evenings" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /^I agree that European Resolve stores/,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Application sent" }),
      ).toBeInTheDocument();
    });

    const successHeading = screen.getByRole("heading", {
      name: "Application sent",
    });
    expect(successHeading).toHaveFocus();
    expect(
      screen.getByText(
        "Thanks, we received your application for Event volunteer. We will contact you by email.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Send application" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Event volunteer" }),
    ).toBeInTheDocument();

    const postCalls = calls.filter((c) =>
      c.url.endsWith("/volunteer-applications"),
    );
    expect(postCalls).toHaveLength(1);
    const post = postCalls[0]!;
    expect(post.url).toBe(`${BACKEND_URL}/volunteer-applications`);
    expect(post.init?.method).toBe("POST");
    const headers = post.init?.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(String(post.init?.body))).toEqual({
      position: "Event volunteer",
      name: "Ada Lovelace",
      email: "ada@example.org",
      cityCountry: "Brussels, Belgium",
      languages: ["en"],
      helpAreas: [],
      availability: "Weekday evenings",
      consent: true,
      website: "",
    });
  });
});

describe("fields and payload (FORM-01, D-16)", () => {
  it("submits without availability when left blank", async () => {
    const { calls } = stubBackend({ positions: [P_EVENT], submitStatus: 201 });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await waitFor(() => {
      expect(screen.getByLabelText("Position")).toHaveValue("Event volunteer");
    });
    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Ada Lovelace" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.org" },
    });
    fireEvent.change(screen.getByLabelText("City and country"), {
      target: { value: "Brussels, Belgium" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "English" }));
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /^I agree that European Resolve stores/,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Application sent" })).toBeInTheDocument();
    });
    const body = JSON.parse(
      String(
        calls.find((c) => c.url.endsWith("/volunteer-applications"))?.init?.body,
      ),
    );
    expect(body).not.toHaveProperty("availability");
    expect(body.helpAreas).toEqual([]);
  });


  it("sends optional fields trimmed and fixed-order arrays", async () => {
    const { calls } = stubBackend({ positions: [P_EVENT], submitStatus: 201 });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequired();
    fireEvent.change(screen.getByLabelText("Phone (optional)"), {
      target: { value: " +32 470 00 00 00 " },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Ukrainian" }));
    fireEvent.change(screen.getByLabelText(/Anything else you'd like/i), {
      target: { value: " I design posters " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Application sent" })).toBeInTheDocument();
    });
    const body = JSON.parse(
      String(
        calls.find((c) => c.url.endsWith("/volunteer-applications"))?.init?.body,
      ),
    );
    expect(body.phone).toBe("+32 470 00 00 00");
    expect(body.helpAreas).toEqual([]);
    expect(body.languages).toEqual(["en", "uk"]);
    expect(body.helpNote).toBe("I design posters");
  });

  it("omits blank optional fields and does not submit when honeypot is filled", async () => {
    const { calls } = stubBackend({ submitStatus: 201 });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequired();
    fireEvent.change(screen.getByLabelText("Phone (optional)"), {
      target: { value: "   " },
    });
    fireEvent.change(screen.getByLabelText(/Anything else you'd like/i), {
      target: { value: "  " },
    });
    const honeypot = document.querySelector('input[name="website"]') as HTMLInputElement;
    fireEvent.change(honeypot, { target: { value: "spam" } });
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: "Application sent" }),
      ).not.toBeInTheDocument();
    });
    expect(
      calls.find((c) => c.url.endsWith("/volunteer-applications")),
    ).toBeUndefined();
    expect(screen.getByRole("button", { name: "Send application" })).toBeInTheDocument();
  });
});

describe("consent and privacy (FORM-02)", () => {
  it("has one consent checkbox and no newsletter", async () => {
    stubBackend({ positions: [P_EVENT] });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await waitFor(() => {
      expect(screen.getByLabelText("Position")).toBeInTheDocument();
    });
    expect(screen.getAllByRole("checkbox")).toHaveLength(6);
    expect(screen.queryByText(/newsletter/i)).toBeNull();
    const consent = screen.getByRole("checkbox", {
      name: /^I agree that European Resolve stores/,
    });
    expect(consent).not.toBeChecked();
    const privacy = screen.getByRole("link", { name: "Read our privacy policy" });
    expect(privacy).toHaveAttribute("href", "/privacy");
  });
});

describe("client validation (D-16, D-18)", () => {
  it("blocks an empty submit with summary links in order", async () => {
    const { calls } = stubBackend({ positions: [P_EVENT, P_TRANSLATOR] });
    render(<VolunteerClient initialPositions={[P_EVENT, P_TRANSLATOR]} />);
    await waitFor(() => {
      expect(screen.getByLabelText("Position")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    expect(calls.filter((c) => c.url.endsWith("/volunteer-applications"))).toHaveLength(0);
    const summary = getSummary();
    expect(summary).toHaveFocus();
    const links = within(summary).getAllByRole("link");
    expect(links.map((a) => a.textContent)).toEqual([
      "Choose a position.",
      "Enter your name.",
      "Enter your email address.",
      "Enter your city and country.",
      "Choose at least one language.",
      "Tick this box so we can store your application.",
    ]);
    expect(screen.getByLabelText("Position")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Full name")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("City and country")).toHaveAttribute("aria-invalid", "true");
    expect(
      screen.getByRole("checkbox", { name: /^I agree that European Resolve stores/ }),
    ).toHaveAttribute("aria-invalid", "true");
    for (const lang of ["English", "French", "Dutch", "German", "Ukrainian"]) {
      expect(screen.getByRole("checkbox", { name: lang })).toHaveAttribute(
        "aria-invalid",
        "true",
      );
    }
  });

  it("treats whitespace as empty", async () => {
    stubBackend({ positions: [P_EVENT] });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await waitFor(() => {
      expect(screen.getByLabelText("Full name")).toBeInTheDocument();
    });
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "   " } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@example" } });
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    const summary = getSummary();
    expect(within(summary).getByRole("link", { name: "Enter your name." })).toBeInTheDocument();
    expect(
      within(summary).getByRole("link", {
        name: "Enter an email address like name@example.com.",
      }),
    ).toBeInTheDocument();
  });

  it("blocks unticked consent and refocuses on every submit", async () => {
    const { calls } = stubBackend({ positions: [P_EVENT] });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequired();
    const consent = screen.getByRole("checkbox", {
      name: /^I agree that European Resolve stores/,
    });
    fireEvent.click(consent);
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    const summary = getSummary();
    expect(within(summary).getAllByRole("link").map((a) => a.textContent)).toEqual([
      "Tick this box so we can store your application.",
    ]);
    expect(summary).toHaveFocus();
    fireEvent.focus(screen.getByLabelText("Full name"));
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    expect(getSummary()).toHaveFocus();
    expect(calls.filter((c) => c.url.endsWith("/volunteer-applications"))).toHaveLength(0);
  });

  it("clears a field error once valid", async () => {
    stubBackend({ positions: [P_EVENT] });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await waitFor(() => {
      expect(screen.getByLabelText("Full name")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    const nameInput = screen.getByLabelText("Full name");
    expect(nameInput).toHaveAttribute("aria-invalid", "true");
    fireEvent.change(nameInput, { target: { value: "Ada" } });
    expect(nameInput).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByText("Enter your name.")).not.toBeInTheDocument();
  });

  it("summary links focus controls", async () => {
    stubBackend({ positions: [P_EVENT] });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await waitFor(() => {
      expect(screen.getByLabelText("Full name")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    fireEvent.click(
      within(getSummary()).getByRole("link", { name: "Enter your name." }),
    );
    expect(screen.getByLabelText("Full name")).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    fireEvent.click(
      within(getSummary()).getByRole("link", { name: "Choose at least one language." }),
    );
    expect(screen.getByRole("checkbox", { name: "English" })).toHaveFocus();
  });
});

describe("send errors (D-18)", () => {
  it("network failure keeps entries", async () => {
    stubBackend({
      positions: [P_EVENT],
      submitReject: new TypeError("network"),
    });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequiredWithHelpEvent();
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(getSendErrorRegion()).toHaveFocus();
    });
    expect(
      screen.getByText(
        "We couldn't reach our server. Check your connection and try again.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toHaveValue("Ada Lovelace");
    expect(screen.getByLabelText("Email")).toHaveValue("ada@example.org");
    expect(screen.getByLabelText("City and country")).toHaveValue(
      "Brussels, Belgium",
    );
    expect(screen.getByLabelText(/^Availability/)).toHaveValue("Weekday evenings");
    expect(screen.getByRole("checkbox", { name: "English" })).toBeChecked();
    expect(
      screen.getByRole("checkbox", {
        name: /^I agree that European Resolve stores/,
      }),
    ).toBeChecked();
    expect(document.querySelector("[aria-invalid='true']")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Send application" }),
    ).toBeEnabled();
  });

  it("rate limit", async () => {
    stubBackend({ positions: [P_EVENT], submitStatus: 429 });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequiredWithHelpEvent();
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(
        screen.getByText(
          "Too many applications came from your connection. Try again in an hour.",
        ),
      ).toBeInTheDocument();
    });
  });

  it("server error", async () => {
    stubBackend({
      positions: [P_EVENT],
      submitStatus: 503,
      submitBody: { error: "storage_unavailable" },
    });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequiredWithHelpEvent();
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(
        screen.getByText(/Something went wrong on our side/),
      ).toBeInTheDocument();
    });
    expect(screen.getByText("info[at]european-resolve.org")).toBeInTheDocument();
  });

  it("refocuses on a repeated failure", async () => {
    stubBackend({
      positions: [P_EVENT],
      submitQueue: [
        { status: 503, body: { error: "storage_unavailable" } },
        { status: 503, body: { error: "storage_unavailable" } },
      ],
    });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequiredWithHelpEvent();
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(getSendErrorRegion()).toHaveFocus();
    });
    fireEvent.focus(screen.getByLabelText("Full name"));
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(getSendErrorRegion()).toHaveFocus();
    });
  });

  it("sending state blocks a double submit", async () => {
    let resolvePost!: (value: unknown) => void;
    const postPromise = new Promise((resolve) => {
      resolvePost = resolve;
    });
    const { calls } = stubBackend({
      positions: [P_EVENT],
      holdSubmit: { promise: postPromise, resolve: resolvePost },
    });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequiredWithHelpEvent();
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    });
    const form = screen.getByRole("button", { name: "Sending…" }).closest("form")!;
    fireEvent.submit(form);
    resolvePost({
      ok: true,
      status: 201,
      json: async () => ({ id: "abc" }),
    });
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Application sent" }),
      ).toHaveFocus();
    });
    expect(calls.filter((c) => c.url.endsWith("/volunteer-applications"))).toHaveLength(1);
  });

  it("recovers after a failure", async () => {
    stubBackend({
      positions: [P_EVENT],
      submitQueue: [
        { status: 503, body: { error: "storage_unavailable" } },
        { status: 201, body: { id: "x" } },
      ],
    });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequiredWithHelpEvent();
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(getSendErrorRegion()).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Application sent" }),
      ).toBeInTheDocument();
    });
  });
});


describe("server field errors (D-18)", () => {
  it("maps email format to inline and summary", async () => {
    stubBackend({
      positions: [P_EVENT],
      submitStatus: 400,
      submitBody: { error: "validation_failed", fields: { email: "format" } },
    });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequiredWithHelpEvent();
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(getSummary()).toHaveFocus();
    });
    expect(
      screen.getAllByText("Enter an email address like name@example.com."),
    ).toHaveLength(2);
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(
      screen.queryByRole("heading", { name: "Your application was not sent" }),
    ).not.toBeInTheDocument();
    expect(
      within(getSummary()).getByRole("link", {
        name: "Enter an email address like name@example.com.",
      }),
    ).toBeInTheDocument();
  });

  it("maps helpAreas enum to summary when the server rejects the payload", async () => {
    stubBackend({
      positions: [P_EVENT],
      submitStatus: 400,
      submitBody: { error: "validation_failed", fields: { helpAreas: "enum" } },
    });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequiredWithHelpEvent();
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(getSummary()).toHaveFocus();
    });
    expect(
      within(getSummary()).getByRole("link", { name: "Check this answer." }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Events" })).toBeNull();
  });

  it("maps name pattern to enter your name", async () => {
    stubBackend({
      positions: [P_EVENT],
      submitStatus: 400,
      submitBody: { error: "validation_failed", fields: { name: "pattern" } },
    });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequiredWithHelpEvent();
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(screen.getAllByText("Enter your name.").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("shows send error for unknown website field", async () => {
    stubBackend({
      positions: [P_EVENT],
      submitStatus: 400,
      submitBody: { error: "validation_failed", fields: { website: "const" } },
    });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await fillRequiredWithHelpEvent();
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(getSendErrorRegion()).toHaveFocus();
    });
    expect(
      screen.getByText(/Something went wrong on our side/),
    ).toBeInTheDocument();
  });
});

describe("closed position (D-15)", () => {
  it("refetches and resets", async () => {
    const { calls } = stubBackend({
      positionQueue: [[P_EVENT, P_TRANSLATOR], [P_TRANSLATOR]],
      submitQueue: [
        {
          status: 400,
          body: { error: "validation_failed", fields: { position: "enum" } },
        },
        { status: 201, body: { id: "x" } },
      ],
    });
    render(<VolunteerClient initialPositions={[P_EVENT, P_TRANSLATOR]} />);
    await waitFor(() => {
      expect(screen.getByLabelText("Position")).toBeInTheDocument();
    });
    const select = screen.getByLabelText("Position");
    fireEvent.change(select, { target: { value: "Event volunteer" } });
    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Ada Lovelace" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.org" },
    });
    fireEvent.change(screen.getByLabelText("City and country"), {
      target: { value: "Brussels, Belgium" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "English" }));
    fireEvent.change(screen.getByLabelText(/^Availability/), {
      target: { value: "Weekday evenings" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /^I agree that European Resolve stores/,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(
        screen.getAllByText(
          "This position is no longer open. Choose another one.",
        ).length,
      ).toBeGreaterThanOrEqual(1);
    });
    expect(getSummary()).toHaveFocus();
    expect(select).toHaveValue("Translator");
    expect(screen.getByLabelText("Full name")).toHaveValue("Ada Lovelace");
    expect(calls.filter((c) => c.url.endsWith("/positions")).length).toBeGreaterThanOrEqual(2);
    expect(
      calls.findLast((c) => c.url.endsWith("/positions"))?.init?.cache,
    ).toBe("no-store");
    fireEvent.change(select, { target: { value: "Translator" } });
    await waitFor(() => {
      expect(screen.getByLabelText("Position")).toHaveValue("Translator");
    });
    stubBackend({
      positionQueue: [[P_TRANSLATOR], [P_TRANSLATOR]],
      submitQueue: [{ status: 201, body: { id: "x" } }],
    });
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(
        screen.getByText(
          "Thanks, we received your application for Translator. We will contact you by email.",
        ),
      ).toBeInTheDocument();
    });
  });

  it("shows the notice when nothing is left open", async () => {
    stubBackend({
      positionQueue: [[P_EVENT, P_TRANSLATOR], []],
      submitStatus: 400,
      submitBody: { error: "validation_failed", fields: { position: "enum" } },
    });
    render(<VolunteerClient initialPositions={[P_EVENT, P_TRANSLATOR]} />);
    await fillRequiredWithHelpEvent("Event volunteer");
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "No open positions right now" }),
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: "Send application" })).toBeNull();
  });

  it("keeps the list when the refetch fails", async () => {
    stubBackend({
      positionQueue: [
        [P_EVENT, P_TRANSLATOR],
        { fail: true, status: 503 },
      ],
      submitStatus: 400,
      submitBody: { error: "validation_failed", fields: { position: "enum" } },
    });
    render(<VolunteerClient initialPositions={[P_EVENT, P_TRANSLATOR]} />);
    await fillRequiredWithHelpEvent("Event volunteer");
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    await waitFor(() => {
      expect(
        screen.getAllByText(
          "This position is no longer open. Choose another one.",
        ).length,
      ).toBeGreaterThanOrEqual(1);
    });
    expect(
      screen.getByRole("heading", { level: 3, name: "Event volunteer" }),
    ).toBeInTheDocument();
  });
});

describe("form affordances", () => {
  it("mirrors backend limits", async () => {
    stubBackend({ positions: [P_EVENT] });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await waitFor(() => {
      expect(screen.getByLabelText("Full name")).toBeInTheDocument();
    });
    expect(screen.getByLabelText("Full name")).toHaveAttribute("maxLength", "100");
    expect(screen.getByLabelText("Email")).toHaveAttribute("maxLength", "254");
    expect(screen.getByLabelText("Phone (optional)")).toHaveAttribute("maxLength", "30");
    expect(screen.getByLabelText("City and country")).toHaveAttribute("maxLength", "100");
    expect(screen.getByLabelText(/Anything else you'd like/i)).toHaveAttribute(
      "maxLength",
      "1000",
    );
    expect(screen.getByLabelText(/^Availability/)).toHaveAttribute("maxLength", "500");
  });

  it("hides the honeypot from people", async () => {
    stubBackend({ positions: [P_EVENT] });
    render(<VolunteerClient initialPositions={[P_EVENT]} />);
    await waitFor(() => {
      expect(document.querySelector('input[name="website"]')).toBeInTheDocument();
    });
    const honeypot = document.querySelector('input[name="website"]') as HTMLInputElement;
    expect(honeypot.tabIndex).toBe(-1);
    expect(honeypot).toHaveAttribute("autocomplete", "off");
    expect(honeypot.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it("is safe before hydration", () => {
    const html = renderToStaticMarkup(
      <VolunteerClient initialPositions={[P_EVENT]} />,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    expect(container.querySelector('button[type="submit"]')).toHaveAttribute("disabled");
    const form = container.querySelector("form");
    expect(form).toHaveAttribute("method", "post");
    expect(form?.getAttribute("action")).toBeNull();
    expect(html).toContain("The application form needs JavaScript.");
    expect(html).toContain("info[at]european-resolve.org");
  });
});