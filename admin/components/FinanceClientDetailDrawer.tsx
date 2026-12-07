"use client";

import { useEffect, useState } from "react";
import DetailPanel from "@/components/DetailPanel";
import { useToast } from "@/components/Toast";
import { useFinanceStore, FinanceClient, Invoice } from "@/stores/useFinanceStore";

const fmtPKR = (n: number) => `Rs ${Math.round(n).toLocaleString("en-US")}`;
const fmtDate = (iso?: string | null) => iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

const linkStyle: React.CSSProperties = { color: "#ff6a00", textDecoration: "none" };

export default function FinanceClientDetailDrawer({
  clientId, onClose, onEdit, onMarkPaid, refreshKey,
}: {
  clientId: string | null;
  onClose: () => void;
  onEdit?: (client: FinanceClient) => void;
  onMarkPaid?: (client: FinanceClient) => void;
  refreshKey?: number;
}) {
  const { toast } = useToast();
  const { fetchDetail } = useFinanceStore();
  const [client, setClient] = useState<FinanceClient | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!clientId) { setClient(null); setInvoices([]); return; }
    setLoading(true);
    fetchDetail(clientId)
      .then((detail) => { setClient(detail.client); setInvoices(detail.invoices); })
      .catch(() => toast("Failed to load client detail.", "error"))
      .finally(() => setLoading(false));
  }, [clientId, refreshKey, fetchDetail, toast]);

  return (
    <DetailPanel
      open={!!clientId}
      onClose={onClose}
      title={loading ? "Loading..." : (client?.name || "—")}
      subtitle={client?.phone}
      fields={client ? [
        { label: "Phone", value: client.phone || "—" },
        { label: "Email", value: client.email || "—" },
        { label: "Monthly Amount", value: fmtPKR(client.monthlyAmount) },
        { label: "Tax", value: `${client.taxPercent || 0}%` },
        {
          label: "Items",
          fullWidth: true,
          value: (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {(client.items ?? []).map((it, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span>{it.packageType === "custom" ? (it.customPackageName || "Custom Package") : "Growth Package"} × {it.qty}</span>
                  <span style={{ color: "var(--muted)" }}>{fmtPKR(it.price * it.qty)}</span>
                </div>
              ))}
            </div>
          ),
        },
        { label: "Next Due Date", value: fmtDate(client.nextDueDate) },
        { label: "Status", value: client.status === "active" ? "Active" : "Paused" },
        { label: "Notes", value: client.notes, fullWidth: true },
        {
          label: "Invoice History",
          fullWidth: true,
          value: invoices.length === 0 ? "No invoices yet." : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {invoices.map((inv) => (
                <div key={inv._id} style={{ padding: 10, border: "1px solid var(--border)", background: "var(--surface2)" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4, gap: 8 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "var(--fg)" }}>{inv.invoiceNumber}</span>
                    <span style={{ fontSize: 11, color: "var(--muted)" }}>{fmtDate(inv.generatedAt)}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{inv.periodLabel} · {fmtPKR(inv.amount)}</div>
                  <a href={`/invoices/${inv._id}`} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 6, fontSize: 12, fontWeight: 600, ...linkStyle }}>
                    View / Print →
                  </a>
                </div>
              ))}
            </div>
          ),
        },
      ] : []}
      footer={client && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {onMarkPaid && (
            <button onClick={() => onMarkPaid(client)} style={{
              height: 38, border: "none", backgroundImage: "linear-gradient(135deg,#ff6a00,#ee0979)",
              color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", borderRadius: 0,
            }}>
              Mark This Cycle as Paid
            </button>
          )}
          {onEdit && (
            <button onClick={() => onEdit(client)} style={{
              height: 36, border: "1px solid var(--border)", background: "transparent", color: "var(--fg)",
              fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", borderRadius: 0,
            }}>
              Edit Client
            </button>
          )}
        </div>
      )}
    />
  );
}
