import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { TimelineList } from "../components/TicketSupportPanel.jsx";

function formatDate(dateString) {
  if (!dateString) return "";
  return new Date(dateString).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getStatusPillClass(status = "") {
  const normalized = status.toLowerCase();
  if (
    normalized.includes("completed") ||
    normalized.includes("resolved") ||
    normalized.includes("closed") ||
    normalized.includes("submitted")
  ) {
    return normalized.includes("submitted")
      ? "status-pill neutral"
      : "status-pill green";
  }
  return "status-pill amber";
}

function ReportRow({ report }) {
  const [expanded, setExpanded] = useState(false);
  const timeline = Array.isArray(report.timeline) ? report.timeline : [];

  return (
    <article className="card my-report-card">
      <div className="my-report-top">
        <div>
          <div className="my-report-meta">
            <span className="ticket-number">{report.ticketNumber}</span>
            <span className={getStatusPillClass(report.status)}>
              {report.status}
            </span>
          </div>
          <h2 className="my-report-landmark">{report.landmark}</h2>
        </div>

        <span className="my-report-date">{formatDate(report.createdAt)}</span>
      </div>

      <p className="my-report-desc">{report.description}</p>

      {timeline.length > 0 && (
        <div className="my-report-actions">
          <button
            type="button"
            className="btn btn-secondary details-btn-inline"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? "Hide details" : "View details"}
          </button>
        </div>
      )}

      {expanded && timeline.length > 0 && (
        <div className="side-panel-body">
          <TimelineList steps={timeline} />
        </div>
      )}
    </article>
  );
}

export default function MyReportsPage({
  user,
  authLoading,
  savedTickets = [],
  reportsLoading = false,
  reportsError = "",
  onRefreshReports,
}) {
  if (!authLoading && !user) {
    return <Navigate to="/login" state={{ from: "/my-reports" }} replace />;
  }

  return (
    <main className="container main-content">
      <div className="my-reports-header">
        <div>
          <h1 className="my-reports-title">My reports</h1>
          <p className="my-reports-subtitle">
            {user
              ? `Signed in as ${user.name} (${user.email})`
              : "Loading your account..."}
          </p>
        </div>

        <div className="my-reports-head-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onRefreshReports}
            disabled={reportsLoading}
          >
            {reportsLoading ? "Refreshing..." : "Refresh"}
          </button>
          <Link to="/report" className="btn btn-primary">
            Report a missed pickup
          </Link>
        </div>
      </div>

      {reportsError && (
        <div className="form-alert my-reports-alert" role="alert">
          {reportsError}
        </div>
      )}

      {savedTickets.length === 0 ? (
        <section className="card empty-reports-card">
          <h2 className="review-title">No saved reports yet</h2>
          <p className="review-note">
            When you submit a missed-pickup report, your ticket number and
            status updates will appear here.
          </p>
          <Link to="/report" className="btn btn-primary">
            Report a missed pickup
          </Link>
        </section>
      ) : (
        <div className="my-reports-list">
          {savedTickets.map((report) => (
            <ReportRow key={report.ticketNumber} report={report} />
          ))}
        </div>
      )}
    </main>
  );
}

