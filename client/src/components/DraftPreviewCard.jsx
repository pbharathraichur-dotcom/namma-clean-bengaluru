import { Link } from "react-router-dom";

export default function DraftPreviewCard({
  whatHappened,
  nearbyLandmark,
  user,
  isSubmitting = false,
  submitError = "",
  onEdit,
  onSubmitReport,
}) {
  return (
    <section className="card" aria-labelledby="review-report-heading">
      <div className="review-header">
        <h2 id="review-report-heading" className="review-title">
          Review your report
        </h2>
        <span className="status-pill amber">Unsaved draft</span>
      </div>

      <dl className="review-list">
        <div className="review-item">
          <dt>What happened?</dt>
          <dd>{whatHappened}</dd>
        </div>

        <div className="review-item">
          <dt>Nearby landmark</dt>
          <dd>{nearbyLandmark}</dd>
        </div>
      </dl>

      {submitError && (
        <div className="form-alert review-alert" role="alert">
          {submitError}
        </div>
      )}

      {!user && (
        <div className="auth-prompt-box">
          <p className="auth-prompt-text">
            Sign in or register as a citizen to submit this report and receive a
            tracking ticket number. Your draft will stay filled in when you
            return.
          </p>
          <div className="auth-prompt-links">
            <Link
              to="/login"
              state={{ from: "/report" }}
              className="btn btn-primary"
            >
              Sign in to submit
            </Link>
            <Link
              to="/register"
              state={{ from: "/report" }}
              className="btn btn-secondary"
            >
              Register
            </Link>
          </div>
        </div>
      )}

      <div className="form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onEdit}
          disabled={isSubmitting}
        >
          Edit
        </button>

        {user && onSubmitReport && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onSubmitReport}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Submitting..." : "Submit report"}
          </button>
        )}
      </div>
    </section>
  );
}
