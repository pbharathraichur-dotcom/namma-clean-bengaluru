import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

export default function LoginPage({ onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/";

  async function handleSubmit(event) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.message || "Could not sign in. Please try again.");
        setSubmitting(false);
        return;
      }

      await onLoginSuccess(data.user);
      navigate(redirectTo, { replace: true });
    } catch {
      setError("Network error while signing in. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className="container auth-main">
      <div className="auth-container">
        <section className="card" aria-labelledby="login-heading">
          <h1 id="login-heading" className="auth-title">
            Sign in
          </h1>
          <p className="auth-subtitle">
            {redirectTo === "/report"
              ? "Sign in to submit your missed-pickup report. Your draft will stay ready."
              : "Sign in to submit reports and view your Bengaluru pickup tickets."}
          </p>

          <form className="report-form" onSubmit={handleSubmit} noValidate>
            {error && (
              <div className="form-alert" role="alert">
                {error}
              </div>
            )}

            <div className="field-group">
              <label className="field-label" htmlFor="login-email">
                Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                className="field-input"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                className="field-input"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? "Signing in..." : "Sign in"}
              </button>
            </div>
          </form>

          <p className="auth-switch">
            New to NammaClean Bengaluru?{" "}
            <Link to="/register" state={{ from: redirectTo }}>
              Create a citizen account
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}

