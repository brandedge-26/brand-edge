"use client";

import { useEffect } from "react";
import { useFinanceStore } from "@/stores/useFinanceStore";
import FinanceClientsTable from "@/components/FinanceClientsTable";

const DollarIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
  </svg>
);
const UsersIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);
const ClockIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
  </svg>
);
const AlertIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
    <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);

const fmtPKR = (n: number) => `Rs ${Math.round(n).toLocaleString("en-US")}`;

export default function FinancePage() {
  const { stats, fetchStats } = useFinanceStore();
  useEffect(() => { fetchStats(); }, [fetchStats]);

  const CARDS = [
    { label: "Total Monthly Revenue", value: stats ? fmtPKR(stats.totalMonthlyRevenue) : "—", icon: DollarIcon, color: undefined as string | undefined },
    { label: "Active Clients", value: stats ? String(stats.activeClients) : "—", icon: UsersIcon, color: undefined },
    { label: "Due This Week", value: stats ? String(stats.dueThisWeek) : "—", icon: ClockIcon, color: "#f59e0b" },
    { label: "Overdue", value: stats ? String(stats.overdueCount) : "—", icon: AlertIcon, color: "#ef4444" },
  ];

  return (
    <main style={{ padding: "32px 28px", minHeight: "calc(100vh - 56px)", background: "var(--bg)" }}>
      <div className="stat-grid" style={{ marginBottom: 32 }}>
        {CARDS.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="stat-card" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 0, padding: 24 }}>
            <div className="stat-card-icon-wrap" style={{ marginBottom: 16 }}>
              <div className="stat-card-icon" style={{
                width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff",
                background: color ?? undefined,
                backgroundImage: color ? undefined : "linear-gradient(135deg,#ff6a00,#ee0979)",
              }}>
                <Icon />
              </div>
            </div>
            <div className="stat-card-value" style={{ fontSize: 28, fontWeight: 700, color: color ?? "var(--fg)", lineHeight: 1 }}>{value}</div>
            <div className="stat-card-label" style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>{label}</div>
          </div>
        ))}
      </div>

      <FinanceClientsTable />
    </main>
  );
}
