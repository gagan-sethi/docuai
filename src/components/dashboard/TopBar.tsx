"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { apiFetch, apiUrl, clearAuthToken, fetchCurrentUser } from "@/lib/api";
import { toggleSidebar } from "@/lib/sidebarBus";
import {
  Bell,
  Search,
  Upload,
  ChevronDown,
  FileText,
  CheckCircle2,
  AlertCircle,
  Clock,
  X,
  User,
  Settings,
  CreditCard,
  HelpCircle,
  LogOut,
  Shield,
  Building2,
  Plus,
  Menu,
} from "lucide-react";

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: string;
}

interface CompanyOption {
  _id: string;
  name: string;
  legalName?: string;
}

interface SearchResult {
  id: string;
  type: "document" | "team" | string;
  title: string;
  subtitle?: string;
  documentId?: string;
}

interface CurrentUser {
  fullName: string;
  email?: string;
  role?: string;
  teamRole?: "owner" | "admin" | "member";
  isImpersonation?: boolean;
  impersonatedBy?: string;
  impersonatedByEmail?: string;
}

const typeConfig: Record<string, { icon: typeof CheckCircle2; color: string; bg: string }> = {
  doc_processed: { icon: CheckCircle2, color: "text-success", bg: "bg-success/10" },
  doc_approved: { icon: CheckCircle2, color: "text-success", bg: "bg-success/10" },
  doc_rejected: { icon: AlertCircle, color: "text-red-500", bg: "bg-red-50" },
  doc_error: { icon: AlertCircle, color: "text-red-500", bg: "bg-red-50" },
  doc_review: { icon: Clock, color: "text-amber-500", bg: "bg-amber-50" },
  whatsapp_received: { icon: FileText, color: "text-green-500", bg: "bg-green-50" },
  welcome: { icon: CheckCircle2, color: "text-primary", bg: "bg-primary/10" },
  system: { icon: FileText, color: "text-primary", bg: "bg-primary/10" },
  batch_complete: { icon: CheckCircle2, color: "text-success", bg: "bg-success/10" },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}



async function setCookie(companyId: string) {
  await apiFetch(apiUrl("/api/company/switch/select"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      companyId: companyId,
    }),
  });

  window.location.reload();
}

async function deleteCookie() {
  await apiFetch(apiUrl("/api/company/switch/clear"), {
    method: "POST",
    credentials: "include",
  });
}

export default function TopBar({ title }: { title: string }) {
  const router = useRouter();
  const [showNotif, setShowNotif] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [user, setUser] = useState<CurrentUser | null>(null);

  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<CompanyOption | null>(null);
  const [showCompanyMenu, setShowCompanyMenu] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);


  const fetchNotifications = useCallback(async () => {
    try {
      const res = await apiFetch(apiUrl("/api/notifications?limit=10"), { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch { }
  }, []);
  const loadCompanies = useCallback(() => {
  apiFetch(apiUrl("/api/company/switch"), {
    credentials: "include",
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data?.companies) return;

      setCompanies(data.companies);

      if (data.selectedCompanyId) {
        const exists = data.companies.find(
          (c: CompanyOption) => c._id === data.selectedCompanyId
        );

        if (exists) {
          setSelectedCompany(exists);
        }
      }
    })
    .catch(() => { });
}, []);

  useEffect(() => {
    if (!searchText.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearchLoading(true);

        const res = await fetch(
          apiUrl(`/api/search?q=${encodeURIComponent(searchText)}`),
          { credentials: "include" }
        );

        if (!res.ok) return;

        const data = await res.json();
        setSearchResults(data.data || []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchText, showSearch]);

  const handleSearchSelect = (item: SearchResult) => {
    setShowSearch(false);
    setSearchText("");
    setSearchResults([]);

    if (item.type === "document") {
      router.push(`/dashboard/documents?doc=${item.documentId}`);
      return;
    }

    if (item.type === "team") {
      router.push("/dashboard/team");
      return;
    }
  };

  useEffect(() => {
    loadCompanies();

    fetchNotifications();
    // Fetch user
    fetchCurrentUser()
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) setUser(data.user);
      })
      .catch(() => { });

    // Refresh notifications every 30s
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications, loadCompanies]);

  useEffect(() => {                                
    window.addEventListener("companies:changed", loadCompanies);
    return () => window.removeEventListener("companies:changed", loadCompanies);
  }, [loadCompanies]);

  const handleMarkAllRead = async () => {
    await apiFetch(apiUrl("/api/notifications"), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({}),
    });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleLogout = async () => {
    await deleteCookie();

    clearAuthToken();
    await apiFetch(apiUrl("/api/auth/logout"), { method: "POST", credentials: "include" });
    router.push("/login");
  };

  const handleExitImpersonation = async () => {
    try {
      await apiFetch(apiUrl("/api/admin/user/impersonate/exit"), {
        method: "POST",
        credentials: "include",
      });
    } catch (e) {
      console.error("Failed to exit impersonation session via API", e);
    }
    clearAuthToken();
    const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:3001";
    window.location.href = `${adminUrl}/dashboard/users`;
  };

  const initials = user?.fullName
    ? user.fullName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
    : "U";
  const canCreateCompanies = user?.teamRole === "owner";

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-slate-100">
      {/* ⚠️ Admin Impersonation Persistent Warning Banner */}
      {user?.isImpersonation && (
        <div className="flex flex-col gap-2 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-500 px-4 py-2.5 text-xs font-medium text-white shadow-md sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-sm">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-100 shrink-0 animate-pulse" />
            <span>
              <strong>Admin Impersonation Mode:</strong> Viewing account as{" "}
              <span className="underline font-semibold">{user.fullName}</span>{" "}
              ({user.email}). Any modifications affect this customer.
            </span>
          </div>
          <button
            onClick={handleExitImpersonation}
            className="flex shrink-0 items-center gap-1.5 self-start rounded-lg bg-white px-3 py-1 text-xs font-bold text-amber-900 shadow-sm transition-colors hover:bg-amber-50 sm:ml-4 sm:self-auto"
          >
            <LogOut className="w-3.5 h-3.5 text-amber-700" />
            Exit Impersonation
          </button>
        </div>
      )}

      <div className="flex h-16 items-center justify-between gap-2 px-4 sm:px-6">
        {/* Drawer trigger (below 1024px) + page title */}
        <div className="flex min-w-0 items-center gap-2">
          <button
            onClick={toggleSidebar}
            aria-label="Open navigation menu"
            className="-ml-1 flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-primary lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
            {title}
          </h1>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="relative">
            <AnimatePresence>
              {showSearch && (
                <motion.div
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 280, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  className="absolute right-12 top-1/2 z-50 max-w-[calc(100vw-5rem)] -translate-y-1/2 overflow-visible"
                >
                  <div className="relative w-[280px] max-w-full">
                    <input
                      autoFocus
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      type="text"
                      placeholder="Search documents, team..."
                      className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />

                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />

                    {searchText && (
                      <div className="absolute top-full mt-2 left-0 w-full bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
                        {searchLoading ? (
                          <div className="px-4 py-3 text-sm text-slate-500">
                            Searching...
                          </div>
                        ) : searchResults.length === 0 ? (
                          <div className="px-4 py-3 text-sm text-slate-500">
                            No results
                          </div>
                        ) : (
                          <div className="max-h-80 overflow-y-auto">
                            {searchResults.map((item) => (
                              <button
                                key={`${item.type}-${item.id}`}
                                onClick={() => handleSearchSelect(item)}
                                className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 border-b last:border-b-0 transition"
                              >
                                <div className="mt-0.5">
                                  {item.type === "document" ? (
                                    <FileText className="w-4 h-4 text-primary" />
                                  ) : (
                                    <User className="w-4 h-4 text-primary" />
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium text-slate-900 truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-xs text-slate-500 truncate">
                                    {item.subtitle}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              onClick={() => setShowSearch(!showSearch)}
              aria-label={showSearch ? "Close search" : "Search"}
              className="p-2.5 rounded-xl text-slate-500 hover:text-primary hover:bg-primary/5 transition-colors"
            >
              {showSearch ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>
          </div>

          {/* Upload button */}
          <Link href="/dashboard/upload" className="hidden sm:flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-primary to-primary-dark rounded-xl shadow-md shadow-primary/20 hover:shadow-primary/40 hover:scale-105 transition-all">
            <Upload className="w-4 h-4" />
            Upload
          </Link>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotif(!showNotif)}
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
              className="relative p-2.5 rounded-xl text-slate-500 hover:text-primary hover:bg-primary/5 transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
              )}
            </button>

            <AnimatePresence>
              {showNotif && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowNotif(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 top-full z-50 mt-2 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl shadow-black/10 sm:w-96"
                  >
                    <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                      <h3 className="text-sm font-bold text-slate-900">
                        Notifications
                      </h3>
                      <button onClick={handleMarkAllRead} className="text-xs font-medium text-primary hover:underline">
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-50">
                      {notifications.length === 0 && (
                        <div className="px-5 py-8 text-center text-sm text-muted">
                          No notifications yet
                        </div>
                      )}
                      {notifications.map((n) => {
                        const cfg = typeConfig[n.type] || typeConfig.system;
                        const Icon = cfg.icon;
                        return (
                          <div
                            key={n._id}
                            onClick={async () => {
                              setShowNotif(false);
                              if (!n.isRead) {
                                try {
                                  await apiFetch(apiUrl("/api/notifications"), {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    credentials: "include",
                                    body: JSON.stringify({ ids: [n._id] }),
                                  });
                                  setNotifications((prev) =>
                                    prev.map((item) => (item._id === n._id ? { ...item, isRead: true } : item))
                                  );
                                } catch (e) {
                                  // ignore
                                }
                              }
                              const docId = (n.data as any)?.documentId;
                              if (n.type === "doc_error") {
                                router.push(docId ? `/dashboard/review?filter=errors&id=${docId}` : "/dashboard/review?filter=errors");
                              } else if (docId) {
                                router.push(`/dashboard/review?id=${docId}`);
                              } else {
                                router.push("/dashboard/notifications");
                              }
                            }}
                            className={`flex items-start gap-3 px-5 py-3.5 hover:bg-slate-50 cursor-pointer transition-colors ${!n.isRead ? "bg-primary/[0.02]" : ""
                              }`}
                          >
                            <div
                              className={`p-2 rounded-lg ${cfg.bg} flex-shrink-0 mt-0.5`}
                            >
                              <Icon className={`w-4 h-4 ${cfg.color}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium ${!n.isRead ? "text-slate-900" : "text-slate-600"}`}>
                                {n.title}
                              </p>
                              <p className="text-xs text-muted mt-0.5 truncate">
                                {n.message}
                              </p>
                            </div>
                            <span className="text-[10px] text-slate-400 whitespace-nowrap mt-1">
                              {timeAgo(n.createdAt)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div onClick={() => {
                      setShowNotif(false);
                      router.push("/dashboard/notifications");
                    }} className="px-5 py-3 bg-slate-50 border-t border-slate-100">
                      <button className="w-full text-center text-xs font-medium text-primary hover:underline">
                        View all notifications
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            <button
              onClick={() => {
                setShowCompanyMenu(!showCompanyMenu);
                setShowProfile(false);
                setShowNotif(false);
              }}
              aria-label={`Company: ${selectedCompany?.name || "All companies"}`}
              className="flex items-center gap-2 p-2 md:px-3 md:py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition"
            >
              {/* The selector was hidden below 768 px, so phone users could not change company. */}
              <Building2 className="w-4 h-4 text-slate-500 md:hidden" aria-hidden />
              <span className="hidden md:block text-sm font-medium text-slate-700 max-w-[140px] truncate">
                {selectedCompany?.name || "Select Company"}
              </span>
              <ChevronDown className="hidden md:block w-4 h-4 text-slate-400" />
            </button>

            <AnimatePresence>
              {showCompanyMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowCompanyMenu(false)}
                  />

                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 top-full z-50 mt-2 w-[calc(100vw-2rem)] max-w-xs overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl sm:w-72"
                  >
                    <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Company</p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-800">
                        {selectedCompany?.name || "All documents"}
                      </p>
                    </div>

                    {companies.length === 0 ? (
                      <div className="px-5 py-6 text-center">
                        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <Building2 className="h-5 w-5" />
                        </div>
                        <p className="text-sm font-bold text-slate-900">No companies yet</p>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          Add a company to keep uploads, documents, and reports organized by business entity.
                        </p>
                        {canCreateCompanies ? (
                          <Link
                            href="/dashboard/company?new=1"
                            onClick={() => setShowCompanyMenu(false)}
                            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary/20 transition hover:bg-primary-dark"
                          >
                            <Plus className="h-4 w-4" />
                            Add Company
                          </Link>
                        ) : (
                          <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
                            Ask your workspace owner to add a company.
                          </p>
                        )}
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={async () => {
                            await deleteCookie();
                            setSelectedCompany(null);
                            setShowCompanyMenu(false);
                            window.location.reload();
                          }}
                          className={`w-full text-left px-4 py-3 text-sm hover:bg-slate-50 ${
                            selectedCompany ? "text-slate-700" : "bg-primary/5 font-semibold text-primary"
                          }`}
                        >
                          All companies
                        </button>

                        <div className="max-h-72 overflow-y-auto border-t border-slate-100">
                          {companies.map((company) => (
                            <button
                              key={company._id}
                              onClick={() => {
                                setCookie(company._id);
                                setSelectedCompany(company);
                                setShowCompanyMenu(false);
                              }}
                              className={`w-full text-left px-4 py-3 text-sm hover:bg-slate-50 ${selectedCompany?._id === company._id
                                ? "bg-primary/5 text-primary font-semibold"
                                : "text-slate-700"
                                }`}
                            >
                              <span className="block truncate">{company.name}</span>
                              {company.legalName && company.legalName !== company.name && (
                                <span className="mt-0.5 block truncate text-xs font-normal text-slate-400">
                                  {company.legalName}
                                </span>
                              )}
                            </button>
                          ))}
                        </div>

                        {/* R4-12: company records are owner-only, so Members get no link to them. */}
                        {canCreateCompanies && (
                        <div className="border-t border-slate-100 p-2">
                          <Link
                            href={canCreateCompanies ? "/dashboard/company?new=1" : "/dashboard/company"}
                            onClick={() => setShowCompanyMenu(false)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/5"
                          >
                            {canCreateCompanies && <Plus className="h-4 w-4" />}
                            {canCreateCompanies ? "Add Company" : "View Companies"}
                          </Link>
                        </div>
                        )}
                      </>
                    )}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* User avatar + dropdown */}
          <div className="relative">
            <button
              onClick={() => { setShowProfile(!showProfile); setShowNotif(false); }}
              className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-xs font-bold">
                {initials}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-slate-800 leading-tight max-w-[100px] truncate">
                  {user?.fullName || "User"}
                </p>
                {user?.role && (
                  <p className="text-[10px] text-slate-400 capitalize leading-tight">{user.role}</p>
                )}
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            </button>

            <AnimatePresence>
              {showProfile && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowProfile(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 top-full z-50 mt-2 w-[calc(100vw-2rem)] max-w-xs overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl shadow-black/10 sm:w-64"
                  >
                    {/* User info header */}
                    <div className="px-4 py-4 bg-gradient-to-br from-primary/5 to-accent/5 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {user?.fullName || "User"}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{user?.email || ""}</p>
                          {user?.role && (
                            <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold text-primary bg-primary/10 rounded-full px-2 py-0.5 capitalize">
                              <Shield className="w-2.5 h-2.5" />
                              {user.role}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Menu items */}
                    <div className="py-1.5">
                      <ProfileMenuItem
                        icon={<User className="w-4 h-4" />}
                        label="My Profile"
                        href="/dashboard/settings"
                        onClick={() => setShowProfile(false)}
                      />
                      <ProfileMenuItem
                        icon={<Settings className="w-4 h-4" />}
                        label="Settings"
                        href="/dashboard/settings"
                        onClick={() => setShowProfile(false)}
                      />
                      <ProfileMenuItem
                        icon={<CreditCard className="w-4 h-4" />}
                        label="Billing & Plan"
                        href="/dashboard/billing"
                        onClick={() => setShowProfile(false)}
                      />
                      <ProfileMenuItem
                        icon={<HelpCircle className="w-4 h-4" />}
                        label="Help & Support"
                        href="/dashboard/support"
                        onClick={() => setShowProfile(false)}
                      />
                    </div>

                    <div className="border-t border-slate-100 py-1.5">
                      <button
                        onClick={() => { setShowProfile(false); handleLogout(); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign out
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}

function ProfileMenuItem({
  icon, label, href, onClick,
}: {
  icon: React.ReactNode;
  label: string;
  href: string;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-primary transition-colors"
    >
      <span className="text-slate-400">{icon}</span>
      {label}
    </Link>
  );
}
