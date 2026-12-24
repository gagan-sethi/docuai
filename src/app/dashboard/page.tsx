"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  Download,
  MessageSquare,
  Zap,
  RefreshCcw,
  ChevronRight,
  Sparkles,
  Hand,
  FileSpreadsheet,
  Send,
  MessageCircle,
  Smartphone,
  ExternalLink,
  Building2,
  Edit3,
  X,
} from "lucide-react";
import Link from "next/link";
import Sidebar from "@/components/dashboard/Sidebar";
import {
  WHATSAPP_LIVE,
  whatsAppDisplayNumber,
  whatsAppLink,
} from "@/lib/siteConfig";
import TopBar from "@/components/dashboard/TopBar";
import { AiProcessingIndicators, DocTypeBadge } from "@/components/dashboard/DocTypeBadge";
import AiInsightsWidget from "@/components/dashboard/AiInsightsWidget";
import { apiFetch, apiUrl, downloadApiFile } from "@/lib/api";
import { counted } from "@/lib/text";
import type { ProcessedDocument } from "@/lib/types";
import type { FinancialInsight } from "@/lib/financialIntelligence";
import { getCategoryMeta, getClassificationConfidence, resolveDocTypeCode } from "@/lib/finance";
import { useRouter } from "next/navigation";
import ManagePlanModal from "@/components/dashboard/ManagePlanModal";

// ─── Animated Counter ───────────────────────────────────────────
function AnimatedNumber({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const duration = 1200;
    const steps = 40;
    const increment = target / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [target]);
  return (
    <span>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

// ─── Stats Data ─────────────────────────────────────────────────
type StatCardItem = {
  label: string;
  value: number;
  change: string;
  trend: "up" | "down";
  icon: typeof FileText;
  color: string;
  bgLight: string;
  suffix?: string;
  subtext?: string;
  href?: string;
};

const stats: StatCardItem[] = [
  {
    label: "Documents Processed",
    value: 0,
    change: "",
    trend: "up",
    icon: FileText,
    color: "from-primary to-primary-dark",
    bgLight: "bg-primary/5",
  },
  {
    label: "Pending Review",
    value: 0,
    change: "",
    trend: "down",
    icon: Clock,
    color: "from-amber-500 to-orange-500",
    bgLight: "bg-amber-50",
  },
  {
    // F-03: this is the mean of the per-document confidence scores, which is
    // not the same thing as measured accuracy. Label it for what it is.
    label: "Avg. AI Confidence",
    value: 0,
    suffix: "%",
    change: "",
    trend: "up",
    icon: CheckCircle2,
    color: "from-success to-emerald-600",
    bgLight: "bg-success/5",
  },
  {
    // Only rendered when WHATSAPP_LIVE — see the Stats Grid below.
    label: "WhatsApp Received",
    value: 0,
    change: "",
    trend: "up",
    icon: MessageSquare,
    color: "from-secondary to-cyan-600",
    bgLight: "bg-secondary/5",
  },
];

// ─── Status Config ──────────────────────────────────────────────
const statusConfig: Record<string, { label: string; color: string; bg: string; icon: typeof CheckCircle2 }> = {
  completed: { label: "Completed", color: "text-success", bg: "bg-success/10", icon: CheckCircle2 },
  approved: { label: "Approved", color: "text-success", bg: "bg-success/10", icon: CheckCircle2 },
  review: { label: "Needs Review", color: "text-amber-600", bg: "bg-amber-50", icon: Eye },
  processing: { label: "Processing", color: "text-primary", bg: "bg-primary/10", icon: RefreshCcw },
  structuring: { label: "Structuring", color: "text-secondary", bg: "bg-secondary/10", icon: RefreshCcw },
  uploaded: { label: "Uploaded", color: "text-slate-500", bg: "bg-slate-100", icon: Upload },
  rejected: { label: "Rejected", color: "text-red-500", bg: "bg-red-50", icon: AlertTriangle },
  failed: { label: "Failed", color: "text-red-500", bg: "bg-red-50", icon: AlertTriangle },
  error: { label: "Failed", color: "text-red-500", bg: "bg-red-50", icon: AlertTriangle },
};

// Activity action config map
const activityActionConfig: Record<string, { label: string; color: string; Icon: typeof CheckCircle2 }> = {
  user_signup: { label: "Signed up", color: "text-success", Icon: CheckCircle2 },
  user_login: { label: "Logged in", color: "text-primary", Icon: Zap },
  user_email_verified: { label: "Email verified", color: "text-success", Icon: CheckCircle2 },
  doc_uploaded: { label: "Uploaded", color: "text-primary", Icon: Upload },
  doc_processing: { label: "Processing", color: "text-secondary", Icon: RefreshCcw },
  doc_processed: { label: "Processed", color: "text-success", Icon: Sparkles },
  doc_approved: { label: "Approved", color: "text-success", Icon: CheckCircle2 },
  doc_rejected: { label: "Rejected", color: "text-red-500", Icon: AlertTriangle },
  doc_exported: { label: "Exported", color: "text-primary", Icon: Download },
  doc_deleted: { label: "Deleted", color: "text-red-500", Icon: AlertTriangle },
  doc_reviewed: { label: "Reviewed", color: "text-amber-500", Icon: Eye },
  doc_edited: { label: "Edited", color: "text-amber-500", Icon: Edit3 },
  doc_failed: { label: "Failed", color: "text-red-500", Icon: AlertTriangle },
  company_created: { label: "Company created", color: "text-emerald-500", Icon: Building2 },
  company_updated: { label: "Company updated", color: "text-blue-500", Icon: Building2 },
  company_deleted: { label: "Company deleted", color: "text-red-500", Icon: Building2 },
  plan_changed: { label: "Plan upgraded", color: "text-primary", Icon: Zap },
  whatsapp_received: { label: "WhatsApp received", color: "text-green-600", Icon: MessageSquare },
};

type DashboardNotificationData = {
  blocked?: boolean;
  source?: string;
  reason?: string;
  count?: number;
  fileNames?: unknown;
  [key: string]: unknown;
};

type DashboardNotification = {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  data?: DashboardNotificationData;
};

type DashboardActivity = {
  action: string;
  description: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
};

function hasWorkspaceLimitText(value: string): boolean {
  const normalized = value.toLowerCase();
  return (
    normalized.includes("workspace limit") ||
    normalized.includes("workspace upload allowance") ||
    normalized.includes("upload allowance") ||
    normalized.includes("plan limit") ||
    normalized.includes("document limit") ||
    normalized.includes("page limit") ||
    normalized.includes("storage limit") ||
    normalized.includes("quota")
  );
}

function isBlockedDocumentNotification(notification: DashboardNotification): boolean {
  const text = `${notification.title} ${notification.message}`.toLowerCase();
  const data = notification.data;

  return (
    data?.blocked === true ||
    (text.includes("blocked") && hasWorkspaceLimitText(text)) ||
    (text.includes("could not be processed") && hasWorkspaceLimitText(text)) ||
    (notification.type === "whatsapp_received" && hasWorkspaceLimitText(text))
  );
}

function isBlockedWorkspaceActivity(activity: DashboardActivity): boolean {
  const text = activity.description.toLowerCase();
  return (
    activity.action === "whatsapp_received" &&
    (activity.metadata?.blocked === true ||
      (text.includes("blocked") && hasWorkspaceLimitText(text)) ||
      hasWorkspaceLimitText(text))
  );
}

// ─── Processing Pipeline (static defaults, overridden with real data) ──
const pipelineDefaults = [
  { stage: "Uploaded", count: 0, color: "bg-slate-400" },
  { stage: "OCR Running", count: 0, color: "bg-primary" },
  { stage: "AI Extraction", count: 0, color: "bg-secondary" },
  { stage: "Pending Review", count: 0, color: "bg-amber-500", href: "/dashboard/review?filter=review" },
  { stage: "Approved", count: 0, color: "bg-success", href: "/dashboard/review?filter=approved" },
  { stage: "Failed", count: 0, color: "bg-red-500", href: "/dashboard/review?filter=errors" },
];

// ─── Relative Time Helper ──────────────────────────────────────
function getRelativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr${diffHr > 1 ? "s" : ""} ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
}

// ─── Quick Actions ──────────────────────────────────────────────
const quickActions = [
  {
    name: "Upload Documents",
    desc: "PDF, JPG, PNG, scans",
    icon: Upload,
    href: "/dashboard/upload",
    color: "from-primary to-primary-dark",
  },
  {
    name: "Review Queue",
    desc: "0 documents pending",
    icon: Eye,
    href: "/dashboard/review",
    color: "from-amber-500 to-orange-500",
  },
  {
    name: "Download Excel",
    desc: "Export extracted data",
    icon: FileSpreadsheet,
    // HB-04: this used to open /dashboard/review, which is not an export.
    href: "/dashboard/documents?export=excel",
    color: "from-success to-emerald-600",
  },
  ...(WHATSAPP_LIVE
    ? [
        {
          name: "WhatsApp Inbox",
          desc: "Documents sent on WhatsApp",
          icon: MessageSquare,
          href: "/dashboard/whatsapp",
          color: "from-secondary to-cyan-600",
        },
      ]
    : []),
];

// const usdFormatter = new Intl.NumberFormat("en-US", {
//   style: "currency",
//   currency: "USD",
// });

// type PlanOption = {
//   _id?: string;
//   id?: string;
//   name?: string;
//   label?: string;
//   price?: number;

//   discountedPrice?:number;
//   discountApplied?: boolean;
//   appliedDiscountPercent?: number;
//   discountPercent?: number;

//   interval?: string;
//   documentsPerMonth?: number | string;
//   features?: string[];
// };

// ─── Main Dashboard ─────────────────────────────────────────────
export default function DashboardPage() {
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [userName, setUserName] = useState("");
  const [apiStats, setApiStats] = useState<{
    total: number;
    review: number;
    approved: number;
    errors: number;
    avgConfidence: number;
    processing: number;
  } | null>(null);
  const [apiDocs, setApiDocs] = useState<ProcessedDocument[]>([]);
  const [aiInsights, setAiInsights] = useState<FinancialInsight[]>([]);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [insightsError, setInsightsError] = useState<string | null>(null);
  const [apiActivities, setApiActivities] = useState<DashboardActivity[]>([]);
  const [limitAlertNotification, setLimitAlertNotification] = useState<DashboardNotification | null>(null);
  const [dismissingLimitAlert, setDismissingLimitAlert] = useState(false);
  const dismissedLimitAlertIds = useRef<Set<string>>(new Set());
  const [planData, setPlanData] = useState<{
    plan: string;
    label: string;
    documentsPerMonth: number | string;
    documentsUsed: number;
    documentsRemaining: number | string;
    usagePercent: number;

    pagesPerMonth: number | string;
    pagesUsed: number;
    pagesRemaining: number | string;
    pagesUsagePercent: number;

    storageUsed: string;
    storageLimit: string;
    storageRemaining: string;
    storageUsagePercent: number
    companyLimit?: number | "Unlimited";
    companiesUsed?: number;
    companiesRemaining?: number | "Unlimited";
    companiesUsagePercent?: number;
    resetsAt: string;
    viewerIsOwner: boolean;
    isManagedByTeam: boolean;
    ownerName: string;
  } | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  // const [plans, setPlans] = useState<PlanOption[]>([]);
  // const [loadingPlans, setLoadingPlans] = useState(true);
  // const [navigatingPlanId, setNavigatingPlanId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    // Listen for sidebar collapse
    const observer = new MutationObserver(() => {
      const sidebar = document.querySelector("aside");
      if (sidebar) {
        setSidebarWidth(sidebar.getBoundingClientRect().width);
      }
    });
    const sidebar = document.querySelector("aside");
    if (sidebar) {
      observer.observe(sidebar, { attributes: true, attributeFilter: ["style"] });
      setSidebarWidth(sidebar.getBoundingClientRect().width);
    }
    return () => observer.disconnect();
  }, []);

  // Fetch user
  useEffect(() => {
    apiFetch(apiUrl("/api/auth/me"), { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user?.fullName) {
          setUserName(data.user.fullName.split(" ")[0]);
        }
      })
      .catch(() => { });
  }, []);

  // Fetch real data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [docRes, actRes, planRes, insightsRes, notifRes] = await Promise.all([
          apiFetch(apiUrl("/api/documents?limit=6"), { credentials: "include" }),
          apiFetch(apiUrl("/api/activities?limit=5"), { credentials: "include" }),
          apiFetch(apiUrl("/api/plan"), { credentials: "include" }),
          apiFetch(apiUrl("/api/finance/insights?limit=1000"), { credentials: "include" }),
          apiFetch(apiUrl("/api/notifications?limit=20&unread=true"), { credentials: "include" }),
        ]);

        if (
          docRes.status === 401 ||
          actRes.status === 401 ||
          planRes.status === 401 ||
          insightsRes.status === 401 ||
          notifRes.status === 401
        ) {
          router.replace("/login");
          return;
        }

        if (docRes.ok) {
          const data = await docRes.json();
          if (data.stats) setApiStats(data.stats);
          setApiDocs(Array.isArray(data.documents) ? data.documents : []);
        }
        if (actRes.ok) {
          const data = await actRes.json();
          if (data.activities) setApiActivities(data.activities);
        }
        if (planRes.ok) {
          const data = await planRes.json();
          setPlanData(data);
        }
        if (insightsRes.ok) {
          const data = await insightsRes.json();
          setAiInsights(Array.isArray(data.insights) ? data.insights : []);
          setInsightsError(null);
        } else {
          setAiInsights([]);
          setInsightsError("Unable to load AI insights right now.");
        }
        if (notifRes.ok) {
          const data = await notifRes.json();
          const nextAlert = Array.isArray(data.notifications)
            ? (data.notifications as DashboardNotification[]).find(
              (notification) =>
                !dismissedLimitAlertIds.current.has(notification._id) &&
                isBlockedDocumentNotification(notification)
            ) || null
            : null;
          setLimitAlertNotification(nextAlert);
        }
      } catch {
        setInsightsError("Unable to refresh AI insights right now.");
      } finally {
        setInsightsLoading(false);
      }
    };
    fetchData();
    // Poll every 10s for updates
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [router]);

  const dismissLimitAlert = async () => {
    if (!limitAlertNotification) return;

    const notification = limitAlertNotification;
    dismissedLimitAlertIds.current.add(notification._id);
    setLimitAlertNotification(null);
    setDismissingLimitAlert(true);

    try {
      const res = await apiFetch(apiUrl("/api/notifications"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ids: [notification._id] }),
      });

      if (!res.ok) {
        throw new Error("Failed to dismiss notification");
      }
    } catch {
      dismissedLimitAlertIds.current.delete(notification._id);
      setLimitAlertNotification(notification);
    } finally {
      setDismissingLimitAlert(false);
    }
  };

  // useEffect(() => {
  //   const fetchPlans = async () => {
  //     try {
  //       const res = await apiFetch(apiUrl("/api/plan/list"), {
  //         credentials: "include",
  //       });
  //       const json = await res.json();

  //       if (json.success) {
  //         setPlans(json.data);
  //       }
  //     } catch (err) {
  //       console.error("Failed to fetch plans", err);
  //     } finally {
  //       setLoadingPlans(false);
  //     }
  //   };

  //   fetchPlans();
  // }, []);

  // const handleSubscribe = (plan: PlanOption) => {
  //   const planId = plan._id || plan.id;

  //   if (!planId) {
  //     alert("Invalid plan");
  //     return;
  //   }

  //   const encodedPlanId = encodeURIComponent(String(planId));

  //   setNavigatingPlanId(String(planId));
  //   setShowUpgradeModal(false);
  //   router.push(`/checkout?planId=${encodedPlanId}`);
  // };

  // const handlePlanSelect = async (plan: PlanOption) => {
  //   const planId = plan._id || plan.id;

  //   if (!planId) {
  //     alert("Invalid plan");
  //     return;
  //   }

  //   const price = plan.price ?? 0;

  //   try {
  //     setNavigatingPlanId(String(planId));

  //     // ✅ FREE PLAN FLOW
  //     if (price === 0) {
  //       const res = await apiFetch(apiUrl("/api/plan/free"), {
  //         method: "POST",
  //         credentials: "include",
  //         headers: {
  //           "Content-Type": "application/json",
  //         },
  //         body: JSON.stringify({ planId }),
  //       });

  //       const data = await res.json();

  //       if (!res.ok) {
  //         throw new Error(data.error || "Failed to activate free plan");
  //       }

  //       // ✅ refresh UI
  //       window.location.reload(); // or refetch plan API

  //       return;
  //     }

  //     // ✅ PAID PLAN FLOW → REDIRECT
  //     router.push(`/checkout?planId=${encodeURIComponent(String(planId))}`);
  //   } catch (err: any) {
  //     alert(err.message);
  //   } finally {
  //     setNavigatingPlanId(null);
  //   }
  // };

  // Compute dynamic pipeline from real data (R3-13: Includes dedicated Failed stage)
  const pipeline = apiStats
    ? [
      { stage: "Uploaded", count: apiStats.total - apiStats.processing - apiStats.review - apiStats.approved - apiStats.errors, color: "bg-slate-400" },
      { stage: "OCR Running", count: apiStats.processing, color: "bg-primary" },
      { stage: "AI Extraction", count: 0, color: "bg-secondary" },
      { stage: "Pending Review", count: apiStats.review, color: "bg-amber-500", href: "/dashboard/review?filter=review" },
      // HB-02: apiStats.approved is the lifetime total, not today's, so the
      // stage is labelled for what the number actually is.
      { stage: "Approved", count: apiStats.approved, color: "bg-success", href: "/dashboard/review?filter=approved" },
      { stage: "Failed", count: apiStats.errors, color: "bg-red-500", href: "/dashboard/review?filter=errors" },
    ].map(p => ({ ...p, count: Math.max(0, p.count) }))
    : pipelineDefaults;

  // Compute dynamic quick actions descriptions
  const dynamicQuickActions = quickActions.map(a => {
    if (a.name === "Review Queue" && apiStats) {
      return { ...a, desc: `${counted(apiStats.review, "document")} pending` };
    }
    return a;
  });

  // R3-13: Documents Processed reflects documents successfully extracted and ready or approved
  const processedDocsCount = apiStats ? (apiStats.approved + apiStats.review) : stats[0].value;
  const failedDocsCount = apiStats ? apiStats.errors : 0;

  const statCards = [
    {
      ...stats[0],
      value: processedDocsCount,
      subtext: failedDocsCount > 0 ? `${failedDocsCount} failed` : undefined,
      href: failedDocsCount > 0 ? "/dashboard/review?filter=errors" : undefined,
    },
    { ...stats[1], value: apiStats ? apiStats.review : stats[1].value },
    // Show the real average confidence. This used to fall back to a
    // hard-coded 94% whenever the API returned 0, which displayed a
    // number the platform had not measured.
    { ...stats[2], value: apiStats ? apiStats.avgConfidence : stats[2].value },
    ...(WHATSAPP_LIVE ? [{ ...stats[3], value: stats[3].value }] : []),
  ];

  // Merge API docs into recent docs for display
  const displayDocs = apiDocs.slice(0, 6).map(d => ({
    doc: d,
    id: d.id,
    displayId: d.id.slice(0, 8).toUpperCase(),
    name: d.fileName,
    status: String(d.status),
    confidence: getClassificationConfidence(d) ?? Math.round(d.overallConfidence),
    date: getRelativeTime(d.createdAt),
    source: d.source || "upload",
  }));

  const limitAlertFiles = Array.isArray(limitAlertNotification?.data?.fileNames)
    ? limitAlertNotification.data.fileNames
      .filter((fileName): fileName is string => typeof fileName === "string" && fileName.trim().length > 0)
      .slice(0, 3)
    : [];
  const limitAlertReason =
    typeof limitAlertNotification?.data?.reason === "string"
      ? limitAlertNotification.data.reason
      : "";

  return (
    <div className="min-h-screen bg-surface">
      <Sidebar />
      <motion.div
        animate={{ marginLeft: sidebarWidth }}
        transition={{ duration: 0.2 }}
        className="min-h-screen"
      >
        <TopBar title="Dashboard" />

        <main className="mx-auto min-w-0 max-w-[1600px] space-y-6 p-4 sm:p-6">
          {/* Welcome Banner */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-primary/90 to-slate-900 p-6 sm:p-8"
          >
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-0 right-0 w-64 h-64 bg-secondary rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-1/3 w-48 h-48 bg-accent rounded-full blur-3xl" />
            </div>
            <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                  Welcome back{userName ? `, ${userName}` : ""}
                  <Hand className="w-6 h-6 text-amber-300" />
                </h2>
                <p className="text-sm text-slate-300 mt-1">
                  You have <span className="text-amber-400 font-semibold">{counted(apiStats ? apiStats.review : 0, "document")}</span> pending review and{" "}
                  <span className="text-success font-semibold">{apiStats ? apiStats.approved : 0} approved</span>
                  {apiStats && apiStats.errors > 0 ? (
                    <>
                      {" "}·{" "}
                      <Link
                        href="/dashboard/review?filter=errors"
                        className="text-red-300 hover:text-red-200 underline font-semibold"
                      >
                        {apiStats.errors} failed
                      </Link>
                    </>
                  ) : null}
                  {" "}in total.
                </p>
              </div>
              <Link
                href="/dashboard/review"
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-900 bg-white rounded-xl hover:scale-105 transition-transform shadow-lg"
              >
                Review Now
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>

          <AnimatePresence>
            {limitAlertNotification && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="relative overflow-hidden rounded-2xl border border-red-200 bg-gradient-to-r from-red-50 via-white to-amber-50 p-5 shadow-sm shadow-red-100/70"
              >
                <div className="absolute left-0 top-0 h-full w-1.5 bg-red-500" />
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-red-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-red-700">
                          Action needed
                        </span>
                        <span className="text-xs font-semibold text-red-600">
                          Workspace limit reached
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-bold text-slate-950">
                        {limitAlertNotification.title || "Document could not be processed"}
                      </h3>
                      <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-700">
                        {limitAlertNotification.message}
                      </p>
                      {(limitAlertFiles.length > 0 || limitAlertReason) && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {limitAlertFiles.map((fileName) => (
                            <span
                              key={fileName}
                              className="max-w-full rounded-lg border border-red-100 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                            >
                              {fileName}
                            </span>
                          ))}
                          {limitAlertReason && (
                            <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                              {limitAlertReason}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row lg:flex-shrink-0">
                    <button
                      onClick={() => setShowUpgradeModal(true)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-red-200 transition-colors hover:bg-red-700"
                    >
                      <Zap className="h-4 w-4" />
                      Upgrade Plan
                    </button>
                    <button
                      onClick={dismissLimitAlert}
                      disabled={dismissingLimitAlert}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <X className="h-4 w-4" />
                      Dismiss
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Stats Grid */}
          {/*
            Column count follows the number of cards. The WhatsApp card is
            hidden until a number is configured, and a fixed 4-column grid
            left an empty column gaping on the right.
          */}
          <div
            className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
              statCards.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
            }`}
          >
            {statCards.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-lg hover:shadow-slate-100 transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-2.5 rounded-xl ${stat.bgLight}`}>
                    <stat.icon className={`w-5 h-5 bg-gradient-to-br ${stat.color} bg-clip-text`} style={{ color: 'var(--primary)' }} />
                  </div>
                  {stat.change && (
                    <span
                      className={`flex items-center gap-0.5 text-xs font-semibold ${stat.trend === "up" ? "text-success" : "text-amber-500"
                        }`}
                    >
                      {stat.trend === "up" ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                      {stat.change}
                    </span>
                  )}
                </div>
                <p className="text-3xl font-extrabold text-slate-900">
                  <AnimatedNumber target={stat.value} suffix={stat.suffix} />
                </p>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-muted">{stat.label}</p>
                  {stat.subtext && (
                    <Link
                      href={stat.href || "/dashboard/review?filter=errors"}
                      className="text-[11px] font-semibold text-red-500 hover:text-red-600 hover:underline flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3 h-3 text-red-500" />
                      {stat.subtext}
                    </Link>
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          {/* Quick Actions */}
          <div
            className={`grid grid-cols-2 gap-4 ${
              dynamicQuickActions.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
            }`}
          >
            {dynamicQuickActions.map((action, i) => (
              <motion.div
                key={action.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.1 }}
              >
                <Link
                  href={action.href}
                  className="group block p-4 bg-white rounded-2xl border border-slate-100 hover:shadow-lg hover:shadow-slate-100 hover:border-primary/10 transition-all"
                >
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}
                  >
                    <action.icon className="w-5 h-5 text-white" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800">
                    {action.name}
                  </p>
                  <p className="text-xs text-muted mt-0.5">{action.desc}</p>
                </Link>
              </motion.div>
            ))}
          </div>

          {/* WhatsApp Automation CTA — hidden until a verified WhatsApp
              Business number is configured. Advertising "+1 (555) 071-0321"
              beside a "Coming soon" inbox was a launch blocker (CB-09). */}
          {WHATSAPP_LIVE && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-green-600 via-emerald-600 to-green-700 p-6 sm:p-7"
          >
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-0 right-0 w-64 h-64 bg-green-300 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-1/4 w-48 h-48 bg-emerald-200 rounded-full blur-3xl" />
            </div>
            <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center flex-shrink-0">
                  <MessageCircle className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    Automate via WhatsApp
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-white/20 text-green-100 rounded-full">NEW</span>
                  </h3>
                  <p className="text-sm text-green-100 mt-1 max-w-md">
                    Skip the upload — send your invoices, receipts or POs to our WhatsApp number and get structured data back in the portal.
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-white/10 rounded-lg">
                      <Smartphone className="w-4 h-4 text-green-200" />
                      <span className="text-sm font-bold text-white tracking-wide">{whatsAppDisplayNumber()}</span>
                    </div>
                    <div className="hidden sm:flex items-center gap-1.5 text-xs text-green-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Auto-processed by AI
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <a
                  href={whatsAppLink("Hi, I want to process a document")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-green-700 bg-white rounded-xl hover:bg-green-50 hover:scale-105 transition-all shadow-lg"
                >
                  <Send className="w-4 h-4" />
                  Send on WhatsApp
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                </a>
                <Link
                  href="/dashboard/whatsapp"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white border border-white/25 rounded-xl hover:bg-white/10 transition-all"
                >
                  View Inbox
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </motion.div>
          )}

          {/* Processing Pipeline */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-2xl border border-slate-100 p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                Processing Pipeline
              </h3>
              <Link
                href="/dashboard/analytics"
                className="text-xs text-primary font-medium hover:underline"
              >
                View details
              </Link>
            </div>
            <div className="grid grid-cols-2 items-start gap-3 sm:flex sm:items-start sm:gap-2">
              {pipeline.map((stage, i) => {
                const isFailedStage = stage.stage === "Failed";
                const isClickable = Boolean(stage.href);

                const stageCard = (
                  <div
                    className={`relative h-10 rounded-xl flex items-center justify-center transition-all ${
                      isFailedStage && stage.count > 0
                        ? "bg-red-50 border border-red-200 text-red-600 group-hover:bg-red-100 group-hover:border-red-300"
                        : isClickable
                        ? "bg-slate-50 group-hover:bg-slate-100 group-hover:shadow-sm"
                        : "bg-slate-50"
                    }`}
                  >
                    <span
                      className={`text-lg font-bold ${
                        isFailedStage && stage.count > 0 ? "text-red-600" : "text-slate-700"
                      }`}
                    >
                      {stage.count}
                    </span>
                  </div>
                );

                return (
                  <div key={stage.stage} className="min-w-0 sm:flex-1">
                    {stage.href ? (
                      <Link href={stage.href} className="block group">
                        <div className="mb-2 flex min-w-0 items-center gap-2">
                          <div className={`h-2.5 w-2.5 shrink-0 rounded-full ${stage.color}`} />
                          <span className="min-w-0 truncate text-xs text-muted group-hover:text-slate-900 group-hover:underline">
                            {stage.stage}
                          </span>
                        </div>
                        {stageCard}
                      </Link>
                    ) : (
                      <>
                        <div className="mb-2 flex min-w-0 items-center gap-2">
                          <div className={`h-2.5 w-2.5 shrink-0 rounded-full ${stage.color}`} />
                          <span className="min-w-0 truncate text-xs text-muted">
                            {stage.stage}
                          </span>
                        </div>
                        {stageCard}
                      </>
                    )}
                    {i < pipeline.length - 1 && (
                      <div className="hidden sm:flex items-center justify-end -mr-3 mt-2">
                        <ChevronRight className="w-4 h-4 text-slate-300" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* AI Insights */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
          >
            <AiInsightsWidget
              insights={aiInsights}
              docsCount={apiStats?.total ?? apiDocs.length}
              loading={insightsLoading}
              error={insightsError}
            />
          </motion.div>

          {/* Main Content Grid */}
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Recent Documents — takes 2 cols */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
                <h3 className="text-sm font-bold text-slate-900">
                  Recent Documents
                </h3>
                <div className="flex items-center gap-2">
                  {/* <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                    <Filter className="w-3.5 h-3.5" />
                    Filter
                  </button> */}
                  <Link
                    href="/dashboard/documents"
                    className="text-xs text-primary font-medium hover:underline"
                  >
                    View all
                  </Link>
                </div>
              </div>

              <div className="divide-y divide-slate-50">
                {displayDocs.length > 0 ? displayDocs.map((doc) => {
                  const cfg = statusConfig[doc.status] || statusConfig.processing;
                  const StatusIcon = cfg.icon;
                  return (
                    <div
                      key={doc.id}
                      className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/50 transition-colors group"
                    >
                      {/* Icon */}
                      <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-5 h-5 text-primary" />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-slate-800 truncate">
                            {doc.name}
                          </p>
                          {doc.source === "whatsapp" && (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold bg-green-50 text-green-600 rounded">
                              WA
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted mt-0.5">
                          {doc.date}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <DocTypeBadge code={resolveDocTypeCode(doc.doc)} />
                          {doc.doc.expenseCategory && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${getCategoryMeta(doc.doc.expenseCategory).tone}`}
                              title={`${getCategoryMeta(doc.doc.expenseCategory).groupLabel}: ${getCategoryMeta(doc.doc.expenseCategory).label}`}
                            >
                              {getCategoryMeta(doc.doc.expenseCategory).label}
                              <span className="font-medium opacity-70">
                                {doc.doc.expenseCategoryManual ? "Manual" : "AI"}
                              </span>
                            </span>
                          )}
                          <AiProcessingIndicators doc={doc.doc} />
                        </div>
                      </div>

                      {/* Confidence */}
                      {doc.confidence > 0 && (
                        <div className="hidden sm:flex flex-col items-end">
                          <div className="flex items-center gap-1.5">
                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${doc.confidence >= 90
                                  ? "bg-success"
                                  : doc.confidence >= 80
                                    ? "bg-amber-400"
                                    : "bg-red-400"
                                  }`}
                                style={{ width: `${doc.confidence}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium text-slate-600">
                              {doc.confidence}%
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Status */}
                      <span
                        className={`flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-full ${cfg.bg} ${cfg.color}`}
                      >
                        <StatusIcon className="w-3 h-3" />
                        {cfg.label}
                      </span>

                      {/* Actions */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {(doc.status === "review" || doc.status === "approved" || doc.status === "completed") && (
                          <Link
                            href={`/dashboard/review?id=${doc.id}`}
                            className="p-1.5 rounded-lg text-primary hover:bg-primary/10 transition-colors"
                            title="Review document"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                        )}
                        {(doc.status === "approved" || doc.status === "completed") && (
                          <Link
                            href={apiUrl(`/api/documents/${doc.id}/excel`)} onClick={(e) => { e.preventDefault(); void downloadApiFile(apiUrl(`/api/documents/${doc.id}/excel`)); }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/10 transition-colors"
                            title="Download Excel"
                          >
                            <Download className="w-4 h-4" />
                          </Link>
                        )}
                        {/* <button className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                          <MoreHorizontal className="w-4 h-4" />
                        </button> */}
                      </div>
                    </div>
                  );
                }) : (
                  <div className="flex flex-col items-center justify-center py-14 px-5">
                    <div className="w-14 h-14 rounded-2xl bg-primary/5 flex items-center justify-center mb-4">
                      <FileText className="w-7 h-7 text-primary/40" />
                    </div>
                    <p className="text-sm font-semibold text-slate-600">No documents yet</p>
                    <p className="text-xs text-muted mt-1 text-center max-w-[220px]">
                      Upload your first document to get started with AI extraction.
                    </p>
                    <Link
                      href="/dashboard/upload"
                      className="mt-4 flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-primary to-primary-dark rounded-xl hover:scale-105 transition-transform shadow-md"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload Document
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Activity Feed */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="bg-white rounded-2xl border border-slate-100 overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
                <h3 className="text-sm font-bold text-slate-900">
                  Activity Feed
                </h3>
                <button className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                  <RefreshCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-slate-50">
                {apiActivities.length > 0
                  ? apiActivities.map((a, i) => {
                    const blockedActivity = isBlockedWorkspaceActivity(a);
                    const cfg = blockedActivity
                      ? { label: "Document blocked", color: "text-red-500", Icon: AlertTriangle }
                      : activityActionConfig[a.action] || { label: a.action, color: "text-slate-500", Icon: FileText };
                    const ActivityIcon = cfg.Icon;
                    return (
                      <div
                        key={`${a.action}-${a.createdAt}-${i}`}
                        className={`flex items-start gap-3 px-5 py-3.5 transition-colors ${
                          blockedActivity ? "bg-red-50/70 hover:bg-red-50" : "hover:bg-slate-50/50"
                        }`}
                      >
                        <div className={`p-1.5 rounded-lg flex-shrink-0 mt-0.5 ${blockedActivity ? "bg-red-100" : "bg-slate-50"}`}>
                          <ActivityIcon className={`w-3.5 h-3.5 ${cfg.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs ${blockedActivity ? "text-red-700" : "text-slate-800"}`}>
                            <span className="font-semibold">{cfg.label}</span>{" "}
                            <span className={blockedActivity ? "text-red-600/80" : "text-muted"}>{a.description}</span>
                          </p>
                        </div>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap mt-0.5">
                          {getRelativeTime(a.createdAt)}
                        </span>
                      </div>
                    );
                  })
                  : (
                    <div className="flex flex-col items-center justify-center py-10 px-5">
                      <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center mb-3">
                        <Clock className="w-5 h-5 text-slate-300" />
                      </div>
                      <p className="text-xs font-medium text-slate-500">No activity yet</p>
                      <p className="text-[10px] text-muted mt-0.5">Your actions will appear here</p>
                    </div>
                  )
                }
              </div>

              <div className="px-5 py-3 bg-slate-50 border-t border-slate-100">
                <button onClick={() => {
                  router.push("/dashboard/activities")
                }} className="w-full text-center text-xs font-medium text-primary hover:underline">
                  View full history
                </button>
              </div>
            </motion.div>
          </div>

          {/* Usage & Plan Banner */}
          {/* Usage & Plan Banner */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="bg-white rounded-2xl border border-slate-100 p-5"
          >
            {(() => {
              const plan = planData?.plan || "free";
              const label = planData?.label || "Free";
              const docsUsed = planData?.documentsUsed || 0;

              const pagesUsed = planData?.pagesUsed || 0;
              const pagesLimit =
                typeof planData?.pagesPerMonth === "number"
                  ? planData.pagesPerMonth
                  : 5;

              const isUnlimited = planData?.pagesPerMonth === "Unlimited";

              const usagePct = planData?.pagesUsagePercent || 0;

              const isNearLimit = !isUnlimited && usagePct >= 80;
              const isAtLimit = !isUnlimited && pagesUsed >= pagesLimit;

              const remaining = isUnlimited
                ? "∞"
                : Math.max(0, pagesLimit - pagesUsed);
              const resetsAt = planData?.resetsAt ? new Date(planData.resetsAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";

              // Storage data
              const storageUsed = planData?.storageUsed || "0 B";
              const storageLimit = planData?.storageLimit || "Unlimited";
              const storageUsagePercent = planData?.storageUsagePercent || 0;
              const storageRemaining = planData?.storageRemaining || "Unlimited";
              const isStorageUnlimited = storageLimit === "Unlimited";
              const isStorageNearLimit = !isStorageUnlimited && storageUsagePercent >= 80;
              const isStorageAtLimit = !isStorageUnlimited && storageUsagePercent >= 100;

              const companyLimit = planData?.companyLimit ?? 0;
              const companiesUsed = planData?.companiesUsed ?? 0;
              const isCompanyUnlimited = companyLimit === "Unlimited";
              const companiesRemaining =
                planData?.companiesRemaining ??
                (isCompanyUnlimited ? "Unlimited" : Math.max(0, Number(companyLimit) - companiesUsed));
              const companiesUsagePercent =
                planData?.companiesUsagePercent ??
                (isCompanyUnlimited || Number(companyLimit) <= 0
                  ? 0
                  : Math.min((companiesUsed / Number(companyLimit)) * 100, 100));
              const isCompanyAtLimit =
                Boolean(planData) && !isCompanyUnlimited && Number(companyLimit) >= 0 && Number(companiesRemaining) <= 0;
              const companyRemainingLabel = isCompanyUnlimited
                ? "Unlimited company slots"
                : `${companiesRemaining} ${Number(companiesRemaining) === 1 ? "company slot" : "company slots"} left`;

              return (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${plan === "free" ? "bg-slate-100" : "bg-primary/5"}`}>
                        <Zap className={`w-6 h-6 ${plan === "free" ? "text-slate-500" : "text-primary"}`} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">
                            {label}
                          </h3>
                          {plan === "free" && (
                            <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-600 rounded-full border border-amber-200">
                              FREE
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted mt-0.5">
                          {isUnlimited
                            ? `${pagesUsed.toLocaleString()} pages used · ${counted(docsUsed, "document")}`
                            : `${pagesUsed} of ${pagesLimit} pages used · ${counted(docsUsed, "document")}`}
                          {resetsAt && <span className="text-slate-400"> · Resets {resetsAt}</span>}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                      <div className="flex-1 sm:w-48">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-muted">{isUnlimited ? "Unlimited" : `${remaining} remaining`}</span>
                          {!isUnlimited && (
                            <span className={`font-semibold ${isAtLimit ? "text-red-500" : isNearLimit ? "text-amber-500" : "text-slate-700"}`}>
                              {usagePct.toFixed(0)}%
                            </span>
                          )}
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${isAtLimit
                              ? "bg-gradient-to-r from-red-400 to-red-500"
                              : isNearLimit
                                ? "bg-gradient-to-r from-amber-400 to-amber-500"
                                : "bg-gradient-to-r from-primary to-secondary"
                              }`}
                            style={{ width: `${isUnlimited ? 0 : usagePct}%` }}
                          />
                        </div>
                      </div>
                      {planData?.viewerIsOwner &&(
                      <button
                        onClick={() => setShowUpgradeModal(true)}
                        className={`px-4 py-2 text-xs font-semibold rounded-xl hover:scale-105 transition-transform shadow-md ${plan === "free"
                          ? "text-white bg-gradient-to-r from-primary to-primary-dark"
                          : "text-primary border border-primary/20 hover:bg-primary/5 shadow-none"
                          }`}
                      >
                         Manage Plan
                      </button>
                      )}
                    </div>
                  </div>

                  {/* Storage Usage Section */}
                  <div className="pt-4 border-t border-slate-100">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <div className="p-1.5 rounded-lg bg-slate-50">
                          <FileText className="w-4 h-4 text-slate-500" />
                        </div>
                        <div className="flex-1 sm:flex-none">
                          <p className="text-xs font-medium text-slate-700">
                            Storage Usage
                          </p>
                          <p className="text-[10px] text-muted">
                            {storageUsed} used{!isStorageUnlimited && ` · ${storageRemaining} remaining`}
                          </p>
                        </div>
                      </div>
                      <div className="flex-1 sm:w-48 w-full">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-muted">
                            {isStorageUnlimited ? "Unlimited" : `${storageRemaining} left`}
                          </span>
                          {!isStorageUnlimited && (
                            <span className={`font-semibold ${isStorageAtLimit ? "text-red-500" : isStorageNearLimit ? "text-amber-500" : "text-slate-700"}`}>
                              {storageUsagePercent.toFixed(0)}%
                            </span>
                          )}
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${isStorageAtLimit
                              ? "bg-gradient-to-r from-red-400 to-red-500"
                              : isStorageNearLimit
                                ? "bg-gradient-to-r from-amber-400 to-amber-500"
                                : "bg-gradient-to-r from-slate-400 to-slate-500"
                              }`}
                            style={{ width: `${isStorageUnlimited ? 0 : storageUsagePercent}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <div className="p-1.5 rounded-lg bg-primary/5">
                          <Building2 className="w-4 h-4 text-primary" />
                        </div>
                        <div className="flex-1 sm:flex-none">
                          <p className="text-xs font-medium text-slate-700">
                            Company Slots
                          </p>
                          <p className="text-[10px] text-muted">
                            {isCompanyUnlimited
                              ? `${companiesUsed} companies added`
                              : `${companiesUsed} of ${companyLimit} companies added`}
                          </p>
                        </div>
                      </div>
                      <div className="flex-1 sm:w-48 w-full">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-muted">
                            {companyRemainingLabel}
                          </span>
                          {!isCompanyUnlimited && Number(companyLimit) > 0 && (
                            <span className={`font-semibold ${isCompanyAtLimit ? "text-red-500" : companiesUsagePercent >= 80 ? "text-amber-500" : "text-slate-700"}`}>
                              {companiesUsagePercent.toFixed(0)}%
                            </span>
                          )}
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${isCompanyAtLimit
                              ? "bg-gradient-to-r from-red-400 to-red-500"
                              : companiesUsagePercent >= 80
                                ? "bg-gradient-to-r from-amber-400 to-amber-500"
                                : "bg-gradient-to-r from-primary to-secondary"
                              }`}
                            style={{ width: `${isCompanyUnlimited ? 0 : companiesUsagePercent}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Storage warning when near/at limit */}
                    {isStorageAtLimit && (
                      <div className="flex items-center gap-3 px-4 py-2.5 mt-3 bg-red-50 border border-red-100 rounded-xl">
                        <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                        <p className="text-xs text-red-600 font-medium flex-1">
                          Storage limit reached. Please upgrade your plan or free up space.
                        </p>
                        <button
                          onClick={() => setShowUpgradeModal(true)}
                          className="px-3 py-1.5 text-[10px] font-bold text-white bg-red-500 rounded-lg hover:bg-red-600 transition-colors whitespace-nowrap"
                        >
                          Upgrade
                        </button>
                      </div>
                    )}
                    {isStorageNearLimit && !isStorageAtLimit && (
                      <div className="flex items-center gap-3 px-4 py-2.5 mt-3 bg-amber-50 border border-amber-100 rounded-xl">
                        <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                        <p className="text-xs text-amber-600 font-medium flex-1">
                          Storage is running low — {storageRemaining} remaining.
                        </p>
                        <button
                          onClick={() => setShowUpgradeModal(true)}
                          className="px-3 py-1.5 text-[10px] font-bold text-amber-700 bg-amber-100 rounded-lg hover:bg-amber-200 transition-colors whitespace-nowrap"
                        >
                          View Plans
                        </button>
                      </div>
                    )}
                    {isCompanyAtLimit && (
                      <div className="flex items-center gap-3 px-4 py-2.5 mt-3 bg-red-50 border border-red-100 rounded-xl">
                        <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                        <p className="text-xs text-red-600 font-medium flex-1">
                          No company slots left on this plan. Upgrade to add more companies.
                        </p>
                        <button
                          onClick={() => setShowUpgradeModal(true)}
                          className="px-3 py-1.5 text-[10px] font-bold text-white bg-red-500 rounded-lg hover:bg-red-600 transition-colors whitespace-nowrap"
                        >
                          View Plans
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Warning when near/at document limit */}
                  {isAtLimit && (
                    <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-100 rounded-xl">
                      <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                      <p className="text-xs text-red-600 font-medium flex-1">
                        You&apos;ve reached your monthly document limit. Paid plans coming soon — your limit resets {resetsAt || "next month"}.
                      </p>
                      <button
                        onClick={() => setShowUpgradeModal(true)}
                        className="px-3 py-1.5 text-[10px] font-bold text-white bg-red-500 rounded-lg hover:bg-red-600 transition-colors whitespace-nowrap"
                      >
                        View Plans
                      </button>
                    </div>
                  )}
                  {isNearLimit && !isAtLimit && (
                    <div className="flex items-center gap-3 px-4 py-3 bg-amber-50 border border-amber-100 rounded-xl">
                      <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                      <p className="text-xs text-amber-600 font-medium flex-1">
                        You&apos;re running low — only {remaining} document{remaining === 1 ? "" : "s"} remaining this month.
                      </p>
                      <button
                        onClick={() => setShowUpgradeModal(true)}
                        className="px-3 py-1.5 text-[10px] font-bold text-amber-700 bg-amber-100 rounded-lg hover:bg-amber-200 transition-colors whitespace-nowrap"
                      >
                        View Plans
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </motion.div>
        </main>
      </motion.div>

      {/* Plan Management Modal */}
      <AnimatePresence>
        {planData?.viewerIsOwner && (
        <ManagePlanModal
          open={showUpgradeModal}
          onClose={() => setShowUpgradeModal(false)}
          planData={planData}
        />)}
      </AnimatePresence>
    </div>
  );
}
