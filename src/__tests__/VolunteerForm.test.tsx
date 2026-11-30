import { describe, it, expect, vi, afterEach } from "vitest";
import {
  render,
  screen,
  cleanup,
  waitFor,
  fireEvent,
} from "@testing-library/react";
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

type RecordedCall = { url: string; init?: RequestInit };

function stubBackend(options: {
  positions?: unknown;
  submitStatus?: number;
  submitBody?: unknown;
}) {
  const calls: RecordedCall[] = [];
  const fn = vi.fn((url: string, init?: RequestInit) => {
    calls.push({ url, init });
    if (url.endsWith("/positions")) {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          positions: options.positions ?? [P_EVENT],
        }),
      });
    }
    if (url.endsWith("/volunteer-applications")) {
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
    fireEvent.change(screen.getByLabelText("Availability"), {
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