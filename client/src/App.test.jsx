import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import App from "./App.jsx";

function createFetchMock({
  initialUser = null,
  initialReports = [],
} = {}) {
  let currentUser = initialUser;
  let reports = [...initialReports];

  return vi.fn(async (url, options = {}) => {
    const method = (options.method || "GET").toUpperCase();
    const body = options.body ? JSON.parse(options.body) : null;

    if (url === "/api/health") {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          status: "connected",
          dbConnected: true,
          dbStatus: "connected",
        }),
      };
    }

    if (url === "/api/auth/me") {
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, user: currentUser }),
      };
    }

    if (url === "/api/auth/login" && method === "POST") {
      currentUser = {
        id: "user-1",
        name: "Asha Rao",
        email: body.email,
        role: "citizen",
      };
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, user: currentUser }),
      };
    }

    if (url === "/api/auth/register" && method === "POST") {
      currentUser = {
        id: "user-1",
        name: body.name,
        email: body.email,
        role: "citizen",
      };
      return {
        ok: true,
        status: 201,
        json: async () => ({ ok: true, user: currentUser }),
      };
    }

    if (url === "/api/auth/logout" && method === "POST") {
      currentUser = null;
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true }),
      };
    }

    if (url === "/api/reports" && method === "GET") {
      if (!currentUser) {
        return {
          ok: false,
          status: 401,
          json: async () => ({ ok: false, message: "Please sign in." }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, reports }),
      };
    }

    if (url === "/api/reports" && method === "POST") {
      if (!currentUser) {
        return {
          ok: false,
          status: 401,
          json: async () => ({ ok: false, message: "Please sign in." }),
        };
      }
      const created = {
        id: "rep-1",
        citizenId: currentUser.id,
        ticketNumber: "NCB-2026-123456",
        description: body.description,
        landmark: body.landmark,
        status: "Submitted",
        createdAt: "2026-12-04T16:30:00.000Z",
        timeline: [
          {
            id: "submitted",
            title: "Report submitted",
            time: "09:30 PM",
            note: `Logged for ${body.landmark}.`,
            state: "done",
          },
        ],
      };
      reports = [created, ...reports];
      return {
        ok: true,
        status: 201,
        json: async () => ({ ok: true, report: created }),
      };
    }

    return {
      ok: false,
      status: 404,
      json: async () => ({ ok: false, message: "Not found" }),
    };
  });
}

function renderApp(initialEntries = ["/"]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <App />
    </MemoryRouter>
  );
}

describe("NammaClean Bengaluru citizen auth and report submission flow", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("preserves draft across sign-in from preview, submits report, and shows My reports", async () => {
    const fetchMock = createFetchMock();
    vi.stubGlobal("fetch", fetchMock);

    renderApp(["/"]);

    await waitFor(() => {
      expect(screen.getByText("Backend connected")).toBeInTheDocument();
    });

    // Signed-out header shows Sign in / Register and hides My reports
    expect(screen.getByRole("link", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Register" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "My reports" })
    ).not.toBeInTheDocument();

    // Home CTA uses "Report a missed pickup"
    const heroCta = screen
      .getAllByRole("link", { name: "Report a missed pickup" })
      .find((el) => el.classList.contains("home-cta"));
    fireEvent.click(heroCta);

    // Fill complaint -> Preview -> Edit -> Preview
    fireEvent.change(screen.getByLabelText("What happened?"), {
      target: { value: "Missed pickup for two days" },
    });
    fireEvent.change(screen.getByLabelText("Nearby landmark"), {
      target: { value: "Kengeri bus stop" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Preview report" }));

    expect(
      screen.getByRole("heading", { name: "Review your report" })
    ).toBeInTheDocument();
    expect(screen.getByText("Unsaved draft")).toBeInTheDocument();

    // Sign in from preview
    fireEvent.click(screen.getByRole("link", { name: "Sign in to submit" }));
    expect(
      screen.getByRole("heading", { name: "Sign in" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "asha@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    // Returned to /report preview with draft still filled in
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Review your report" })
      ).toBeInTheDocument();
    });
    expect(screen.getByText("Missed pickup for two days")).toBeInTheDocument();
    expect(screen.getByText("Kengeri bus stop")).toBeInTheDocument();

    // Edit from preview to "three days", preview again, and submit
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("What happened?"), {
      target: { value: "Missed pickup for three days" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Preview report" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Report submitted" })
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText("NCB-2026-123456", {
        selector: ".ticket-number-highlight",
      })
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Submitted").length
    ).toBeGreaterThanOrEqual(1);

    // Header now shows My reports; visit My reports and view timeline
    const myReportsLink = screen.getByRole("link", { name: "My reports" });
    fireEvent.click(myReportsLink);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "My reports" })
      ).toBeInTheDocument();
    });
    expect(screen.getByText("NCB-2026-123456")).toBeInTheDocument();
    expect(
      screen.getByText("Missed pickup for three days")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View details" }));
    expect(screen.getByText("Report submitted")).toBeInTheDocument();

    // Sign out clears My reports from header
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => {
      expect(
        screen.queryByRole("link", { name: "My reports" })
      ).not.toBeInTheDocument();
    });
  });

  it("allows public registration and keeps draft when registering from preview", async () => {
    const fetchMock = createFetchMock();
    vi.stubGlobal("fetch", fetchMock);

    renderApp(["/report"]);

    fireEvent.change(screen.getByLabelText("What happened?"), {
      target: { value: "Wet waste bin skipped" },
    });
    fireEvent.change(screen.getByLabelText("Nearby landmark"), {
      target: { value: "Indiranagar Metro" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Preview report" }));

    fireEvent.click(screen.getByRole("link", { name: "Sign in to submit" }));
    fireEvent.click(
      screen.getByRole("link", { name: "Create a citizen account" })
    );

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Meera Nair" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "meera@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "Secret123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Submit report" })
      ).toBeInTheDocument();
    });
    expect(screen.getByText("Wet waste bin skipped")).toBeInTheDocument();
    expect(screen.getByText("Indiranagar Metro")).toBeInTheDocument();
  });

  it("validates empty fields on /report", () => {
    vi.stubGlobal("fetch", createFetchMock());
    renderApp(["/report"]);

    fireEvent.click(screen.getByRole("button", { name: "Preview report" }));

    expect(
      screen.getByText(
        "Please describe what happened so the ward team knows which pickup was missed."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Please enter a nearby landmark (such as a bus stop, park gate, or cross road)."
      )
    ).toBeInTheDocument();
  });
});
