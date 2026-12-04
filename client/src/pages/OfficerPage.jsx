import { useEffect, useState } from "react";

export default function OfficerPage() {
  const [reports, setReports] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadReports() {
      try {
        const response = await fetch("/api/officer/reports", {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load tickets.");
        setReports(data.reports);
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadReports();
    return () => controller.abort();
  }, []);

  async function updateTicket(ticketNumber, action) {
    if (busy) return;
    const note = (notes[ticketNumber] || "").trim();

    setBusy(ticketNumber);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/officer/reports/${encodeURIComponent(ticketNumber)}/${action}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(action === "complete" ? { note } : {}),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not update ticket.");

      if (action === "complete") {
        setReports(current => current.filter(r => r.ticketNumber !== ticketNumber));
        setMessage(`${ticketNumber} completed. The resident can now read your note.`);
      } else {
        setReports(current => current.map(r =>
          r.ticketNumber === ticketNumber ? { ...r, status: data.report.status } : r
        ));
        setMessage(`Work started on ${ticketNumber}.`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  return (
    <main style={{ width: "min(92%, 920px)", margin: "2rem auto" }}>
      <h1>Officer dashboard</h1>
      <h2>My assigned pickups</h2>

      {loading && <p>Loading tickets…</p>}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!loading && !error && reports.length === 0 && <p>No active pickups.</p>}

      {reports.map(report => (
        <article key={report.ticketNumber} style={{ padding: "1rem 0" }}>
          <p>{report.ticketNumber} · {report.status}</p>
          <h3>{report.landmark}</h3>
          <p>{report.description}</p>

          {report.status === "Assigned" && (
            <button
              disabled={Boolean(busy)}
              onClick={() => updateTicket(report.ticketNumber, "start")}
            >
              Start work
            </button>
          )}

          {report.status === "In progress" && (
            <form onSubmit={event => {
              event.preventDefault();
              updateTicket(report.ticketNumber, "complete");
            }}>
              <label htmlFor={`note-${report.ticketNumber}`}>
                What was done to complete this pickup?
              </label>
              <textarea
                id={`note-${report.ticketNumber}`}
                required
                maxLength={500}
                value={notes[report.ticketNumber] || ""}
                onChange={event => {
                  const value = event.target.value;
                  setNotes(current => ({ ...current, [report.ticketNumber]: value }));
                }}
              />
              <button disabled={Boolean(busy) || !notes[report.ticketNumber]?.trim()}>
                Complete pickup
              </button>
            </form>
          )}
        </article>
      ))}
    </main>
  );
}
