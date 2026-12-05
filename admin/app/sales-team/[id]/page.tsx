"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/axios";
import { SalesRep } from "@/stores/useSalesRepsStore";

const todayISO = () => new Date().toISOString().slice(0, 10);

// ── Icons ──────────────────────────────────────────────────────────────────
const BackIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);
const UsersIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);
const ClockIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const PhoneIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
  </svg>
);
const ArrowRightIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
  </svg>
);

const dateInputStyle: React.CSSProperties = {
  height: 36, padding: "0 10px", border: "1px solid var(--border)", borderRadius: 0,
  background: "var(--surface)", color: "var(--fg)", fontSize: 13, outline: "none", fontFamily: "inherit",
};

const tableStyle: React.CSSProperties = { width: "100%", borderCollapse: "collapse", fontSize: 13 };
const thStyle: React.CSSProperties = {
  padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 600,
  textTransform: "uppercase", letterSpacing: "0.08em",
  color: "var(--muted)", background: "var(--surface2)",
  borderBottom: "1px solid var(--border)", whiteSpace: "nowrap",
};
const tdStyle: React.CSSProperties = {
  padding: "12px 16px", borderBottom: "1px solid var(--border)",
  color: "var(--fg)", verticalAlign: "middle",
};

interface ClientRow {
  _id: string;
  status: "New" | "Follow-up";
  createdAt: string;
}

interface ReportRow {
  _id: string;
  date: string;
  callsMade: number;
  interestedCount: number;
}

interface CallEntryRow {
  _id: string;
  businessName: string;
  createdAt: string;
}

interface MonthlyReportRow {
  month: string;
  label: string;
  count: number;
}

export default function SalesRepDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [rep, setRep] = useState<SalesRep | null>(null);
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [calls, setCalls] = useState<CallEntryRow[]>([]);
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(todayISO()); // defaults to today; mandatory daily view

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [repRes, clientsRes, reportsRes, callsRes, monthlyRes] = await Promise.all([
        api.get(`/sales-reps/${id}`),
        api.get(`/sales-reps/${id}/clients`),
        api.get(`/sales-reps/${id}/reports`),
        api.get(`/sales-reps/${id}/calls`),
        api.get(`/sales-reps/${id}/monthly-report`),
      ]);
      if (repRes.data.success) setRep(repRes.data.data);
      if (clientsRes.data.success) setClients(clientsRes.data.data);
      if (reportsRes.data.success) setReports(reportsRes.data.data);
      if (callsRes.data.success) setCalls(callsRes.data.data);
      if (monthlyRes.data.success) setMonthlyReport(monthlyRes.data.data);
    } catch {}
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const resetToToday = () => setDate(todayISO());
  const clearDate = () => setDate("");

  // Clients added in the selected range (or all-time if no date picked)
  const clientsInRange = date ? clients.filter((c) => c.createdAt.slice(0, 10) === date) : clients;
  // Follow-ups pending is a current snapshot, not date-scoped
  const followUpPendingCount = clients.filter((c) => c.status === "Follow-up").length;
  // Reports in the selected range (or all-time)
  const reportsInRange = date ? reports.filter((r) => r.date === date) : reports;
  const interestedSum = reportsInRange.reduce((sum, r) => sum + r.interestedCount, 0);
  const todaysReport = reports.find((r) => r.date === todayISO());
  // Calls logged in the selected range (or all-time)
  const callsInRange = date ? calls.filter((c) => c.createdAt.slice(0, 10) === date) : calls;

  const STAT_CARDS = [
    { label: "Calls Made",         value: callsInRange.length,    icon: PhoneIcon },
    { label: "Clients Added",      value: clientsInRange.length,  icon: UsersIcon },
    { label: "Follow-ups Pending", value: followUpPendingCount,   icon: ClockIcon },
    { label: "Interested (Reported)", value: interestedSum,       icon: CheckIcon },
  ];

  return (
    <main style={{ padding: "32px 28px", minHeight: "calc(100vh - 56px)", background: "var(--bg)" }}>
      {/* Back + heading */}
      <button onClick={() => router.push("/sales-team")} style={{
        display: "inline-flex", alignItems: "center", gap: 6, background: "transparent", border: "none",
        color: "var(--muted)", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", marginBottom: 16, padding: 0,
      }}>
        <BackIcon /> Back to Sales Team
      </button>

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: "var(--fg)", margin: 0 }}>{rep?.name ?? (loading ? "Loading..." : "Not found")}</h2>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>
            {rep?.email}{rep && (
              <span style={{
                marginLeft: 10, padding: "2px 8px", fontSize: 11, fontWeight: 600,
                background: rep.active ? "rgba(34,197,94,0.12)" : "rgba(100,100,100,0.12)",
                color: rep.active ? "#22c55e" : "var(--muted)",
              }}>
                {rep.active ? "Active" : "Inactive"}
              </span>
            )}
          </p>
        </div>

        {/* Date filter */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={dateInputStyle} />
          <button onClick={resetToToday} style={{
            height: 36, padding: "0 12px", border: "1px solid var(--border)", background: "var(--surface2)",
            color: "var(--fg)", fontSize: 12, fontWeight: 600, cursor: "pointer", borderRadius: 0, fontFamily: "inherit",
          }}>
            Today
          </button>
          {date && (
            <button onClick={clearDate} style={{
              height: 36, padding: "0 12px", border: "1px solid var(--border)", background: "transparent",
              color: "var(--muted)", fontSize: 12, fontWeight: 500, cursor: "pointer", borderRadius: 0, fontFamily: "inherit",
            }}>
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Stat cards */}
      <div className="stat-grid" style={{ marginBottom: 32 }}>
        {STAT_CARDS.map(({ label, value, icon: Icon }) => (
          <div key={label} className="stat-card" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 0, padding: 24 }}>
            <div className="stat-card-icon-wrap" style={{ marginBottom: 16 }}>
              <div className="stat-card-icon" style={{ width: 36, height: 36, backgroundImage: "linear-gradient(135deg,#ff6a00,#ee0979)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
                <Icon />
              </div>
            </div>
            <div className="stat-card-value" style={{ fontSize: 28, fontWeight: 700, color: "var(--fg)", lineHeight: 1 }}>{loading ? "—" : String(value)}</div>
            <div className="stat-card-label" style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Calls — summary + View All */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div>
          <span style={{ fontSize: 15, fontWeight: 600, color: "var(--fg)" }}>Calls</span>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4, marginBottom: 0 }}>{loading ? "Loading..." : `${calls.length} total logged`}</p>
        </div>
        <button onClick={() => router.push(`/sales-team/${id}/calls`)} style={{
          display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px",
          border: "1px solid var(--border)", background: "transparent", color: "var(--fg)",
          fontSize: 13, fontWeight: 600, cursor: "pointer", borderRadius: 0, fontFamily: "inherit",
        }}>
          View All <ArrowRightIcon />
        </button>
      </div>

      {/* Clients Added — summary + View All */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div>
          <span style={{ fontSize: 15, fontWeight: 600, color: "var(--fg)" }}>Clients Added</span>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4, marginBottom: 0 }}>{loading ? "Loading..." : `${clients.length} total`}</p>
        </div>
        <button onClick={() => router.push(`/sales-team/${id}/clients`)} style={{
          display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px",
          border: "1px solid var(--border)", background: "transparent", color: "var(--fg)",
          fontSize: 13, fontWeight: 600, cursor: "pointer", borderRadius: 0, fontFamily: "inherit",
        }}>
          View All <ArrowRightIcon />
        </button>
      </div>

      {/* Daily Reports — today's report + View All */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <span style={{ fontSize: 15, fontWeight: 600, color: "var(--fg)" }}>Today&apos;s Report</span>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4, marginBottom: 0 }}>
            {loading ? "Loading..." : todaysReport
              ? `${todaysReport.callsMade} calls · ${todaysReport.interestedCount} interested`
              : "No report submitted today."}
            {" "}&nbsp;·&nbsp; {reports.length} total submitted
          </p>
        </div>
        <button onClick={() => router.push(`/sales-team/${id}/reports`)} style={{
          display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px",
          border: "1px solid var(--border)", background: "transparent", color: "var(--fg)",
          fontSize: 13, fontWeight: 600, cursor: "pointer", borderRadius: 0, fontFamily: "inherit",
        }}>
          View All <ArrowRightIcon />
        </button>
      </div>

      {/* Monthly Report — calls per month, newest first */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", overflow: "hidden", marginTop: 16 }}>
        <div style={{ padding: "16px 24px", borderBottom: "1px solid var(--border)" }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: "var(--fg)" }}>Monthly Report</span>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4, marginBottom: 0 }}>Calls logged per month — the current month resets to 0 as soon as it starts.</p>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Month</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Calls</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={2} style={{ ...tdStyle, textAlign: "center", color: "var(--muted)", padding: 28 }}>Loading...</td></tr>
              ) : monthlyReport.length === 0 ? (
                <tr><td colSpan={2} style={{ ...tdStyle, textAlign: "center", color: "var(--muted)", padding: 28 }}>No calls logged yet.</td></tr>
              ) : monthlyReport.map((row) => (
                <tr key={row.month}>
                  <td style={{ ...tdStyle, fontWeight: 500 }}>{row.label}</td>
                  <td style={{ ...tdStyle, textAlign: "right" }}>{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
