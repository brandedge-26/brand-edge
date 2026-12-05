"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import { useNotificationsStore } from "@/stores/useNotificationsStore";
import { useSalesRepsStore } from "@/stores/useSalesRepsStore";
import { useRepliesStore } from "@/stores/useRepliesStore";
import { useFinanceStore } from "@/stores/useFinanceStore";
import PushNotificationToggle from "@/components/PushNotificationToggle";

// ── Icons ──────────────────────────────────────────────────────────────────
const GridIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
    <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
  </svg>
);
const CalendarIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <rect x="3" y="4" width="18" height="18"/>
    <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
    <line x1="3" y1="10" x2="21" y2="10"/>
  </svg>
);
const UsersIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);
const BellIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>
);
const RefreshIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <polyline points="23 4 23 10 17 10"/>
    <polyline points="1 20 1 14 7 14"/>
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10"/>
    <path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14"/>
  </svg>
);
const BriefcaseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <rect x="2" y="7" width="20" height="14"/>
    <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>
  </svg>
);
const TrendingUpIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
    <polyline points="17 6 23 6 23 12"/>
  </svg>
);
const SunIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <circle cx="12" cy="12" r="5"/>
    <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
    <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
  </svg>
);
const MoonIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
  </svg>
);
const MenuIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <line x1="3" y1="6" x2="21" y2="6"/>
    <line x1="3" y1="12" x2="21" y2="12"/>
    <line x1="3" y1="18" x2="21" y2="18"/>
  </svg>
);
const XIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const ChevronLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);
const ChevronRightIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <polyline points="9 18 15 12 9 6"/>
  </svg>
);
const ChevronDownSmallIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);
const CheckSquareIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M9 11l3 3L22 4"/>
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
  </svg>
);
const TargetIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
  </svg>
);
const MessageSquareIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
  </svg>
);
const DollarSignIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
  </svg>
);

// ── Nav config ─────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { href: "/",               label: "Overview",       icon: GridIcon },
  { href: "/leads",          label: "Leads",          icon: TargetIcon },
  { href: "/replied",        label: "Replied",        icon: MessageSquareIcon },
  { href: "/consultations",  label: "Consultations",  icon: CalendarIcon },
  { href: "/contacts",       label: "Contacts",       icon: UsersIcon },
  { href: "/careers",        label: "Careers",        icon: BriefcaseIcon },
  { href: "/sales-team",     label: "Sales Team",     icon: TrendingUpIcon },
  { href: "/closed-clients", label: "Closed Clients", icon: CheckSquareIcon },
  { href: "/finance",        label: "Finance",        icon: DollarSignIcon },
  { href: "/notifications",  label: "Notifications",  icon: BellIcon },
];

const PAGE_TITLES: Record<string, string> = {
  "/":               "Overview",
  "/leads":          "Leads",
  "/replied":        "Replied",
  "/consultations":  "Consultations",
  "/contacts":       "Contacts",
  "/careers":        "Careers",
  "/sales-team":     "Sales Team",
  "/closed-clients": "Closed Clients",
  "/calls":          "Calls",
  "/finance":        "Finance",
  "/notifications":  "Notifications",
};

// ── LogOut Icon ────────────────────────────────────────────────────────────
const LogOutIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
    <polyline points="16 17 21 12 16 7"/>
    <line x1="21" y1="12" x2="9" y2="12"/>
  </svg>
);

// ── AdminShell ─────────────────────────────────────────────────────────────
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuthStore();
  const { notifications, fetch: fetchNotifs } = useNotificationsStore();
  const { reps, fetch: fetchReps } = useSalesRepsStore();
  const { unreadCount: repliesUnread, fetchUnreadCount: fetchRepliesUnread } = useRepliesStore();
  const { stats: financeStats, fetchStats: fetchFinanceStats } = useFinanceStore();
  const [theme, setTheme]     = useState<"dark" | "light">("dark");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [salesTeamExpanded, setSalesTeamExpanded] = useState(() => pathname.startsWith("/sales-team"));

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  // After mount: read localStorage and sync DOM
  useEffect(() => {
    const savedTheme     = (localStorage.getItem("admin-theme") as "dark" | "light") || "dark";
    const savedCollapsed = localStorage.getItem("admin-sidebar-collapsed") === "true";
    setTheme(savedTheme);
    setCollapsed(savedCollapsed);
    document.documentElement.setAttribute("data-theme", savedTheme);
    document.documentElement.style.setProperty("--sidebar-w", savedCollapsed ? "60px" : "240px");
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("admin-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty("--sidebar-w", collapsed ? "60px" : "240px");
    localStorage.setItem("admin-sidebar-collapsed", String(collapsed));
  }, [collapsed]);

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  useEffect(() => { fetchNotifs(); }, [fetchNotifs]);
  useEffect(() => { fetchReps(); }, [fetchReps]);
  useEffect(() => { fetchRepliesUnread(); }, [fetchRepliesUnread]);
  useEffect(() => { fetchFinanceStats(); }, [fetchFinanceStats]);

  if (pathname === "/login" || pathname.startsWith("/invoices/")) return <>{children}</>;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));
  const sidebarW    = collapsed ? 60 : 240;
  const pageTitle   = PAGE_TITLES[pathname] ?? (pathname.startsWith("/sales-team/") ? "Salesman Detail" : "Admin");
  const isDark      = theme === "dark";

  // ── Theme-aware sidebar palette ──
  const sb = {
    bg:         isDark ? "#0d0d0d" : "#f8f8f8",
    border:     isDark ? "#1e1e1e" : "#e2e2e2",
    title:      isDark ? "#ffffff" : "#111111",
    sub:        isDark ? "#4a4a4a" : "#aaaaaa",
    text:       isDark ? "#888888" : "#666666",
    hover:      isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)",
    btnBg:      isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
    btnBorder:  isDark ? "#2a2a2a" : "#d8d8d8",
    btnColor:   isDark ? "#888888" : "#555555",
  };

  // ── Sidebar content (shared for desktop + mobile) ──────────────────────
  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: sb.bg,
        borderRight: `1px solid ${sb.border}`,
        overflow: "hidden",
        transition: "background 0.2s",
      }}>
        {/* ── Header ── */}
        <div style={{
          height: 56,
          display: "flex",
          alignItems: "center",
          padding: isCollapsed ? "0 14px" : "0 18px",
          gap: 10,
          borderBottom: `1px solid ${sb.border}`,
          flexShrink: 0,
          justifyContent: isCollapsed ? "center" : "flex-start",
        }}>
          {/* Logo square */}
          <div style={{
            width: 30, height: 30,
            backgroundImage: "linear-gradient(135deg,#ff6a00,#ee0979)",
            display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0,
          }}>
            <span style={{ color: "#fff", fontWeight: 700, fontSize: 13, letterSpacing: "-0.5px" }}>BE</span>
          </div>
          {!isCollapsed && (
            <div style={{ overflow: "hidden" }}>
              <div style={{ color: sb.title, fontWeight: 700, fontSize: 13, lineHeight: 1.2, whiteSpace: "nowrap" }}>
                Brand Edge
              </div>
              <div style={{ color: sb.sub, fontSize: 10, whiteSpace: "nowrap", marginTop: 1, letterSpacing: "0.06em", textTransform: "uppercase" }}>
                Admin Panel
              </div>
            </div>
          )}
          {/* Mobile close btn */}
          {isMobile && (
            <button onClick={() => setMobileOpen(false)} style={{
              marginLeft: "auto", background: "transparent", border: "none",
              color: sb.text, cursor: "pointer", display: "flex", alignItems: "center", padding: 4,
            }}>
              <XIcon />
            </button>
          )}
        </div>

        {/* ── Nav ── */}
        <nav style={{ flex: 1, padding: "10px 8px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
            const isSalesTeam = href === "/sales-team";
            const isReplied = href === "/replied";
            const isFinance = href === "/finance";
            return (
              <div key={href}>
                <Link href={href} style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: isCollapsed ? "10px 0" : "10px 12px",
                  justifyContent: isCollapsed ? "center" : "flex-start",
                  textDecoration: "none",
                  color: isActive ? "#fff" : sb.text,
                  backgroundImage: isActive ? "linear-gradient(135deg,#ff6a00,#ee0979)" : "none",
                  backgroundColor: isActive ? undefined : "transparent",
                  borderLeft: isActive ? "3px solid rgba(255,255,255,0.55)" : "3px solid transparent",
                  fontSize: 13,
                  fontWeight: isActive ? 600 : 400,
                  transition: "color 0.15s, background 0.15s",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    (e.currentTarget as HTMLAnchorElement).style.color = sb.title;
                    (e.currentTarget as HTMLAnchorElement).style.background = sb.hover;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    (e.currentTarget as HTMLAnchorElement).style.color = sb.text;
                    (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                  }
                }}>
                  <span style={{ flexShrink: 0, display: "flex" }}><Icon /></span>
                  {!isCollapsed && <span style={{ whiteSpace: "nowrap", flex: 1 }}>{label}</span>}
                  {isReplied && !isCollapsed && repliesUnread > 0 && (
                    <span style={{
                      minWidth: 17, height: 17, padding: "0 4px",
                      background: isActive ? "rgba(255,255,255,0.3)" : "linear-gradient(135deg,#ff6a00,#ee0979)",
                      color: "#fff", fontSize: 10, fontWeight: 700,
                      borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                      lineHeight: 1, flexShrink: 0,
                    }}>
                      {repliesUnread > 9 ? "9+" : repliesUnread}
                    </span>
                  )}
                  {isFinance && !isCollapsed && (financeStats?.overdueCount ?? 0) > 0 && (
                    <span style={{
                      minWidth: 17, height: 17, padding: "0 4px",
                      background: isActive ? "rgba(255,255,255,0.3)" : "#ef4444",
                      color: "#fff", fontSize: 10, fontWeight: 700,
                      borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                      lineHeight: 1, flexShrink: 0,
                    }}>
                      {financeStats!.overdueCount > 9 ? "9+" : financeStats!.overdueCount}
                    </span>
                  )}
                  {isSalesTeam && !isCollapsed && reps.length > 0 && (
                    <span
                      role="button"
                      aria-label={salesTeamExpanded ? "Collapse sales team list" : "Expand sales team list"}
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setSalesTeamExpanded((v) => !v); }}
                      style={{
                        display: "flex", alignItems: "center", justifyContent: "center",
                        flexShrink: 0, padding: 4, marginLeft: 4,
                        transform: salesTeamExpanded ? "rotate(0deg)" : "rotate(-90deg)",
                        transition: "transform 0.15s",
                      }}
                    >
                      <ChevronDownSmallIcon />
                    </span>
                  )}
                </Link>

                {/* Expanded salesman list under Sales Team */}
                {isSalesTeam && !isCollapsed && reps.length > 0 && salesTeamExpanded && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 1, marginTop: 1 }}>
                    {reps.map((rep) => {
                      const repHref = `/sales-team/${rep._id}`;
                      const repActive = pathname === repHref || pathname.startsWith(repHref + "/");
                      return (
                        <Link key={rep._id} href={`/sales-team/${rep._id}`} style={{
                          display: "block",
                          padding: "7px 12px 7px 38px",
                          textDecoration: "none",
                          fontSize: 12,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          color: repActive ? sb.title : sb.sub,
                          background: repActive ? sb.hover : "transparent",
                          fontWeight: repActive ? 600 : 400,
                          transition: "color 0.15s, background 0.15s",
                        }}
                        onMouseEnter={(e) => {
                          if (!repActive) {
                            (e.currentTarget as HTMLAnchorElement).style.color = sb.text;
                            (e.currentTarget as HTMLAnchorElement).style.background = sb.hover;
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!repActive) {
                            (e.currentTarget as HTMLAnchorElement).style.color = sb.sub;
                            (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                          }
                        }}>
                          {rep.name}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* ── Footer ── */}
        <div style={{
          borderTop: `1px solid ${sb.border}`,
          padding: isCollapsed ? "12px 8px" : "12px 16px",
          display: "flex",
          flexDirection: isCollapsed ? "column" : "row",
          alignItems: "center",
          gap: 8,
          flexShrink: 0,
        }}>
          {/* Theme toggle */}
          <button onClick={toggleTheme} title={isDark ? "Light mode" : "Dark mode"} style={{
            background: sb.btnBg,
            border: `1px solid ${sb.btnBorder}`,
            color: sb.btnColor,
            cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            width: 30, height: 30,
            borderRadius: 0, flexShrink: 0,
            transition: "background 0.15s, color 0.15s",
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = sb.title; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = sb.btnColor; }}>
            {isDark ? <SunIcon /> : <MoonIcon />}
          </button>
          {/* Logout button */}
          {!isCollapsed && (
            <button onClick={handleLogout} style={{
              background: "transparent", border: "none", cursor: "pointer",
              color: sb.text, fontSize: 12, fontWeight: 500, fontFamily: "inherit",
              display: "flex", alignItems: "center", gap: 6, padding: "4px 0",
              whiteSpace: "nowrap",
            }}>
              <LogOutIcon />
              Logout
            </button>
          )}
          {/* Collapse toggle (desktop only) */}
          {!isMobile && (
            <button onClick={() => setCollapsed((c) => !c)} title={collapsed ? "Expand" : "Collapse"} style={{
              background: sb.btnBg,
              border: `1px solid ${sb.btnBorder}`,
              color: sb.btnColor,
              cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              width: 30, height: 30,
              borderRadius: 0, flexShrink: 0,
              marginLeft: isCollapsed ? 0 : "auto",
              transition: "background 0.15s, color 0.15s",
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = sb.title; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = sb.btnColor; }}>
              {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* ── Desktop sidebar ── */}
      <div style={{
        position: "fixed", top: 0, left: 0, height: "100%", width: sidebarW,
        zIndex: 100, display: "none",
        transition: "width 0.22s cubic-bezier(0.4,0,0.2,1)",
      }} className="md-sidebar">
        <style>{`@media(min-width:768px){.md-sidebar{display:block!important}}`}</style>
        <SidebarContent />
      </div>

      {/* ── Mobile overlay ── */}
      {mobileOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex" }}>
          <div onClick={() => setMobileOpen(false)} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.65)" }} />
          <div style={{ position: "relative", zIndex: 201, height: "100%", width: 240 }}>
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* ── Main area ── */}
      <div className="admin-main" style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
        {/* Topbar */}
        <header style={{
          height: 56,
          borderBottom: "1px solid var(--border)",
          background: "var(--surface)",
          display: "flex", alignItems: "center",
          padding: "0 24px", gap: 12,
          position: "sticky", top: 0, zIndex: 50, flexShrink: 0,
        }}>
          {/* Mobile hamburger */}
          <button onClick={() => setMobileOpen(true)} style={{
            background: "transparent", border: "none", color: "var(--fg)",
            cursor: "pointer", display: "flex", alignItems: "center", padding: 4, borderRadius: 0,
          }} className="mobile-menu-btn">
            <style>{`@media(min-width:768px){.mobile-menu-btn{display:none!important}}`}</style>
            <MenuIcon />
          </button>

          {/* Page title */}
          <h1 style={{ fontSize: 16, fontWeight: 600, color: "var(--fg)", margin: 0, flex: 1 }}>
            {pageTitle}
          </h1>

          {/* Refresh — reloads the whole admin panel with fresh data */}
          <button onClick={() => window.location.reload()} title="Refresh" style={{
            background: "transparent", border: "1px solid var(--border)",
            color: "var(--muted)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            width: 32, height: 32, borderRadius: 0, flexShrink: 0,
          }}>
            <RefreshIcon />
          </button>

          {/* Push notifications — alerts the moment a Finance client goes overdue */}
          <PushNotificationToggle />

          {/* Notification bell */}
          <Link href="/notifications" title="Notifications" style={{
            position: "relative",
            background: "transparent", border: "1px solid var(--border)",
            color: "var(--muted)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            width: 32, height: 32, borderRadius: 0, textDecoration: "none",
            flexShrink: 0,
          }}>
            <BellIcon />
            {unreadCount > 0 && (
              <span style={{
                position: "absolute", top: -6, right: -6,
                minWidth: 17, height: 17, padding: "0 4px",
                backgroundImage: "linear-gradient(135deg,#ff6a00,#ee0979)",
                color: "#fff", fontSize: 10, fontWeight: 700,
                borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                lineHeight: 1,
              }}>
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>

          {/* Theme toggle (topbar) */}
          <button onClick={toggleTheme} title={isDark ? "Light mode" : "Dark mode"} style={{
            background: "transparent", border: "1px solid var(--border)",
            color: "var(--muted)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            width: 32, height: 32, borderRadius: 0,
          }}>
            {isDark ? <SunIcon /> : <MoonIcon />}
          </button>
        </header>

        {/* Page content */}
        <div style={{ flex: 1 }}>{children}</div>
      </div>
    </>
  );
}
