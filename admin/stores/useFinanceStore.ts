import { create } from "zustand";
import api from "@/lib/axios";

export type FinanceStatus = "active" | "paused";
export type DueStatus = "overdue" | "due_soon" | "pending" | "paused";
export type PackageType = "growth" | "custom";

export interface FinanceItem {
  packageType: PackageType;
  customPackageName: string;
  price: number;
  qty: number;
}

export interface FinanceClient {
  _id: string;
  name: string;
  email: string;
  phone: string;
  items: FinanceItem[];
  monthlyAmount: number;
  taxPercent: number;
  currency: string;
  nextDueDate: string;
  latestInvoiceId: string | null;
  status: FinanceStatus;
  notes: string;
  dueStatus: DueStatus;
  createdAt: string;
}

export interface InvoiceItem {
  label: string;
  price: number;
  qty: number;
  total: number;
}

export interface Invoice {
  _id: string;
  invoiceNumber: string;
  financeClient: string;
  clientNameSnapshot: string;
  clientEmailSnapshot: string;
  clientPhoneSnapshot: string;
  items: InvoiceItem[];
  amount: number;
  taxPercent: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  generatedAt: string;
  dueDate: string;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
}

export interface FinanceStats {
  activeClients: number;
  overdueCount: number;
  dueThisWeek: number;
  totalMonthlyRevenue: number;
}

export interface FinanceClientInput {
  name: string;
  phone: string;
  email?: string;
  items: FinanceItem[];
  taxPercent?: number;
  nextDueDate: string;
  status?: FinanceStatus;
  notes?: string;
}

interface FetchParams {
  search?: string;
  status?: FinanceStatus | "";
  dueStatus?: "overdue" | "due_soon" | "pending" | "";
  page?: number;
}

const EMPTY_PAGINATION: Pagination = { page: 1, pageSize: 25, total: 0, pageCount: 1 };

interface FinanceState {
  clients: FinanceClient[];
  pagination: Pagination;
  stats: FinanceStats | null;
  loading: boolean;
  fetch: (params?: FetchParams) => Promise<void>;
  fetchStats: () => Promise<void>;
  fetchDetail: (id: string) => Promise<{ client: FinanceClient; invoices: Invoice[] }>;
  create: (data: FinanceClientInput) => Promise<FinanceClient>;
  update: (id: string, data: Partial<FinanceClientInput>) => Promise<FinanceClient>;
  remove: (id: string) => Promise<void>;
  markPaid: (id: string) => Promise<{ client: FinanceClient; invoice: Invoice }>;
}

export const useFinanceStore = create<FinanceState>((set) => ({
  clients: [],
  pagination: EMPTY_PAGINATION,
  stats: null,
  loading: false,

  fetch: async (params = {}) => {
    set({ loading: true });
    try {
      const res = await api.get("/finance/clients", {
        params: {
          search: params.search || undefined,
          status: params.status || undefined,
          dueStatus: params.dueStatus || undefined,
          page: params.page || 1,
        },
      });
      if (res.data.success) set({ clients: res.data.data, pagination: res.data.pagination });
    } catch {}
    finally { set({ loading: false }); }
  },

  fetchStats: async () => {
    try {
      const res = await api.get("/finance/stats");
      if (res.data.success) set({ stats: res.data.data });
    } catch {}
  },

  fetchDetail: async (id) => {
    const res = await api.get(`/finance/clients/${id}`);
    return res.data.data;
  },

  create: async (data) => {
    const res = await api.post("/finance/clients", data);
    const created: FinanceClient = res.data.data;
    set((s) => ({ clients: [created, ...s.clients] }));
    return created;
  },

  update: async (id, data) => {
    const res = await api.patch(`/finance/clients/${id}`, data);
    const updated: FinanceClient = res.data.data;
    set((s) => ({ clients: s.clients.map((c) => (c._id === id ? updated : c)) }));
    return updated;
  },

  remove: async (id) => {
    await api.delete(`/finance/clients/${id}`);
    set((s) => ({ clients: s.clients.filter((c) => c._id !== id) }));
  },

  markPaid: async (id) => {
    const res = await api.post(`/finance/clients/${id}/mark-paid`);
    const { client, invoice } = res.data.data;
    set((s) => ({ clients: s.clients.map((c) => (c._id === id ? client : c)) }));
    return { client, invoice };
  },
}));
