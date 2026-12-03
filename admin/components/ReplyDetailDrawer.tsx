"use client";

import { useEffect, useState } from "react";
import DetailPanel from "@/components/DetailPanel";
import { useToast } from "@/components/Toast";
import { useLeadsStore, Lead, LeadMessage, LeadStatus, LEAD_STATUSES, STATUS_LABELS } from "@/stores/useLeadsStore";
import { useRepliesStore, Reply, CATEGORY_LABELS } from "@/stores/useRepliesStore";

const fmtDateTime = (iso?: string | null) => iso ? new Date(iso).toLocaleString("en-GB", {
  day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
}) : "—";

const linkStyle: React.CSSProperties = { color: "#ff6a00", textDecoration: "none" };

export default function ReplyDetailDrawer({ reply, onClose }: { reply: Reply | null; onClose: () => void }) {
  const { toast } = useToast();
  const { fetchDetail, updateStatus } = useLeadsStore();
  const { setReadStatus } = useRepliesStore();
  const [lead, setLead] = useState<Lead | null>(null);
  const [messages, setMessages] = useState<LeadMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => {
    if (!reply) { setLead(null); setMessages([]); return; }

    if (!reply.is_read) {
      setReadStatus(reply._id, true).catch(() => {});
    }

    const leadId = reply.lead?._id;
    if (!leadId) { setLead(null); setMessages([]); return; }

    setLoading(true);
    fetchDetail(leadId)
      .then((detail) => { setLead(detail.lead); setMessages(detail.messages); })
      .catch(() => toast("Failed to load lead detail.", "error"))
      .finally(() => setLoading(false));
  }, [reply, fetchDetail, setReadStatus, toast]);

  const handleStatusChange = async (status: LeadStatus) => {
    if (!lead) return;
    setSavingStatus(true);
    try {
      const updated = await updateStatus(lead._id, status);
      setLead(updated);
      toast("Status updated.");
    } catch {
      toast("Failed to update status.", "error");
    } finally {
      setSavingStatus(false);
    }
  };

  const handleMarkUnread = async () => {
    if (!reply) return;
    try {
      await setReadStatus(reply._id, false);
      toast("Marked as unread.");
    } catch {
      toast("Failed to mark as unread.", "error");
    }
  };

  const name = lead
    ? (`${lead.first_name || ""} ${lead.last_name || ""}`.trim() || lead.email || "—")
    : (reply ? (`${reply.lead?.first_name || ""} ${reply.lead?.last_name || ""}`.trim() || reply.lead_email || "—") : "");

  // n8n sometimes logs the first cold email into `messages` too (in addition
  // to leads.subject/body) — if the earliest message already matches it,
  // skip the synthetic copy instead of showing the same email twice.
  const firstMessage = messages[0];
  const coldEmailAlreadyLogged = !!(
    lead && firstMessage && firstMessage.direction === "outbound" &&
    (firstMessage.subject || "").trim() === (lead.subject || "").trim() &&
    (firstMessage.body || "").trim() === (lead.body || "").trim()
  );

  const timeline = lead ? [
    ...(coldEmailAlreadyLogged ? [] : [
      { key: "cold-email", direction: "outbound" as const, subject: lead.subject, body: lead.body, at: lead.sent_date, category: null as string | null, sender: lead.sender || null },
    ]),
    ...messages.map((m) => ({
      key: m._id,
      direction: m.direction,
      subject: m.subject,
      body: m.body,
      at: m.created_at,
      category: m.direction === "inbound" ? (m.category || null) : null,
      sender: m.direction === "outbound" ? (m.inbox || null) : null,
    })),
  ] : [];

  return (
    <DetailPanel
      open={!!reply}
      onClose={onClose}
      title={loading ? "Loading..." : name}
      subtitle={lead ? ([lead.company, lead.title].filter(Boolean).join(" · ") || undefined) : (reply?.lead?.company || undefined)}
      fields={lead ? [
        { label: "Email", value: lead.email || "—" },
        { label: "Website", value: lead.website ? <a href={lead.website.startsWith("http") ? lead.website : `https://${lead.website}`} target="_blank" rel="noopener noreferrer" style={linkStyle}>{lead.website}</a> : "—" },
        { label: "Location", value: [lead.city, lead.state, lead.country].filter(Boolean).join(", ") || "—" },
        { label: "Reply Category", value: reply?.category ? CATEGORY_LABELS[reply.category] : "—" },
        { label: "AI Summary", value: reply?.summary || lead.summary || "—", fullWidth: true },
        {
          label: "Conversation",
          fullWidth: true,
          value: (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {timeline.map((item) => (
                <div key={item.key} style={{ padding: 10, border: "1px solid var(--border)", background: "var(--surface2)" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, gap: 8 }}>
                    <span style={{
                      fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em",
                      color: item.direction === "outbound" ? "#60a5fa" : "#22c55e",
                    }}>
                      {item.direction === "outbound" ? "→ Sent" : "← Received"}{item.sender ? ` · ${item.sender}` : ""}
                    </span>
                    <span style={{ fontSize: 11, color: "var(--muted)" }}>{fmtDateTime(item.at)}</span>
                  </div>
                  {item.subject && <div style={{ fontSize: 12, fontWeight: 600, color: "var(--fg)", marginBottom: 4 }}>{item.subject}</div>}
                  <div style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{item.body || "—"}</div>
                  {item.category && (
                    <span style={{ display: "inline-block", marginTop: 6, padding: "2px 7px", fontSize: 10, fontWeight: 600, background: "rgba(168,85,247,0.15)", color: "#a855f7" }}>
                      {CATEGORY_LABELS[item.category as keyof typeof CATEGORY_LABELS] ?? item.category}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ),
        },
      ] : (reply ? [
        { label: "Email", value: reply.lead_email || "—" },
        { label: "Subject", value: reply.subject || "—" },
        { label: "Body", value: reply.body || "—", fullWidth: true },
      ] : [])}
      footer={reply && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {lead && (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 11, color: "var(--muted)", fontWeight: 600, flexShrink: 0 }}>Status:</span>
              <select
                value={lead.status || "sent"}
                disabled={savingStatus}
                onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
                style={{
                  flex: 1, height: 32, padding: "0 8px", border: "1px solid var(--border)", borderRadius: 0,
                  background: "var(--surface2)", color: "var(--fg)", fontSize: 12, fontFamily: "inherit",
                  cursor: savingStatus ? "not-allowed" : "pointer", outline: "none",
                }}
              >
                {LEAD_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
              </select>
            </div>
          )}
          <button onClick={handleMarkUnread} style={{
            height: 36, border: "1px solid var(--border)", background: "transparent", color: "var(--fg)",
            fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", borderRadius: 0,
          }}>
            Mark as Unread
          </button>
          {lead?.thread_id && (
            <a
              href={`https://mail.google.com/mail/u/0/#all/${lead.thread_id}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "block", textAlign: "center", height: 36, lineHeight: "36px",
                border: "1px solid var(--border)", color: "var(--fg)", fontSize: 12, fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Open in Gmail →
            </a>
          )}
        </div>
      )}
    />
  );
}
