"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import api from "@/lib/axios";
import { Invoice } from "@/stores/useFinanceStore";

const ORANGE = "#f15a24";

const fmtPKR = (n: number) => Math.round(n).toLocaleString("en-US");
const fmtDate = (iso?: string | null) => iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "2-digit" }) : "--";

const thCell: React.CSSProperties = {
  padding: "12px 16px", fontSize: 12, fontWeight: 800, letterSpacing: "0.04em",
  color: "#fff", textTransform: "uppercase",
};
const tdCell: React.CSSProperties = {
  padding: "16px", fontSize: 13, color: "#111",
};
const payLabelCell: React.CSSProperties = {
  paddingRight: 16, paddingBottom: 6, color: "#555", whiteSpace: "nowrap",
};

export default function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    api.get(`/finance/invoices/${id}`)
      .then((res) => { if (res.data.success) setInvoice(res.data.data); else setError(true); })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [id]);

  // Renders exactly what's on screen to a canvas, then drops that image into a
  // PDF sized to match — avoids the browser's print-to-PDF path entirely,
  // which was dropping backgrounds/colors and reflowing the layout.
  const handleDownloadPdf = async () => {
    if (!printRef.current || !invoice || downloading) return;
    setDownloading(true);
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(printRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: canvas.width >= canvas.height ? "landscape" : "portrait",
        unit: "px",
        format: [canvas.width, canvas.height],
      });
      pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save(`Invoice-${invoice.invoiceNumber}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", padding: "40px 20px" }}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; }
        }
      `}</style>

      <div className="no-print" style={{ maxWidth: 760, margin: "0 auto 20px", display: "flex", justifyContent: "flex-end" }}>
        {invoice && (
          <button onClick={handleDownloadPdf} disabled={downloading} style={{
            height: 38, padding: "0 18px", border: "none",
            backgroundImage: "linear-gradient(135deg,#ff6a00,#ee0979)", color: "#fff",
            fontSize: 13, fontWeight: 700, cursor: downloading ? "default" : "pointer", borderRadius: 0, fontFamily: "inherit",
            opacity: downloading ? 0.7 : 1,
          }}>
            {downloading ? "Generating PDF..." : "Download PDF"}
          </button>
        )}
      </div>

      <div ref={printRef} style={{
        maxWidth: 760, margin: "0 auto", background: "#fff", color: "#111",
        overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.1)",
      }}>
        {loading ? (
          <p style={{ padding: 40, color: "#666" }}>Loading...</p>
        ) : error || !invoice ? (
          <p style={{ padding: 40, color: "#ef4444" }}>Invoice not found.</p>
        ) : (
          <>
            {/* HEADER — black band with a rounded white cutout carrying the INVOICE title */}
            <div style={{ position: "relative", background: "#000", minHeight: 150 }}>
              <div style={{ position: "relative", zIndex: 1, padding: "30px 0 30px 40px", maxWidth: "48%" }}>
                <img src="/brand-logo.png" alt="Brand Edge Creations" width={130} height={45} style={{ width: 130, height: "auto", display: "block" }} />
                <div style={{
                  marginTop: 8, width: 130, fontSize: 8, fontWeight: 700, letterSpacing: "0.03em",
                  lineHeight: 1.4, color: "#fff", textTransform: "uppercase",
                }}>
                  Building Brands That Stands Out
                </div>
              </div>
              <div style={{
                position: "absolute", top: 0, right: 0, bottom: 0, width: "56%",
                background: "#fff", borderTopLeftRadius: 90,
                display: "flex", alignItems: "center", justifyContent: "flex-end",
                padding: "0 40px",
              }}>
                <h1 style={{ margin: 0, fontSize: 44, fontWeight: 800, letterSpacing: "0.16em", color: "#111" }}>INVOICE</h1>
              </div>
            </div>

            <div style={{ padding: "36px 44px 0" }}>
              {/* INVOICE #  /  BILL TO */}
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 24, marginBottom: 32 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: "0.04em" }}>
                    INVOICE #&nbsp;&nbsp;<span style={{ fontWeight: 400 }}>{invoice.invoiceNumber}</span>
                  </div>
                  <div style={{ marginTop: 12, fontSize: 12, fontWeight: 800, letterSpacing: "0.02em" }}>
                    INVOICE DATE&nbsp;&nbsp;:&nbsp;&nbsp;<span style={{ fontWeight: 400 }}>{fmtDate(invoice.generatedAt)}</span>
                  </div>
                  <div style={{ marginTop: 4, fontSize: 12, fontWeight: 800, letterSpacing: "0.02em" }}>
                    DUE DATE&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:&nbsp;&nbsp;<span style={{ fontWeight: 400 }}>{fmtDate(invoice.dueDate)}</span>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: "0.04em" }}>BILL TO</div>
                  <div style={{ marginTop: 12, fontSize: 13, fontWeight: 700 }}>{invoice.clientNameSnapshot}</div>
                  {invoice.clientPhoneSnapshot && <div style={{ fontSize: 12, color: "#555", marginTop: 2 }}>{invoice.clientPhoneSnapshot}</div>}
                  {invoice.clientEmailSnapshot && <div style={{ fontSize: 12, color: "#555", marginTop: 2 }}>{invoice.clientEmailSnapshot}</div>}
                </div>
              </div>

              {/* ITEMS TABLE */}
              <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 20 }}>
                <thead>
                  <tr style={{ background: ORANGE }}>
                    <th style={{ ...thCell, textAlign: "center", width: 44 }}>NO</th>
                    <th style={{ ...thCell, textAlign: "left" }}>PACKAGE</th>
                    <th style={{ ...thCell, textAlign: "right" }}>PRICE</th>
                    <th style={{ ...thCell, textAlign: "right" }}>QTY</th>
                    <th style={{ ...thCell, textAlign: "right" }}>TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  {(invoice.items ?? []).map((item, i) => (
                    <tr key={i} style={{ background: "#f5f5f5" }}>
                      <td style={{ ...tdCell, textAlign: "center" }}>{i + 1}</td>
                      <td style={{ ...tdCell, fontWeight: 700 }}>{item.label.toUpperCase()} — {invoice.periodLabel.toUpperCase()}</td>
                      <td style={{ ...tdCell, textAlign: "right" }}>{fmtPKR(item.price)}</td>
                      <td style={{ ...tdCell, textAlign: "right" }}>{item.qty}</td>
                      <td style={{ ...tdCell, textAlign: "right" }}>{fmtPKR(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* TOTALS */}
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 40 }}>
                <div style={{ width: 240 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 16px", background: "#f5f5f5", fontSize: 12, fontWeight: 700 }}>
                    <span>SUB-TOTAL</span><span>{fmtPKR(invoice.amount)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 16px", background: "#f5f5f5", fontSize: 12, fontWeight: 700, marginTop: 2 }}>
                    <span>TAX ({invoice.taxPercent || 0}%)</span><span>{fmtPKR(invoice.taxAmount || 0)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "11px 16px", background: ORANGE, color: "#fff", fontSize: 14, fontWeight: 800, marginTop: 4 }}>
                    <span>Total Due</span><span>{fmtPKR(invoice.totalAmount || invoice.amount)}</span>
                  </div>
                </div>
              </div>

              {/* PAYMENT METHOD  /  SIGNATURE */}
              <div style={{ display: "flex", justifyContent: "space-between", gap: 24, marginBottom: 28 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: "0.02em", marginBottom: 10 }}>PAYMENT METHOD</div>
                  <table style={{ fontSize: 12, borderCollapse: "collapse" }}>
                    <tbody>
                      <tr><td style={payLabelCell}>Bank</td><td style={{ paddingBottom: 6 }}>: UBL</td></tr>
                      <tr><td style={payLabelCell}>Account Name</td><td style={{ paddingBottom: 6 }}>: MUHAMMAD TALHA KHAN</td></tr>
                      <tr><td style={payLabelCell}>IBAN</td><td style={{ paddingBottom: 6 }}>: PK39UNIL0109000389182711</td></tr>
                      <tr><td style={payLabelCell}>Account Number</td><td style={{ paddingBottom: 6 }}>: 2510389182711</td></tr>
                    </tbody>
                  </table>
                  <div style={{ fontSize: 13, fontWeight: 800, marginTop: 12, marginBottom: 4 }}>OTHER METHODS</div>
                  <div style={{ fontSize: 12, color: "#333" }}>: Nayapay / Easypaisa / JazzCash</div>
                </div>
                <div style={{ textAlign: "center", minWidth: 170, alignSelf: "flex-end" }}>
                  <img src="/ceo-signature.png" alt="Ubaid Khan signature" style={{ height: 54, width: "auto", display: "block", margin: "0 auto" }} />
                  <div style={{ borderTop: "1px solid #ccc", paddingTop: 6, marginTop: 2, fontSize: 13, fontWeight: 800 }}>UBAID KHAN</div>
                  <div style={{ fontSize: 11, color: "#888", marginTop: 2 }}>CEO</div>
                </div>
              </div>

              {/* TERMS */}
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 6 }}>TERMS AND CONDITIONS</div>
                <p style={{ fontSize: 12, color: "#555", lineHeight: 1.6, margin: 0, maxWidth: 420 }}>
                  Please make the payment by the due date to the account below. We accept bank transfer, credit card, or check.
                </p>
              </div>

              <p style={{ textAlign: "center", fontSize: 13, fontWeight: 800, letterSpacing: "0.08em", paddingBottom: 28, margin: 0 }}>
                THANK YOU FOR YOUR BUSINESS
              </p>
            </div>

            {/* FOOTER */}
            <div style={{ background: "#000", color: "#fff", display: "flex", justifyContent: "space-between", padding: "14px 44px", fontSize: 12 }}>
              <span>brandedgecreations.pk</span>
              <span>info@brandedgecreations.pk</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
