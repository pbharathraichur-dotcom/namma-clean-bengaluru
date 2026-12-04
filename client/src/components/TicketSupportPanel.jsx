import { useState } from "react";

export const SAMPLE_TIMELINE = [
  {
    id: "reported",
    title: "Pickup missed reported",
    time: "08:40 AM",
    note: "Logged for service lane behind the bus shelter.",
    state: "done",
  },
  {
    id: "assigned",
    title: "Assigned to ward crew",
    time: "09:05 AM",
    note: "Routed to Ward 159 sanitation supervisor.",
    state: "done",
  },
  {
    id: "en-route",
    title: "Crew en route",
    time: "10:15 AM",
    note: "Auto-tipper diverted toward Kengeri bus stop.",
    state: "current",
  },
  {
    id: "resolved",
    title: "Pickup completed",
    time: "Pending",
    note: "Closed after clearance confirmation.",
    state: "upcoming",
  },
];

function getStatusPillClass(status = "") {
  const normalized = status.toLowerCase();
  if (
    normalized.includes("completed") ||
    normalized.includes("resolved") ||
    normalized.includes("closed")
  ) {
    return "status-pill green";
  }
  return "status-pill amber";
}

export function TimelineList({ steps }) {
  return (
    <ol className="compact-timeline">
      {steps.map((step) => (
        <li
          key={step.id || step.title}
          className={`compact-timeline-item ${step.state || "upcoming"}`}
        >
          <span className="timeline-dot" aria-hidden="true" />
          <div>
            <div className="timeline-label-row">
              <span className="timeline-step-title">{step.title}</span>
              {step.time && (
                <span className="timeline-step-time">{step.time}</span>
              )}
            </div>
            {step.note && <p className="timeline-step-note">{step.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function TicketSupportPanel({ latestTicket = null }) {
  const [showDetails, setShowDetails] = useState(false);
  const [showExample, setShowExample] = useState(false);

  if (latestTicket) {
    const timelineSteps = Array.isArray(latestTicket.timeline)
      ? latestTicket.timeline
      : [];

    return (
      <aside className="card side-card" aria-labelledby="latest-ticket-heading">
        <div className="ticket-head">
          <span id="latest-ticket-heading" className="ticket-number">
            {latestTicket.ticketNumber}
          </span>
          <span className={getStatusPillClass(latestTicket.status)}>
            {latestTicket.status}
          </span>
        </div>

        <p className="ticket-landmark">{latestTicket.landmark}</p>
        {latestTicket.description && (
          <p className="ticket-summary">{latestTicket.description}</p>
        )}

        <button
          type="button"
          className="btn btn-secondary details-btn"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((prev) => !prev)}
        >
          {showDetails ? "Hide details" : "View details"}
        </button>

        {showDetails && (
          <div className="side-panel-body">
            {timelineSteps.length > 0 ? (
              <TimelineList steps={timelineSteps} />
            ) : (
              <p className="ticket-summary">
                No status updates have been recorded yet.
              </p>
            )}
          </div>
        )}
      </aside>
    );
  }

  return (
    <aside className="card side-card" aria-label="Sample ticket reference">
      <button
        type="button"
        className="expand-toggle"
        aria-expanded={showExample}
        onClick={() => setShowExample((prev) => !prev)}
      >
        <span>
          <span className="expand-toggle-title">See an example ticket</span>
          <span className="expand-toggle-sub">
            Preview how ward status updates appear once saved
          </span>
        </span>
        <svg
          className={`chevron-icon${showExample ? " open" : ""}`}
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {showExample && (
        <div className="side-panel-body">
          <div className="ticket-head">
            <span className="ticket-number">NCB-2026-0418</span>
            <span className="status-pill amber">In progress</span>
          </div>
          <p className="ticket-landmark">Kengeri bus stop</p>
          <p className="ticket-summary">
            Morning collection vehicle skipped the service lane behind Kengeri
            bus stop.
          </p>
          <TimelineList steps={SAMPLE_TIMELINE} />
        </div>
      )}
    </aside>
  );
}
