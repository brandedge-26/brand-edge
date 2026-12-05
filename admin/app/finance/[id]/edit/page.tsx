"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useFinanceStore, FinanceClient } from "@/stores/useFinanceStore";
import FinanceClientForm from "@/components/FinanceClientForm";

export default function EditFinanceClientPage() {
  const { id } = useParams<{ id: string }>();
  const { fetchDetail } = useFinanceStore();
  const [client, setClient] = useState<FinanceClient | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    fetchDetail(id)
      .then((detail) => setClient(detail.client))
      .finally(() => setLoading(false));
  }, [id, fetchDetail]);

  if (loading) {
    return (
      <main style={{ padding: "32px 28px", minHeight: "calc(100vh - 56px)", background: "var(--bg)" }}>
        <p style={{ color: "var(--muted)" }}>Loading...</p>
      </main>
    );
  }

  if (!client) {
    return (
      <main style={{ padding: "32px 28px", minHeight: "calc(100vh - 56px)", background: "var(--bg)" }}>
        <p style={{ color: "#ef4444" }}>Client not found.</p>
      </main>
    );
  }

  return <FinanceClientForm mode="edit" initial={client} />;
}
