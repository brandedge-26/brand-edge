"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  useFinanceStore, FinanceClient, FinanceClientInput, FinanceStatus, PackageType,
} from "@/stores/useFinanceStore";
import { useToast } from "@/components/Toast";

const toDateInputValue = (iso?: string | null) => iso ? new Date(iso).toISOString().slice(0, 10) : "";

const fieldLabelStyle: React.CSSProperties = {
  display: "block", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--muted)", marginBottom: 6,
};
const inputStyle = (focused: boolean): React.CSSProperties => ({
  width: "100%", height: 38, padding: "0 12px",
  border: focused ? "2px solid transparent" : "2px solid var(--border)",
  borderRadius: 0,
  background: focused ? "transparent" : "var(--surface2)",
  backgroundImage: focused ? "linear-gradient(var(--surface), var(--surface)), linear-gradient(135deg,#ff6a00,#ee0979)" : "none",
  backgroundOrigin: focused ? "border-box" : "padding-box",
  backgroundClip: focused ? "padding-box, border-box" : "border-box",
  color: "var(--fg)", fontSize: 13, fontFamily: "inherit", outline: "none",
  boxSizing: "border-box" as const,
});

interface ItemRow {
  packageType: PackageType;
  customPackageName: string;
  price: string;
  qty: string;
}

const emptyItem = (): ItemRow => ({ packageType: "growth", customPackageName: "", price: "", qty: "1" });

export default function FinanceClientForm({ mode, initial }: { mode: "add" | "edit"; initial?: FinanceClient }) {
  const router = useRouter();
  const { toast } = useToast();
  const { create, update } = useFinanceStore();

  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [taxPercent, setTaxPercent] = useState(initial ? String(initial.taxPercent ?? 0) : "0");
  const [nextDueDate, setNextDueDate] = useState(initial ? toDateInputValue(initial.nextDueDate) : "");
  const [status, setStatus] = useState<FinanceStatus>(initial?.status ?? "active");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [items, setItems] = useState<ItemRow[]>(
    initial?.items?.length
      ? initial.items.map((it) => ({ packageType: it.packageType, customPackageName: it.customPackageName, price: String(it.price), qty: String(it.qty) }))
      : [emptyItem()]
  );
  const [focused, setFocused] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const updateItem = (index: number, patch: Partial<ItemRow>) => {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  };
  const addItem = () => setItems((prev) => [...prev, emptyItem()]);
  const removeItem = (index: number) => setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));

  const itemsValid = items.every((it) =>
    it.price !== "" && Number(it.price) >= 0 && it.qty !== "" && Number(it.qty) >= 1 &&
    (it.packageType !== "custom" || it.customPackageName.trim())
  );
  const valid = name.trim() && phone.trim() && nextDueDate && itemsValid;

  const subtotal = items.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    try {
      const payload: FinanceClientInput = {
        name: name.trim(),
        phone: phone.trim(),
        items: items.map((it) => ({
          packageType: it.packageType,
          customPackageName: it.packageType === "custom" ? it.customPackageName.trim() : "",
          price: Number(it.price) || 0,
          qty: Number(it.qty) || 1,
        })),
        taxPercent: Number(taxPercent) || 0,
        nextDueDate,
        status,
        notes: notes.trim(),
      };
      if (mode === "add") {
        await create(payload);
        toast("Finance client added — invoice generated.");
      } else if (initial) {
        await update(initial._id, payload);
        toast("Client updated.");
      }
      router.push("/finance");
    } catch {
      toast(mode === "add" ? "Failed to add client." : "Failed to update client.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main style={{ padding: "32px 28px", minHeight: "calc(100vh - 56px)", background: "var(--bg)" }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: "var(--fg)", marginBottom: 24 }}>
          {mode === "add" ? "Add Finance Client" : "Edit Finance Client"}
        </h2>

        <form onSubmit={handleSubmit} style={{ background: "var(--surface)", border: "1px solid var(--border)", padding: 32 }}>
          <div style={{ display: "flex", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 200px" }}>
              <label style={fieldLabelStyle}>Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} onFocus={() => setFocused("name")} onBlur={() => setFocused(null)} style={inputStyle(focused === "name")} required />
            </div>
            <div style={{ flex: "1 1 200px" }}>
              <label style={fieldLabelStyle}>Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} onFocus={() => setFocused("phone")} onBlur={() => setFocused(null)} style={inputStyle(focused === "phone")} required />
            </div>
          </div>

          {/* ITEMS */}
          <div style={{ marginBottom: 16 }}>
            <label style={fieldLabelStyle}>Items</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {items.map((item, i) => (
                <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-end", padding: 14, border: "1px solid var(--border)", background: "var(--surface2)", flexWrap: "wrap" }}>
                  <div style={{ flex: "1 1 160px", minWidth: 160 }}>
                    <label style={{ ...fieldLabelStyle, fontSize: 10 }}>Package</label>
                    <select value={item.packageType} onChange={(e) => updateItem(i, { packageType: e.target.value as PackageType })} style={{ ...inputStyle(false), cursor: "pointer", height: 36 }}>
                      <option value="growth">Growth Package</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  {item.packageType === "custom" && (
                    <div style={{ flex: "1 1 180px", minWidth: 160 }}>
                      <label style={{ ...fieldLabelStyle, fontSize: 10 }}>Custom Name</label>
                      <input value={item.customPackageName} onChange={(e) => updateItem(i, { customPackageName: e.target.value })} placeholder="e.g. Website Redesign" style={{ ...inputStyle(false), height: 36 }} />
                    </div>
                  )}
                  <div style={{ width: 110 }}>
                    <label style={{ ...fieldLabelStyle, fontSize: 10 }}>Price (Rs)</label>
                    <input type="number" min={0} value={item.price} onChange={(e) => updateItem(i, { price: e.target.value })} style={{ ...inputStyle(false), height: 36 }} required />
                  </div>
                  <div style={{ width: 70 }}>
                    <label style={{ ...fieldLabelStyle, fontSize: 10 }}>Qty</label>
                    <input type="number" min={1} value={item.qty} onChange={(e) => updateItem(i, { qty: e.target.value })} style={{ ...inputStyle(false), height: 36 }} required />
                  </div>
                  <button type="button" onClick={() => removeItem(i)} disabled={items.length === 1} title="Remove item" style={{
                    height: 36, width: 36, border: "1px solid rgba(239,68,68,0.35)", background: "transparent",
                    color: items.length === 1 ? "var(--muted)" : "#ef4444", cursor: items.length === 1 ? "not-allowed" : "pointer",
                    opacity: items.length === 1 ? 0.4 : 1, fontSize: 16, fontWeight: 700, borderRadius: 0, fontFamily: "inherit",
                  }}>×</button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addItem} style={{
              marginTop: 10, height: 34, padding: "0 14px", border: "1px dashed var(--border)", background: "transparent",
              color: "var(--fg)", fontSize: 12, fontWeight: 600, cursor: "pointer", borderRadius: 0, fontFamily: "inherit",
            }}>
              + Add Item
            </button>
            <div style={{ marginTop: 10, fontSize: 13, fontWeight: 700, color: "var(--fg)", textAlign: "right" }}>
              Subtotal: Rs {subtotal.toLocaleString("en-US")}
            </div>
          </div>

          <div style={{ display: "flex", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 160px" }}>
              <label style={fieldLabelStyle}>Tax (%)</label>
              <input type="number" min={0} value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} onFocus={() => setFocused("tax")} onBlur={() => setFocused(null)} style={inputStyle(focused === "tax")} />
            </div>
            <div style={{ flex: "1 1 160px" }}>
              <label style={fieldLabelStyle}>Next Due Date</label>
              <input type="date" value={nextDueDate} onChange={(e) => setNextDueDate(e.target.value)} onFocus={() => setFocused("date")} onBlur={() => setFocused(null)} style={inputStyle(focused === "date")} required />
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={fieldLabelStyle}>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as FinanceStatus)} style={{ ...inputStyle(false), cursor: "pointer" }}>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
          </div>

          <div style={{ marginBottom: 28 }}>
            <label style={fieldLabelStyle}>Notes (optional)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} onFocus={() => setFocused("notes")} onBlur={() => setFocused(null)} rows={3} style={{ ...inputStyle(focused === "notes"), height: "auto", padding: 10, resize: "vertical" as const }} />
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <button type="button" onClick={() => router.push("/finance")} style={{
              padding: "10px 22px", border: "1px solid var(--border)", background: "transparent",
              color: "var(--fg)", fontSize: 13, fontWeight: 500, cursor: "pointer", borderRadius: 0,
            }}>Cancel</button>
            <button type="submit" disabled={!valid || saving} style={{
              padding: "10px 24px", border: "none",
              backgroundImage: (!valid || saving) ? "none" : "linear-gradient(135deg,#ff6a00,#ee0979)",
              backgroundColor: (!valid || saving) ? "var(--surface2)" : "transparent",
              color: (!valid || saving) ? "var(--muted)" : "#fff",
              fontSize: 13, fontWeight: 700, cursor: (!valid || saving) ? "not-allowed" : "pointer", borderRadius: 0,
            }}>
              {saving ? "Saving..." : mode === "add" ? "Add Client" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
