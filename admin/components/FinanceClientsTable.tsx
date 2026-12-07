"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useFinanceStore, FinanceClient, FinanceStatus, DueStatus,
} from "@/stores/useFinanceStore";
import { useToast } from "@/components/Toast";
import Pagination from "@/components/Pagination";
import FinanceClientDetailDrawer from "@/components/FinanceClientDetailDrawer";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const fmtPKR = (n: number) => `Rs ${Math.round(n).toLocaleString("en-US")}`;
const fmtDate = (iso?: string | null) => iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
const periodLabelFor = (iso: string) => {
  const d = new Date(iso);
  return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
};

const DUE_STYLES: Record<DueStatus, { bg: string; color: string; label: string }> = {
  overdue:   { bg: "rgba(239,68,68,0.15)",  color: "#ef4444", label: "Overdue" },
  due_soon:  { bg: "rgba(245,158,11,0.15)", color: "#f59e0b", label: "Due Soon" },
  pending:   { bg: "rgba(100,116,139,0.15)",color: "#64748b", label: "Pending" },
  paused:    { bg: "rgba(136,136,136,0.15)",color: "#888888", label: "Paused" },
};
function DueBadge({ dueStatus }: { dueStatus: DueStatus }) {
  const s = DUE_STYLES[dueStatus] ?? DUE_STYLES.pending;
  return <span style={{ display: "inline-block", padding: "2px 8px", fontSize: 11, fontWeight: 600, background: s.bg, color: s.color, borderRadius: 0 }}>{s.label}</span>;
}

const InfoIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
  </svg>
);
const DownloadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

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

function DeleteModal({ item, onConfirm, onClose }: { item: FinanceClient; onConfirm: () => void; onClose: () => void }) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 999, background: "rgba(0,0,0,0.55)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
    }} onClick={onClose}>
      <div style={{
        background: "var(--surface)", border: "1px solid var(--border)",
        width: 400, maxWidth: "100%", borderRadius: 0, padding: 32,
      }} onClick={(e) => e.stopPropagation()}>
        <div style={{
          width: 44, height: 44, background: "rgba(239,68,68,0.12)",
          display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20,
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="square">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>
        <h3 style={{ fontSize: 17, fontWeight: 700, color: "var(--fg)", marginBottom: 8 }}>Delete Finance Client</h3>
        <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
          Are you sure you want to delete <strong style={{ color: "var(--fg)" }}>{item.name}</strong>?
          Their past invoices will not be deleted. This action cannot be undone.
        </p>
        <div style={{ display: "flex", gap: 10, marginTop: 28, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{
            padding: "9px 20px", border: "1px solid var(--border)", background: "transparent",
            color: "var(--fg)", fontSize: 13, fontWeight: 500, cursor: "pointer", borderRadius: 0,
          }}>Cancel</button>
          <button onClick={onConfirm} style={{
            padding: "9px 20px", border: "none", background: "#ef4444", color: "#fff",
            fontSize: 13, fontWeight: 600, cursor: "pointer", borderRadius: 0,
          }}>Delete</button>
        </div>
      </div>
    </div>
  );
}

function MarkPaidModal({ item, onConfirm, onClose, saving }: { item: FinanceClient; onConfirm: () => void; onClose: () => void; saving: boolean }) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 999, background: "rgba(0,0,0,0.55)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
    }} onClick={onClose}>
      <div style={{
        background: "var(--surface)", border: "1px solid var(--border)",
        width: 400, maxWidth: "100%", borderRadius: 0, padding: 32,
      }} onClick={(e) => e.stopPropagation()}>
        <div style={{
          width: 44, height: 44, background: "rgba(34,197,94,0.12)",
          display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20,
        }}>
          <span style={{ color: "#22c55e", display: "flex" }}><CheckIcon /></span>
        </div>
        <h3 style={{ fontSize: 17, fontWeight: 700, color: "var(--fg)", marginBottom: 8 }}>Mark as Paid</h3>
        <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
          Mark <strong style={{ color: "var(--fg)" }}>{item.name}</strong> as paid for <strong style={{ color: "var(--fg)" }}>{periodLabelFor(item.nextDueDate)}</strong> — amount <strong style={{ color: "var(--fg)" }}>{fmtPKR(item.monthlyAmount)}</strong>?
          This will generate an invoice and move the due date to next month.
        </p>
        <div style={{ display: "flex", gap: 10, marginTop: 28, justifyContent: "flex-end" }}>
          <button onClick={onClose} disabled={saving} style={{
            padding: "9px 20px", border: "1px solid var(--border)", background: "transparent",
            color: "var(--fg)", fontSize: 13, fontWeight: 500, cursor: saving ? "not-allowed" : "pointer", borderRadius: 0,
          }}>Cancel</button>
          <button onClick={onConfirm} disabled={saving} style={{
            padding: "9px 20px", border: "none", background: "#22c55e", color: "#fff",
            fontSize: 13, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", borderRadius: 0, opacity: saving ? 0.6 : 1,
          }}>{saving ? "Generating..." : "Mark as Paid"}</button>
        </div>
      </div>
    </div>
  );
}

export default function FinanceClientsTable() {
  const router = useRouter();
  const { toast } = useToast();
  const { clients, pagination, loading, fetch, remove, markPaid, fetchStats } = useFinanceStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"" | FinanceStatus | DueStatus>("");
  const [page, setPage] = useState(1);
  const [viewClientId, setViewClientId] = useState<string | null>(null);
  const [deleteItem, setDeleteItem] = useState<FinanceClient | null>(null);
  const [payItem, setPayItem] = useState<FinanceClient | null>(null);
  const [paying, setPaying] = useState(false);
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isDueFilter = filter === "overdue" || filter === "due_soon" || filter === "pending";

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetch({
        search,
        status: !isDueFilter && (filter === "active" || filter === "paused") ? filter : "",
        dueStatus: isDueFilter ? (filter as "overdue" | "due_soon" | "pending") : "",
        page,
      });
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search, filter, page, fetch]);

  const handleDelete = async (id: string) => {
    await remove(id);
    setDeleteItem(null);
    fetchStats();
    toast("Finance client deleted.", "error");
  };

  const handleMarkPaid = async () => {
    if (!payItem) return;
    setPaying(true);
    try {
      await markPaid(payItem._id);
      setPayItem(null);
      setDetailRefreshKey((k) => k + 1);
      fetchStats();
      toast("Invoice generated — client marked as paid.");
    } catch {
      toast("Failed to mark as paid.", "error");
    } finally {
      setPaying(false);
    }
  };

  return (
    <>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: "var(--fg)", margin: 0 }}>Finance Clients</h2>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>Recurring clients who pay a monthly amount.</p>
        </div>
        <Link href="/finance/new" style={{
          height: 36, padding: "0 16px", border: "none",
          backgroundImage: "linear-gradient(135deg,#ff6a00,#ee0979)", color: "#fff",
          fontSize: 13, fontWeight: 700, cursor: "pointer", borderRadius: 0, fontFamily: "inherit",
          display: "inline-flex", alignItems: "center", textDecoration: "none",
        }}>
          + Add Finance Client
        </Link>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
        <input type="text" placeholder="Search by name or phone..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} style={{
            height: 36, padding: "0 12px", border: "1px solid var(--border)", borderRadius: 0,
            background: "var(--surface)", color: "var(--fg)", fontSize: 13, outline: "none", width: 260,
          }}
        />
        <select value={filter} onChange={(e) => { setFilter(e.target.value as typeof filter); setPage(1); }} style={{
          height: 36, padding: "0 10px", border: "1px solid var(--border)", borderRadius: 0,
          background: "var(--surface)", color: "var(--fg)", fontSize: 13, outline: "none", fontFamily: "inherit", cursor: "pointer",
        }}>
          <option value="">All Clients</option>
          <option value="overdue">Overdue</option>
          <option value="due_soon">Due Soon</option>
          <option value="pending">Pending</option>
          <option value="paused">Paused</option>
        </select>
      </div>

      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Phone</th>
                <th style={thStyle}>Monthly Amount</th>
                <th style={thStyle}>Due Date</th>
                <th style={thStyle}>Status</th>
                <th style={{ ...thStyle, textAlign: "center" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ ...tdStyle, textAlign: "center", color: "var(--muted)", padding: 40 }}>Loading...</td></tr>
              ) : clients.length === 0 ? (
                <tr><td colSpan={6} style={{ ...tdStyle, textAlign: "center", color: "var(--muted)", padding: 40 }}>No finance clients found.</td></tr>
              ) : clients.map((c) => (
                <tr key={c._id}>
                  <td style={{ ...tdStyle, fontWeight: 500, whiteSpace: "nowrap" }}>{c.name}</td>
                  <td style={{ ...tdStyle, color: "var(--muted)", whiteSpace: "nowrap" }}>{c.phone}</td>
                  <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>{fmtPKR(c.monthlyAmount)}</td>
                  <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>
                    <div>{fmtDate(c.nextDueDate)}</div>
                    <div style={{ marginTop: 4 }}><DueBadge dueStatus={c.dueStatus} /></div>
                  </td>
                  <td style={{ ...tdStyle, color: "var(--muted)", textTransform: "capitalize" }}>{c.status}</td>
                  <td style={{ ...tdStyle, textAlign: "center" }}>
                    <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                      {c.latestInvoiceId ? (
                        <a href={`/invoices/${c.latestInvoiceId}`} target="_blank" rel="noopener noreferrer" title="Download invoice" style={{
                          width: 30, height: 30, border: "1px solid var(--border)",
                          background: "transparent", color: "var(--muted)",
                          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                          borderRadius: 0, transition: "all 0.15s", textDecoration: "none",
                        }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = "var(--surface2)"; (e.currentTarget as HTMLAnchorElement).style.color = "var(--fg)"; }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = "transparent"; (e.currentTarget as HTMLAnchorElement).style.color = "var(--muted)"; }}>
                          <DownloadIcon />
                        </a>
                      ) : (
                        <span title="No invoice yet" style={{
                          width: 30, height: 30, border: "1px solid var(--border)",
                          color: "var(--muted)", opacity: 0.35,
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <DownloadIcon />
                        </span>
                      )}
                      <button onClick={() => setViewClientId(c._id)} title="View details" style={{
                        width: 30, height: 30, border: "1px solid var(--border)",
                        background: "transparent", color: "var(--muted)",
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                        borderRadius: 0, transition: "all 0.15s",
                      }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--surface2)"; (e.currentTarget as HTMLButtonElement).style.color = "var(--fg)"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; (e.currentTarget as HTMLButtonElement).style.color = "var(--muted)"; }}>
                        <InfoIcon />
                      </button>
                      <button onClick={() => setPayItem(c)} title="Mark as paid" style={{
                        width: 30, height: 30, border: "1px solid rgba(34,197,94,0.35)",
                        background: "transparent", color: "#22c55e",
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                        borderRadius: 0, transition: "all 0.15s",
                      }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(34,197,94,0.1)"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}>
                        <CheckIcon />
                      </button>
                      <button onClick={() => setDeleteItem(c)} title="Delete" style={{
                        width: 30, height: 30, border: "1px solid rgba(239,68,68,0.35)",
                        background: "transparent", color: "#ef4444",
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                        borderRadius: 0, transition: "all 0.15s",
                      }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(239,68,68,0.1)"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}>
                        <TrashIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, fontSize: 12, color: "var(--muted)" }}>
          <span>Showing {clients.length === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1}–{(pagination.page - 1) * pagination.pageSize + clients.length} of {pagination.total} clients</span>
          {pagination.pageCount > 1 && <Pagination page={pagination.page} pageCount={pagination.pageCount} onPageChange={setPage} />}
        </div>
      </div>

      <FinanceClientDetailDrawer
        clientId={viewClientId}
        onClose={() => setViewClientId(null)}
        onEdit={(c) => router.push(`/finance/${c._id}/edit`)}
        onMarkPaid={(c) => setPayItem(c)}
        refreshKey={detailRefreshKey}
      />

      {deleteItem && (
        <DeleteModal item={deleteItem} onConfirm={() => handleDelete(deleteItem._id)} onClose={() => setDeleteItem(null)} />
      )}
      {payItem && (
        <MarkPaidModal item={payItem} saving={paying} onConfirm={handleMarkPaid} onClose={() => setPayItem(null)} />
      )}
    </>
  );
}
