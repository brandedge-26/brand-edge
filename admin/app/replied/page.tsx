"use client";

import { useState, useEffect, useRef } from "react";
import {
  useRepliesStore, Reply, ReplyTab, ReplyCategory, Inbox,
  REPLY_CATEGORIES, INBOXES, CATEGORY_LABELS,
} from "@/stores/useRepliesStore";
import Pagination from "@/components/Pagination";
import ReplyDetailDrawer from "@/components/ReplyDetailDrawer";

function relativeTime(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  const diffSec = (Date.now() - date.getTime()) / 1000;
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 2592000) return `${Math.floor(diffSec / 86400)}d ago`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const CATEGORY_STYLES: Record<ReplyCategory, { bg: string; color: string }> = {
  interested:     { bg: "rgba(34,197,94,0.15)",  color: "#22c55e" },
  question:       { bg: "rgba(96,165,250,0.15)", color: "#60a5fa" },
  not_interested: { bg: "rgba(239,68,68,0.15)",  color: "#ef4444" },
  unsubscribe:    { bg: "rgba(100,116,139,0.15)",color: "#64748b" },
  out_of_office:  { bg: "rgba(245,158,11,0.15)", color: "#f59e0b" },
  bounce:         { bg: "rgba(168,85,247,0.15)", color: "#a855f7" },
  other:          { bg: "rgba(136,136,136,0.15)",color: "#888888" },
};
function CategoryBadge({ category }: { category: ReplyCategory | "" }) {
  if (!category) return <span style={{ color: "var(--muted)" }}>—</span>;
  const s = CATEGORY_STYLES[category] ?? CATEGORY_STYLES.other;
  return <span style={{ display: "inline-block", padding: "2px 8px", fontSize: 11, fontWeight: 600, background: s.bg, color: s.color, borderRadius: 0 }}>{CATEGORY_LABELS[category]}</span>;
}

const INBOX_STYLES: Record<Inbox, { bg: string; color: string }> = {
  CO:      { bg: "rgba(96,165,250,0.15)", color: "#60a5fa" },
  AGENCY:  { bg: "rgba(168,85,247,0.15)", color: "#a855f7" },
  PK:      { bg: "rgba(34,197,94,0.15)",  color: "#22c55e" },
};
function InboxBadge({ inbox }: { inbox: Inbox | "" }) {
  if (!inbox) return <span style={{ color: "var(--muted)" }}>—</span>;
  const s = INBOX_STYLES[inbox] ?? { bg: "rgba(136,136,136,0.15)", color: "#888888" };
  return <span style={{ display: "inline-block", padding: "2px 7px", fontSize: 10, fontWeight: 700, background: s.bg, color: s.color, borderRadius: 0 }}>{inbox}</span>;
}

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

const TABS: { key: ReplyTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "read", label: "Read" },
];

export default function RepliedPage() {
  const { replies, pagination, counts, loading, fetch, markAllRead } = useRepliesStore();
  const [tab, setTab] = useState<ReplyTab>("all");
  const [category, setCategory] = useState<ReplyCategory | "">("");
  const [inbox, setInbox] = useState<Inbox | "">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [viewReply, setViewReply] = useState<Reply | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetch({ tab, category, inbox, search, page });
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [tab, category, inbox, search, page, fetch]);

  const leadName = (r: Reply) => `${r.lead?.first_name || ""} ${r.lead?.last_name || ""}`.trim() || r.lead_email || "—";

  return (
    <main style={{ padding: "32px 28px", minHeight: "calc(100vh - 56px)", background: "var(--bg)" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: "var(--fg)", margin: 0 }}>Replied</h2>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>Leads who replied to an outreach email.</p>
        </div>
        <button onClick={() => markAllRead()} style={{
          height: 36, padding: "0 14px", border: "1px solid var(--border)", background: "var(--surface)",
          color: "var(--fg)", fontSize: 12, fontWeight: 600, cursor: "pointer", borderRadius: 0, fontFamily: "inherit",
        }}>
          Mark All as Read
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 16, borderBottom: "1px solid var(--border)" }}>
        {TABS.map((t) => (
          <button key={t.key} onClick={() => { setTab(t.key); setPage(1); }} style={{
            padding: "10px 16px", background: "transparent", border: "none",
            borderBottom: tab === t.key ? "2px solid #ff6a00" : "2px solid transparent",
            color: tab === t.key ? "var(--fg)" : "var(--muted)",
            fontSize: 13, fontWeight: tab === t.key ? 700 : 500, cursor: "pointer", fontFamily: "inherit",
            marginBottom: -1,
          }}>
            {t.label} <span style={{ color: "var(--muted)", fontWeight: 500 }}>({counts[t.key]})</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
        <input type="text" placeholder="Search by name, company or email..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} style={{
            height: 36, padding: "0 12px", border: "1px solid var(--border)", borderRadius: 0,
            background: "var(--surface)", color: "var(--fg)", fontSize: 13, outline: "none", width: 260,
          }}
        />
        <select value={category} onChange={(e) => { setCategory(e.target.value as ReplyCategory | ""); setPage(1); }} style={{
          height: 36, padding: "0 10px", border: "1px solid var(--border)", borderRadius: 0,
          background: "var(--surface)", color: "var(--fg)", fontSize: 13, outline: "none", fontFamily: "inherit", cursor: "pointer",
        }}>
          <option value="">All Categories</option>
          {REPLY_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
        </select>
        <select value={inbox} onChange={(e) => { setInbox(e.target.value as Inbox | ""); setPage(1); }} style={{
          height: 36, padding: "0 10px", border: "1px solid var(--border)", borderRadius: 0,
          background: "var(--surface)", color: "var(--fg)", fontSize: 13, outline: "none", fontFamily: "inherit", cursor: "pointer",
        }}>
          <option value="">All Inboxes</option>
          {INBOXES.map((i) => <option key={i} value={i}>{i}</option>)}
        </select>
      </div>

      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={{ ...thStyle, width: 20 }}></th>
                <th style={thStyle}>Lead</th>
                <th style={thStyle}>Category</th>
                <th style={thStyle}>Subject</th>
                <th style={thStyle}>Summary</th>
                <th style={thStyle}>Inbox</th>
                <th style={thStyle}>When</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ ...tdStyle, textAlign: "center", color: "var(--muted)", padding: 40 }}>Loading...</td></tr>
              ) : replies.length === 0 ? (
                <tr><td colSpan={7} style={{ ...tdStyle, textAlign: "center", color: "var(--muted)", padding: 40 }}>No replies found.</td></tr>
              ) : replies.map((r) => (
                <tr key={r._id} onClick={() => setViewReply(r)} style={{ cursor: "pointer" }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = "var(--surface2)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = "transparent"; }}
                >
                  <td style={tdStyle}>
                    {!r.is_read && <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "#ff6a00" }} />}
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>
                    <div style={{ fontWeight: r.is_read ? 400 : 700, color: "var(--fg)" }}>{leadName(r)}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12 }}>{r.lead?.company || "—"}</div>
                  </td>
                  <td style={tdStyle}><CategoryBadge category={r.category} /></td>
                  <td style={{ ...tdStyle, maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: r.is_read ? 400 : 600 }}>{r.subject || "—"}</td>
                  <td style={{ ...tdStyle, color: "var(--muted)", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.summary || "—"}</td>
                  <td style={tdStyle}><InboxBadge inbox={r.inbox} /></td>
                  <td style={{ ...tdStyle, color: "var(--muted)", whiteSpace: "nowrap" }}>{relativeTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, fontSize: 12, color: "var(--muted)" }}>
          <span>Showing {replies.length === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1}–{(pagination.page - 1) * pagination.pageSize + replies.length} of {pagination.total} replies</span>
          {pagination.pageCount > 1 && <Pagination page={pagination.page} pageCount={pagination.pageCount} onPageChange={setPage} />}
        </div>
      </div>

      <ReplyDetailDrawer reply={viewReply} onClose={() => setViewReply(null)} />
    </main>
  );
}
