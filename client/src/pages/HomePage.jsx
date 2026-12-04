import { useState } from "react";
import { Link } from "react-router-dom";
import streetHeroImg from "../assets/bengaluru-street-hero.jpg";
import TicketSupportPanel, {
  SAMPLE_TIMELINE,
  TimelineList,
} from "../components/TicketSupportPanel.jsx";

export default function HomePage({ user = null, savedTickets = [] }) {
  const [showSampleTracking, setShowSampleTracking] = useState(false);

  const isSignedIn = Boolean(user);
  const hasSavedReports =
    isSignedIn && Array.isArray(savedTickets) && savedTickets.length > 0;
  const latestTicket = hasSavedReports ? savedTickets[0] : null;

  return (
    <main className="home-main">
      <section className="home-hero" aria-labelledby="home-hero-heading">
        <div className="container home-hero-grid">
          <div className="home-hero-copy">
            <h1 id="home-hero-heading" className="home-hero-title">
              Missed a garbage pickup?
            </h1>
            <p className="home-hero-subtitle">
              Tell your Bengaluru ward crew what happened and share a nearby
              landmark so missed waste gets cleared faster.
            </p>
            <div className="home-hero-actions">
              <Link to="/report" className="btn btn-primary home-cta">
                Report a missed pickup
              </Link>
            </div>
          </div>

          <div className="home-hero-media">
            <img
              src={streetHeroImg}
              alt="Bengaluru neighborhood street with a forest-green waste collection vehicle, covered bins, and an elevated Namma Metro viaduct"
              className="home-hero-image"
            />
          </div>
        </div>
      </section>

      <section
        className="container home-next-section"
        aria-labelledby="home-next-heading"
      >
        {hasSavedReports ? (
          <div className="home-next-wrap">
            <div className="home-section-row">
              <div className="home-section-head">
                <h2 id="home-next-heading" className="home-section-title">
                  My reports
                </h2>
                <p className="home-section-desc">
                  Your latest missed-pickup ticket and ward progress.
                </p>
              </div>
              <Link to="/my-reports" className="btn btn-secondary">
                View all ({savedTickets.length})
              </Link>
            </div>
            <TicketSupportPanel latestTicket={latestTicket} />
          </div>
        ) : (
          <div className="home-next-wrap">
            <div className="card tracking-card">
              <div className="tracking-card-top">
                <div>
                  <h2 id="home-next-heading" className="home-section-title">
                    {isSignedIn
                      ? "My reports"
                      : "Follow your pickup after reporting"}
                  </h2>
                  <p className="home-section-desc">
                    {isSignedIn
                      ? "You have not submitted any reports yet. Use Report a missed pickup to create your first ticket."
                      : "Every submitted report gets a ticket number and clear ward updates from assignment to clearance."}
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary tracking-toggle-btn"
                  aria-expanded={showSampleTracking}
                  onClick={() => setShowSampleTracking((prev) => !prev)}
                >
                  {showSampleTracking
                    ? "Hide sample tracking"
                    : "See how tracking works"}
                </button>
              </div>

              {showSampleTracking && (
                <div className="sample-tracking-box">
                  <div className="ticket-head">
                    <div className="sample-ticket-meta">
                      <span className="status-pill neutral">Sample ticket</span>
                      <span className="ticket-number">NCB-2026-0418</span>
                    </div>
                    <span className="status-pill amber">In progress</span>
                  </div>

                  <p className="ticket-landmark">Kengeri bus stop</p>
                  <p className="ticket-summary">
                    Morning collection vehicle skipped the service lane behind
                    Kengeri bus stop.
                  </p>

                  <TimelineList steps={SAMPLE_TIMELINE} />
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
