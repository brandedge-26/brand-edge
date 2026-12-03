import { create } from "zustand";
import api from "@/lib/axios";

export type ReplyCategory = "interested" | "question" | "not_interested" | "unsubscribe" | "out_of_office" | "bounce" | "other";
export type Inbox = "CO" | "AGENCY" | "PK";
export type ReplyTab = "all" | "unread" | "read";

export const REPLY_CATEGORIES: ReplyCategory[] = ["interested", "question", "not_interested", "unsubscribe", "out_of_office", "bounce", "other"];
export const INBOXES: Inbox[] = ["CO", "AGENCY", "PK"];

export const CATEGORY_LABELS: Record<ReplyCategory, string> = {
  interested: "Interested",
  question: "Question",
  not_interested: "Not Interested",
  unsubscribe: "Unsubscribe",
  out_of_office: "Out of Office",
  bounce: "Bounce",
  other: "Other",
};

export interface ReplyLeadSummary {
  _id: string;
  email: string;
  first_name: string;
  last_name: string;
  company: string;
  title: string;
  website: string;
  city: string;
  country: string;
  status: string;
}

export interface Reply {
  _id: string;
  lead_email: string;
  thread_id: string;
  inbox: Inbox | "";
  direction: "inbound" | "outbound";
  type: "reply_received" | "reply_sent";
  subject: string;
  body: string;
  category: ReplyCategory | "";
  summary: string;
  status: string;
  gmail_message_id: string;
  is_read: boolean;
  created_at: string;
  lead: ReplyLeadSummary | null;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
}

export interface ReplyCounts {
  all: number;
  unread: number;
  read: number;
}

interface FetchParams {
  tab?: ReplyTab;
  category?: ReplyCategory | "";
  inbox?: Inbox | "";
  search?: string;
  page?: number;
}

const EMPTY_PAGINATION: Pagination = { page: 1, pageSize: 25, total: 0, pageCount: 1 };
const EMPTY_COUNTS: ReplyCounts = { all: 0, unread: 0, read: 0 };

interface RepliesState {
  replies: Reply[];
  pagination: Pagination;
  counts: ReplyCounts;
  unreadCount: number;
  loading: boolean;
  fetch: (params?: FetchParams) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  setReadStatus: (id: string, is_read: boolean) => Promise<void>;
  markAllRead: () => Promise<void>;
}

export const useRepliesStore = create<RepliesState>((set) => ({
  replies: [],
  pagination: EMPTY_PAGINATION,
  counts: EMPTY_COUNTS,
  unreadCount: 0,
  loading: false,

  fetch: async (params = {}) => {
    set({ loading: true });
    try {
      const res = await api.get("/replies", {
        params: {
          tab: params.tab || undefined,
          category: params.category || undefined,
          inbox: params.inbox || undefined,
          search: params.search || undefined,
          page: params.page || 1,
        },
      });
      if (res.data.success) set({ replies: res.data.data, pagination: res.data.pagination, counts: res.data.counts });
    } catch {}
    finally { set({ loading: false }); }
  },

  fetchUnreadCount: async () => {
    try {
      const res = await api.get("/replies/unread-count");
      if (res.data.success) set({ unreadCount: res.data.data.count });
    } catch {}
  },

  setReadStatus: async (id, is_read) => {
    const res = await api.patch(`/replies/${id}`, { is_read });
    const updated = res.data.data;
    set((s) => ({
      replies: s.replies.map((r) => (r._id === id ? { ...r, is_read: updated.is_read } : r)),
      unreadCount: Math.max(0, s.unreadCount + (is_read ? -1 : 1)),
    }));
  },

  markAllRead: async () => {
    await api.patch("/replies/mark-all-read");
    set((s) => ({ replies: s.replies.map((r) => ({ ...r, is_read: true })), unreadCount: 0 }));
  },
}));
