import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import HeaderBar from "./components/HeaderBar.jsx";
import FooterBar from "./components/FooterBar.jsx";
import HomePage from "./pages/HomePage.jsx";
import ReportPage from "./pages/ReportPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import MyReportsPage from "./pages/MyReportsPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import OfficerPage from "./pages/OfficerPage.jsx";
const DRAFT_STORAGE_KEY = "nammaclean_draft";

function loadStoredDraft() {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) {
      return { whatHappened: "", nearbyLandmark: "", isPreviewing: false };
    }
    const parsed = JSON.parse(raw);
    return {
      whatHappened: typeof parsed.whatHappened === "string" ? parsed.whatHappened : "",
      nearbyLandmark:
        typeof parsed.nearbyLandmark === "string" ? parsed.nearbyLandmark : "",
      isPreviewing: Boolean(parsed.isPreviewing),
    };
  } catch {
    return { whatHappened: "", nearbyLandmark: "", isPreviewing: false };
  }
}

export default function App({
  initialUser = null,
  initialTickets = [],
}) {
  const [initialDraft] = useState(() => loadStoredDraft());
  const [health, setHealth] = useState({ status: "checking", details: null });
  const [user, setUser] = useState(initialUser);
  const [authLoading, setAuthLoading] = useState(initialUser === null);
  const [savedTickets, setSavedTickets] = useState(initialTickets);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState("");

  const [whatHappened, setWhatHappened] = useState(initialDraft.whatHappened);
  const [nearbyLandmark, setNearbyLandmark] = useState(
    initialDraft.nearbyLandmark
  );
  const [errors, setErrors] = useState({});
  const [isPreviewing, setIsPreviewing] = useState(initialDraft.isPreviewing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedReport, setSubmittedReport] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ whatHappened, nearbyLandmark, isPreviewing })
      );
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [whatHappened, nearbyLandmark, isPreviewing]);

  const checkHealth = useCallback(async () => {
    setHealth((prev) => ({ ...prev, status: "checking" }));
    try {
      const response = await fetch("/api/health");
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      if (data && data.ok) {
        setHealth({ status: "connected", details: data });
      } else {
        setHealth({ status: "disconnected", details: null });
      }
    } catch {
      setHealth({ status: "disconnected", details: null });
    }
  }, []);

  const fetchMyReports = useCallback(async () => {
    setReportsLoading(true);
    setReportsError("");
    try {
      const response = await fetch("/api/reports", {
        credentials: "include",
      });
      if (response.status === 401) {
        setSavedTickets([]);
        setReportsLoading(false);
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setReportsError(data.message || "Could not load your reports.");
        setReportsLoading(false);
        return;
      }
      setSavedTickets(Array.isArray(data.reports) ? data.reports : []);
    } catch {
      setReportsError("Network error while loading your reports.");
    } finally {
      setReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  useEffect(() => {
    if (initialUser !== null) {
      setAuthLoading(false);
      return;
    }

    let cancelled = false;

    async function loadSession() {
      try {
        const response = await fetch("/api/auth/me", {
          credentials: "include",
        });
        if (!response.ok) {
          if (!cancelled) setUser(null);
          return;
        }
        const data = await response.json();
        if (!cancelled) {
          const nextUser = data?.user || null;
          setUser(nextUser);
          if (nextUser) {
            fetchMyReports();
          }
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }

    loadSession();
    return () => {
      cancelled = true;
    };
  }, [fetchMyReports, initialUser]);

  async function handleAuthSuccess(loggedInUser) {
    setUser(loggedInUser);
    setSubmitError("");
    await fetchMyReports();
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Clear local session state even if network call fails
    }
    setUser(null);
    setSavedTickets([]);
    setSubmittedReport(null);
    setSubmitError("");
    navigate("/");
  }

  function handleWhatHappenedChange(value) {
    setWhatHappened(value);
    if (errors.whatHappened && value.trim()) {
      setErrors((prev) => ({ ...prev, whatHappened: "" }));
    }
  }

  function handleLandmarkChange(value) {
    setNearbyLandmark(value);
    if (errors.nearbyLandmark && value.trim()) {
      setErrors((prev) => ({ ...prev, nearbyLandmark: "" }));
    }
  }

  function handlePreviewSubmit(event) {
    event.preventDefault();
    const nextErrors = {};

    if (!whatHappened.trim()) {
      nextErrors.whatHappened =
        "Please describe what happened so the ward team knows which pickup was missed.";
    }

    if (!nearbyLandmark.trim()) {
      nextErrors.nearbyLandmark =
        "Please enter a nearby landmark (such as a bus stop, park gate, or cross road).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError("");
    setSubmittedReport(null);
    setIsPreviewing(true);
  }

  async function handleSubmitReport() {
    setSubmitError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          description: whatHappened.trim(),
          landmark: nearbyLandmark.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setSubmitError(
          data.message || "Could not submit your report. Please try again."
        );
        setIsSubmitting(false);
        return;
      }

      const created = data.report;
      setSubmittedReport(created);
      setSavedTickets((prev) => [created, ...prev]);
      setWhatHappened("");
      setNearbyLandmark("");
      setIsPreviewing(false);
      try {
        window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }
    } catch {
      setSubmitError("Network error while saving your report. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleStartNewReport() {
    setSubmittedReport(null);
    setSubmitError("");
    setErrors({});
    setWhatHappened("");
    setNearbyLandmark("");
    setIsPreviewing(false);
  }

  const latestTicket =
    user && Array.isArray(savedTickets) && savedTickets.length > 0
      ? savedTickets[0]
      : null;

  return (
    <div className="page-wrapper">
      <HeaderBar user={user} onLogout={handleLogout} />

      <Routes>
        <Route
          path="/"
          element={<HomePage user={user} savedTickets={savedTickets} />}
        />
        <Route
          path="/report"
          element={
            <ReportPage
              user={user}
              whatHappened={whatHappened}
              nearbyLandmark={nearbyLandmark}
              errors={errors}
              isPreviewing={isPreviewing}
              isSubmitting={isSubmitting}
              submitError={submitError}
              submittedReport={submittedReport}
              latestTicket={latestTicket}
              onWhatHappenedChange={handleWhatHappenedChange}
              onLandmarkChange={handleLandmarkChange}
              onPreviewSubmit={handlePreviewSubmit}
              onEdit={() => {
                setSubmitError("");
                setIsPreviewing(false);
              }}
              onSubmitReport={handleSubmitReport}
              onStartNewReport={handleStartNewReport}
            />
          }
        />
        <Route
          path="/login"
          element={<LoginPage onLoginSuccess={handleAuthSuccess} />}
        />
        <Route
          path="/register"
          element={<RegisterPage onRegisterSuccess={handleAuthSuccess} />}
        />
        <Route
          path="/my-reports"
          element={
            <MyReportsPage
              user={user}
              authLoading={authLoading}
              savedTickets={savedTickets}
              reportsLoading={reportsLoading}
              reportsError={reportsError}
              onRefreshReports={fetchMyReports}
            />
          }
        />
        <Route
          path="/admin"
          element={
            authLoading ? <p>Checking account…</p> :
              !user ? <Navigate to="/login" replace /> :
                user.role === "admin" ? <AdminPage /> :

                  <Navigate to="/my-reports" replace />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route
          path="/officer"
          element={
            authLoading ? <p>Checking account…</p> :
              !user ? <Navigate to="/login" replace /> :
                user.role === "officer" ? <OfficerPage /> :
                  <Navigate to="/my-reports" replace />
          }
        />
      </Routes>

      <FooterBar health={health} onRetry={checkHealth} />
    </div>
  );
}
