export default function FooterBar({ health, onRetry }) {
  const statusClass =
    health.status === "connected"
      ? "footer-health connected"
      : health.status === "disconnected"
      ? "footer-health disconnected"
      : "footer-health";

  return (
    <footer className="site-footer">
      <div className="container site-footer-inner">
        <span>NammaClean Bengaluru · Citizen Waste Pickup Portal</span>

        <div className={statusClass} role="status" aria-live="polite">
          <span className="footer-health-dot" aria-hidden="true" />
          <span>
            {health.status === "connected" && "Backend connected"}
            {health.status === "checking" && "Checking backend..."}
            {health.status === "disconnected" && "Backend disconnected"}
          </span>
          {health.status === "connected" && health.details && (
            <span className="footer-route-note">
              · {health.details.dbConnected ? "MongoDB ready" : "MongoDB not configured"}
            </span>
          )}
          {health.status !== "checking" && (
            <button
              type="button"
              className="footer-retry"
              onClick={onRetry}
              title="Check /api/health again"
            >
              Recheck
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
