"use client";

/**
 * ManagePlanModal — shared "Manage Your Plan" dialog.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Zap, CheckCircle2, Gift, Tag } from "lucide-react";
import { API_BASE_URL, apiFetch, apiUrl } from "@/lib/api";

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export type CampaignDiscount = {
  type: "fixed" | "percentage";
  value: number;
  name: string;
  label: string;
  startDate: string;
  endDate: string;
};

export type PlanOption = {
  _id?: string;
  id?: string;
  name?: string;
  label?: string;
  price?: number;

  discountedPrice?: number;
  discountApplied?: boolean;
  appliedDiscountPercent?: number;
  discountPercent?: number;

  interval?: string;
  documentsPerMonth?: number | string;
  features?: string[];

  // New fields
  visibility?: "public" | "hidden";
  isTrial?: boolean;
  trialDays?: number;
  isTrialEligible?: boolean;
  hasUsedTrial?: boolean;

  // Campaign discount field
  campaignDiscount?: CampaignDiscount | null;
};

export interface ManagePlanModalPlanData {
  plan?: string;
  label?: string;
  documentsPerMonth?: number | string;
  documentsUsed?: number;
  viewerIsOwner?: boolean;
  isManagedByTeam?: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** Current plan info (for the header). Optional — falls back to "Free". */
  planData?: ManagePlanModalPlanData | null;
  /** Optional plan ID/name selected from /pricing to highlight. */
  targetPlanId?: string | null;
}

export default function ManagePlanModal({
  open,
  onClose,
  planData,
  targetPlanId,
}: Props) {
  // Only the workspace owner may open this. The check that hides the dialog
  // sits after the hooks: planData loads late, and returning before them
  // changes the hook count between renders, which crashes the page.
  const blocked = planData?.viewerIsOwner === false || planData?.isManagedByTeam === true;

  const router = useRouter();
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [navigatingPlanId, setNavigatingPlanId] = useState<string | null>(null);
  const [startingTrialId, setStartingTrialId] = useState<string | null>(null);
  const [trialError, setTrialError] = useState<string | null>(null);

  const currentPlanName = (planData?.plan || "free").toLowerCase();
  const isCurrentPaid = currentPlanName !== "free";
  const currentPlanObj = plans.find((pl) => {
    const pName = (pl.name || "").toLowerCase();
    const pLabel = (pl.label || "").toLowerCase();
    const cName = currentPlanName.toLowerCase();
    const cLabel = (planData?.label || "").toLowerCase();
    return (
      pName === cName ||
      pLabel === cLabel ||
      (cName && pName.includes(cName)) ||
      (cLabel && pLabel.includes(cLabel))
    );
  });
  const currentPrice = currentPlanObj?.price ?? 0;
  const currentIsYearly =
    currentPlanObj?.interval?.toLowerCase() === "year" ||
    (planData?.label || "").toLowerCase().includes("year");

  // Fetch plans only after the modal opens for the first time.
  useEffect(() => {
    if (blocked || !open || plans.length > 0) return;
    let cancelled = false;
    (async () => {
      try {
        setLoadingPlans(true);

        if (!API_BASE_URL) {
          if (!cancelled) setPlans([]);
          return;
        }

        const res = await apiFetch(apiUrl("/api/plan/list"), {
          credentials: "include",
        });
        const json = await res.json();
        if (!cancelled && json?.success) {
          setPlans(json.data);
        }
      } catch (err) {
        console.error("Failed to fetch plans", err);
      } finally {
        if (!cancelled) setLoadingPlans(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [blocked, open, plans.length]);

  const handleStartTrial = async (plan: PlanOption) => {
    const planId = plan._id || plan.id;
    if (!planId) {
      alert("Invalid plan");
      return;
    }

    try {
      setStartingTrialId(String(planId));
      setTrialError(null);

      console.log("Starting trial for plan:", planId);

      const res = await apiFetch(apiUrl("/api/plan/trial"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });

      const data = await res.json();
      console.log("Trial response:", data);

      if (!res.ok) {
        throw new Error(data.error || data.message || "Failed to start trial");
      }

      if (data.success) {
        // Success - show success message and reload
        alert(data.message || "Trial started successfully!");
        window.location.reload();
      } else {
        throw new Error(data.error || "Failed to start trial");
      }
    } catch (err) {
      console.error("Trial error:", err);
      setTrialError(err instanceof Error ? err.message : "Failed to start trial");
    } finally {
      setStartingTrialId(null);
    }
  };

  const handlePlanSelect = async (plan: PlanOption) => {
    const planId = plan._id || plan.id;
    if (!planId) {
      alert("Invalid plan");
      return;
    }
    const price = plan.price ?? 0;

    try {
      setNavigatingPlanId(String(planId));

      // Free plan: activate immediately and refresh.
      if (price === 0) {
        const res = await apiFetch(apiUrl("/api/plan/free"), {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ planId }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to activate free plan");
        }
        window.location.reload();
        return;
      }

      // Paid plan: jump into the checkout flow.
      console.log("Redirecting to checkout for plan:", planId);
      router.push(`/checkout?planId=${encodeURIComponent(String(planId))}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to switch plan");
    } finally {
      setNavigatingPlanId(null);
    }
  };

  if (blocked) return null;

  // Helper function to format campaign discount text
  const formatCampaignDiscount = (campaign: CampaignDiscount): string => {
    if (campaign.type === "percentage") {
      return `${campaign.value}% OFF`;
    } else {
      return `${usdFormatter.format(campaign.value)} OFF`;
    }
  };
  // B-01: a free trial is only meant for users who are still on the Free plan.
  const isOnFreePlan = (planData?.plan || "free") === "free";

  const trialAvailable = plans.some(
    (p) =>
      (p.price ?? 0) > 0 &&
      p.isTrial === true &&
      (p.trialDays ?? 0) > 0 &&
      p.isTrialEligible === true
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="manage-plan-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="relative bg-gradient-to-r from-primary via-primary-dark to-slate-900 px-6 py-5 text-white sticky top-0 z-50">
              <div className="absolute inset-0 opacity-10 pointer-events-none">
                <div className="absolute top-0 right-0 w-40 h-40 bg-secondary rounded-full blur-3xl" />
              </div>
              <div className="relative flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Sparkles className="w-5 h-5 text-amber-300" />
                    <h2 className="text-lg font-bold">Manage Your Plan</h2>
                  </div>
                  {(() => {
                    const label = (planData?.label || "Free").trim();
                    const hasPlanWord = label.toLowerCase().endsWith("plan");
                    return (
                      <p className="text-sm text-slate-300">
                        You&apos;re currently on the{" "}
                        <strong className="text-white">{label}</strong>
                        {!hasPlanWord && " plan"}.
                        {planData?.documentsUsed !== undefined && (
                          <>
                            {" "}You&apos;ve used{" "}
                            <strong className="text-amber-300">
                              {planData.documentsUsed}
                            </strong>{" "}
                            of{" "}
                            <strong className="text-white">
                              {typeof planData?.documentsPerMonth === "number"
                                ? planData.documentsPerMonth
                                : planData?.documentsPerMonth || 5}
                            </strong>{" "}
                            documents this month.
                          </>
                        )}
                      </p>
                    );
                  })()}
                </div>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-slate-300 hover:text-white"
                  aria-label="Close"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>

            {trialError && (
              <div role="alert" className="mx-6 mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {trialError}
              </div>
            )}

            {/* Plans Grid */}
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {loadingPlans ? (
                <div className="col-span-full text-center text-sm text-muted py-10">
                  Loading plans...
                </div>
              ) : plans.length === 0 ? (
                <div className="col-span-full text-center text-sm text-muted py-10">
                  No plans available
                </div>
              ) : (
                plans.map((p) => {
                  const isCurrent = (p.name || "").toLowerCase() === currentPlanName;
                  const price = p.price ?? 0;
                  const isPaid = price > 0;
                  const planKey = String(p._id || p.id);

                  // Check if campaign discount exists
                  const hasCampaignDiscount = p.campaignDiscount !== null && p.discountApplied === true;

                  // R3-22 / B-01: Paid users are never offered a free trial
                  const hasNotUsedTrial = !p.hasUsedTrial;
                  const planSupportsTrial = p.isTrial === true;
                  const hasTrialDays = (p.trialDays ?? 0) > 0;
                  const isNotCurrentPlan = !isCurrent;

                  // Only show trial if user is on Free tier and eligible
                  const showTrialButton = !isCurrentPaid &&
                    isOnFreePlan &&
                    isPaid &&
                    planSupportsTrial &&
                    hasTrialDays &&
                    hasNotUsedTrial &&
                    isNotCurrentPlan &&
                    p.isTrialEligible === true;

                  // Log for debugging
                  if (isPaid) {
                    console.log(`Plan ${p.label}:`, {
                      isPaid,
                      planSupportsTrial,
                      hasTrialDays: p.trialDays,
                      hasNotUsedTrial,
                      isNotCurrentPlan,
                      isTrialEligible: p.isTrialEligible,
                      showTrialButton,
                      hasCampaignDiscount,
                      campaignDiscount: p.campaignDiscount
                    });
                  }

                  const isTarget = Boolean(
                    targetPlanId &&
                      !isCurrent &&
                      (String(p._id) === targetPlanId ||
                        String(p.id) === targetPlanId ||
                        (p.name && p.name.toLowerCase() === targetPlanId.toLowerCase()) ||
                        (p.label && p.label.toLowerCase() === targetPlanId.toLowerCase()))
                  );

                  return (
                    <div
                      key={planKey}
                      className={`relative flex flex-col p-5 rounded-xl border-2 bg-gradient-to-b transition-all ${
                        isCurrent
                          ? "border-primary shadow-lg shadow-primary/10 ring-1 ring-primary/20"
                          : isTarget
                          ? "border-primary/80 ring-2 ring-primary/20 shadow-md bg-primary/[0.02]"
                          : "border-slate-200 hover:shadow-md"
                      }`}
                    >
                      {isCurrent && (
                        <span className="absolute -top-2.5 left-4 px-3 py-0.5 text-[10px] font-bold text-white bg-gradient-to-r from-primary to-secondary rounded-full shadow-sm">
                          CURRENT PLAN
                        </span>
                      )}

                      {isTarget && !isCurrent && (
                        <span className="absolute -top-2.5 right-4 px-2.5 py-0.5 text-[10px] font-bold bg-primary text-white rounded-full shadow-sm">
                          CHOSEN PLAN
                        </span>
                      )}

                      {/* Trial Badge */}
                      {/* {showTrialButton && (
                        <span className="absolute -top-2.5 right-4 px-2 py-0.5 text-[10px] font-bold bg-purple-100 text-purple-700 rounded-full shadow-sm flex items-center gap-1">
                          <Gift className="w-3 h-3" /> {p.trialDays} DAY TRIAL
                        </span>
                      )} */}

                      {/* Campaign Discount Badge - Top Center */}
                      {!isCurrent && hasCampaignDiscount && p.campaignDiscount && (
                        <span className="absolute -top-2.5 left-1/2 transform -translate-x-1/2 px-3 py-0.5 text-[10px] font-bold bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-full shadow-sm flex items-center gap-1 whitespace-nowrap">
                          <Tag className="w-3 h-3" />
                          {p.campaignDiscount.label || formatCampaignDiscount(p.campaignDiscount)}
                        </span>
                      )}

                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 rounded-lg bg-slate-100">
                          <Zap className="w-4 h-4 text-primary" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-sm font-bold text-slate-900">
                            {p.label}
                          </h3>
                          <div className="flex items-end gap-1.5 flex-wrap">
                            {price === 0 ? (
                              <span className="text-lg font-extrabold text-slate-900">
                                Free
                              </span>
                            ) : p.discountApplied &&
                              p.discountedPrice !== undefined &&
                              p.discountedPrice < price ? (
                              <>
                                {/* Original Price */}
                                <span className="text-sm font-semibold text-slate-400 line-through">
                                  {usdFormatter.format(price)}
                                </span>

                                {/* Discounted Price */}
                                <span className="text-lg font-extrabold text-slate-900">
                                  {usdFormatter.format(p.discountedPrice)}
                                </span>

                                {/* Discount Badge */}
                                {(p.appliedDiscountPercent ?? 0) > 0 && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-green-100 text-green-700 rounded-full">
                                    {p.appliedDiscountPercent}% OFF
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-lg font-extrabold text-slate-900">
                                {usdFormatter.format(price)}
                              </span>
                            )}

                            {p.interval && price > 0 && (
                              <span className="text-xs text-muted mb-0.5">
                                /{p.interval}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Campaign Info Section */}
                      {!isCurrent && hasCampaignDiscount && p.campaignDiscount && (
                        <div className="mb-3 p-2 bg-gradient-to-r from-orange-50 to-red-50 rounded-lg border border-orange-200">
                          <div className="flex items-start gap-2">
                            <Tag className="w-3.5 h-3.5 text-orange-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-orange-800">
                                {p.campaignDiscount.label}
                              </p>
                              <p className="text-[10px] text-orange-600 mt-0.5">
                                {formatCampaignDiscount(p.campaignDiscount)} • Limited time offer
                              </p>
                              {p.campaignDiscount.endDate && (
                                <p className="text-[9px] text-orange-500 mt-0.5">
                                  Valid until {new Date(p.campaignDiscount.endDate).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      <p className="text-xs font-medium text-slate-600 mb-3 pb-3 border-b border-slate-100">
                        {p.documentsPerMonth === "Unlimited"
                          ? "Unlimited documents"
                          : `${p.documentsPerMonth} documents/month`}
                      </p>

                      <ul className="space-y-1.5 flex-1">
                        {(p.features || ["AI processing", "Export to Excel"]).map(
                          (f: string, i: number) => (
                            <li
                              key={i}
                              className="flex items-center gap-2 text-xs text-slate-600"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-success flex-shrink-0" />
                              {f}
                            </li>
                          )
                        )}
                      </ul>

                      <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                        {isCurrent ? (
                          <div className="w-full py-2 text-center text-xs font-semibold text-primary bg-primary/5 rounded-lg">
                            ✓ Active Plan
                          </div>
                        ) : isPaid ? (
                          <>
                            {/* Trial Button - ONLY shown when eligible */}
                            {showTrialButton && (
                              <button
                                onClick={() => handleStartTrial(p)}
                                disabled={startingTrialId === planKey}
                                className="w-full py-2 text-xs font-semibold text-white bg-gradient-to-r from-purple-600 to-purple-700 rounded-lg hover:opacity-90 transition disabled:opacity-60 flex items-center justify-center gap-2"
                              >
                                {startingTrialId === planKey ? (
                                  "Starting Trial..."
                                ) : (
                                  <>
                                    <Gift className="w-3.5 h-3.5" />
                                    Start {p.trialDays}-Day Free Trial
                                  </>
                                )}
                              </button>
                            )}

                            {/* Upgrade / Switch Button */}
                            <button
                              onClick={() => handlePlanSelect(p)}
                              disabled={navigatingPlanId === planKey}
                              className="w-full py-2 text-xs font-semibold text-white bg-primary rounded-lg hover:opacity-90 transition disabled:opacity-60"
                            >
                              {navigatingPlanId === planKey
                                ? "Opening..."
                                : showTrialButton
                                  ? "Upgrade (Skip Trial)"
                                  : hasCampaignDiscount
                                    ? "Claim Campaign Offer"
                                    : "Upgrade Now"}
                            </button>

                            {/* Message for users who already used trial */}
                            {hasNotUsedTrial === false && (
                              <p className="text-[10px] text-center text-slate-400">
                                You&apos;ve already used your free trial
                              </p>
                            )}
                          </>
                        ) : (
                          <button
                            onClick={() => handlePlanSelect(p)}
                            disabled={navigatingPlanId === planKey}
                            className="w-full py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition disabled:opacity-60"
                          >
                            {navigatingPlanId === planKey
                              ? "Switching..."
                              : "Switch to Free"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-t border-slate-100 sticky bottom-0 z-50">
              {/* B-01: trial text only for Free plan users when a trial is really available.
                  The empty <span /> keeps "Close" on the right side of the footer. */}
              {isOnFreePlan && trialAvailable ? (
                <p className="text-[10px] text-muted">
                  Start a free trial to test premium features. No payment required until trial ends.
                </p>
              ) : (
                <span />
              )}
              <button
                onClick={onClose}
                className="text-xs font-medium text-slate-500 hover:text-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
