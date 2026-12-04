import { Link } from "react-router-dom";
import HeroBanner from "../components/HeroBanner.jsx";
import ComplaintForm from "../components/ComplaintForm.jsx";
import DraftPreviewCard from "../components/DraftPreviewCard.jsx";
import TicketSupportPanel from "../components/TicketSupportPanel.jsx";

function formatDate(dateString) {
  if (!dateString) return "";
  return new Date(dateString).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function ReportPage({
  user,
  whatHappened,
  nearbyLandmark,
  errors,
  isPreviewing,
  isSubmitting,
  submitError,
  submittedReport,
  latestTicket,
  onWhatHappenedChange,
  onLandmarkChange,
  onPreviewSubmit,
  onEdit,
  onSubmitReport,
  onStartNewReport,
}) {
  return (
    <>
      <HeroBanner />

      <main className="container main-content">
        <div className="content-grid">
          {submittedReport ? (
            <section
              className="card"
              aria-labelledby="report-submitted-heading"
            >
              <div className="review-header">
                <div>
                  <h2 id="report-submitted-heading" className="review-title">
                    Report submitted
                  </h2>
                  <p className="submitted-ticket-line">
                    Ticket number:{" "}
                    <strong className="ticket-number-highlight">
                      {submittedReport.ticketNumber}
                    </strong>
                  </p>
                </div>
                <span className="status-pill green">
                  {submittedReport.status}
                </span>
              </div>

              <dl className="review-list">
                <div className="review-item">
                  <dt>What happened?</dt>
                  <dd>{submittedReport.description}</dd>
                </div>

                <div className="review-item">
                  <dt>Nearby landmark</dt>
                  <dd>{submittedReport.landmark}</dd>
                </div>

                <div className="review-item">
                  <dt>Submitted on</dt>
                  <dd>{formatDate(submittedReport.createdAt)}</dd>
                </div>
              </dl>

              <div className="form-actions">
                <Link to="/my-reports" className="btn btn-primary">
                  View My reports
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onStartNewReport}
                >
                  Report another pickup
                </button>
              </div>
            </section>
          ) : isPreviewing ? (
            <DraftPreviewCard
              whatHappened={whatHappened.trim()}
              nearbyLandmark={nearbyLandmark.trim()}
              user={user}
              isSubmitting={isSubmitting}
              submitError={submitError}
              onEdit={onEdit}
              onSubmitReport={onSubmitReport}
            />
          ) : (
            <ComplaintForm
              whatHappened={whatHappened}
              nearbyLandmark={nearbyLandmark}
              errors={errors}
              onWhatHappenedChange={onWhatHappenedChange}
              onLandmarkChange={onLandmarkChange}
              onSubmit={onPreviewSubmit}
            />
          )}

          <TicketSupportPanel latestTicket={latestTicket} />
        </div>
      </main>
    </>
  );
}
