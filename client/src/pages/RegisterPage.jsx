import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

export default function RegisterPage({ onRegisterSuccess }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/";

  async function handleSubmit(event) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Please choose a password of at least 6 characters.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.message || "Could not create account. Please try again.");
        setSubmitting(false);
        return;
      }

      await onRegisterSuccess(data.user);
      navigate(redirectTo, { replace: true });
    } catch {
      setError("Network error while registering. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className="container auth-main">
      <div className="auth-container">
        <section className="card" aria-labelledby="register-heading">
          <h1 id="register-heading" className="auth-title">
            Register
          </h1>
          <p className="auth-subtitle">
            {redirectTo === "/report"
              ? "Create a citizen account to submit your draft report and track its ticket."
              : "Create a citizen account to report missed pickups and track ward progress."}
          </p>

          <form className="report-form" onSubmit={handleSubmit} noValidate>
            {error && (
              <div className="form-alert" role="alert">
                {error}
              </div>
            )}

            <div className="field-group">
              <label className="field-label" htmlFor="register-name">
                Full name
              </label>
              <input
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                className="field-input"
                placeholder="e.g. Asha Rao"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="register-email">
                Email
              </label>
              <input
                id="register-email"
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
              <label className="field-label" htmlFor="register-password">
                Password
              </label>
              <input
                id="register-password"
                name="password"
                type="password"
                autoComplete="new-password"
                className="field-input"
                placeholder="At least 6 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <p className="field-hint">
                Public registration creates a citizen account.
              </p>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? "Creating account..." : "Create account"}
              </button>
            </div>
          </form>

          <p className="auth-switch">
            Already registered?{" "}
            <Link to="/login" state={{ from: redirectTo }}>
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}

