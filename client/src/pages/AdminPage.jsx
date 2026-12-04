import { useEffect, useState } from "react";

async function request(url, options = {}) {
  const response = await fetch(url, { credentials: "include", ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

export default function AdminPage() {
  const [reports, setReports] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    async function load() {
      try {
        const [queue, team] = await Promise.all([
          request("/api/admin/reports", options),
          request("/api/admin/officers", options)
        ]);
        setReports(queue.reports);
        setOfficers(team.officers);
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, []);

  async function assign(ticketNumber) {
    const officerId = selected[ticketNumber];
    if (!officerId || busy) return;

    setBusy(ticketNumber);
    setError("");
    setMessage("");
    try {
      await request(`/api/admin/reports/${encodeURIComponent(ticketNumber)}/assign`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ officerId })
      });
      setReports(current => current.filter(r => r.ticketNumber !== ticketNumber));
      const officer = officers.find(person => person._id === officerId);
      setMessage(`${ticketNumber} assigned to ${officer.name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  return (
    <main style={{ width: "min(92%, 920px)", margin: "2rem auto" }}>
      <h1>Admin dashboard</h1>
      <h2>Tickets waiting for assignment</h2>
      {loading && <p>Loading tickets…</p>}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!loading && !error && reports.length === 0 && (
        <p>All caught up. New citizen reports will appear here.</p>
      )}
      {reports.map(report => (
        <article key={report.ticketNumber} style={{ padding: "1rem 0" }}>
          <p>{report.ticketNumber} · {report.status}</p>
          <h3>{report.landmark}</h3>
          <p>{report.description}</p>
          <label>
            Assign to officer{" "}
            <select
              value={selected[report.ticketNumber] || ""}
              onChange={event => {
                const value = event.target.value;
                setSelected(current => ({ ...current, [report.ticketNumber]: value }));
              }}
            >
              <option value="">Choose an officer</option>
              {officers.map(person => (
                <option key={person._id} value={person._id}>{person.name}</option>
              ))}
            </select>
          </label>{" "}
          <button
            disabled={!selected[report.ticketNumber] || Boolean(busy)}
            onClick={() => assign(report.ticketNumber)}
          >
            {busy === report.ticketNumber ? "Assigning…" : "Assign"}
          </button>
        </article>
      ))}
    </main>
  );
}
