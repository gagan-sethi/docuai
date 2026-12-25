"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Check,
  Database,
  FileText,
  Layers,
  Loader2,
  Users,
} from "lucide-react";
import Link from "next/link";
import SectionHeading from "@/components/SectionHeading";
import { useEffect, useState } from "react";
import {
  loadPublicPlans,
  planSignupHref,
  type DisplayPlan,
} from "@/lib/plans";
import { TRIAL_ENABLED, TRIAL_DAYS } from "@/lib/siteConfig";
import { apiFetch, apiUrl, isSignedIn } from "@/lib/api";
import { toast } from "react-toastify";

function PricingHeader({ loading }: { loading?: boolean }) {
  return (
    <SectionHeading
      split
      label={
        <span className="inline-flex items-center gap-2">
          Pricing
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        </span>
      }
      title={
        <>
          Plans for every <span className="gradient-text">finance automation stage</span>
        </>
      }
    >
      <p>
        Start with document automation, then add VAT reporting, multi-company and team controls as your finance
        operations grow.
      </p>
      <p className="mt-3 text-base font-medium text-slate-900">
        {TRIAL_ENABLED
          ? `All paid plans include a ${TRIAL_DAYS}-day free trial. No credit card required to start.`
          : "Start on the free plan — no credit card required. Upgrade when your volume grows."}
      </p>
    </SectionHeading>
  );
}

/**
 * Column layout for a given number of plans. The plan list is managed in the
 * admin panel, so every count has to fill its rows without leaving a plan
 * stranded on its own.
 */
function gridClass(planCount: number): string {
  if (planCount <= 1) return "max-w-md";
  if (planCount === 2) return "max-w-4xl md:grid-cols-2";
  if (planCount === 4) return "md:grid-cols-2 xl:grid-cols-4";
  if (planCount === 5) {
    return "md:grid-cols-6 md:[&>*]:col-span-2 md:[&>*:nth-child(n+4)]:col-span-3 xl:grid-cols-5 xl:[&>*:nth-child(n)]:col-span-1";
  }
  return "md:grid-cols-2 lg:grid-cols-3";
}

function PricingSkeleton() {
  return (
    <section id="pricing" className="scroll-mt-16 bg-slate-50 py-16 lg:scroll-mt-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <PricingHeader loading />
        <div className={`mt-10 grid gap-3 lg:mt-14 max-md:[&>*:nth-child(n+2)]:hidden ${gridClass(5)}`} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((item) => (
            <div key={item} className="min-h-[640px] rounded-lg border border-slate-200 bg-white p-6">
              <div className="h-5 w-28 rounded bg-slate-100" />
              <div className="mt-6 h-24 rounded bg-slate-100" />
              <div className="mt-6 h-10 w-24 rounded bg-slate-100" />
              <div className="mt-6 h-12 rounded bg-slate-100" />
              <div className="mt-8 space-y-4">
                {[0, 1, 2, 3, 4, 5].map((line) => (
                  <div key={line} className="h-4 rounded bg-slate-100" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PlanMeta({ icon: Icon, text }: { icon: typeof FileText; text?: string }) {
  if (!text) return null;

  return (
    <li className="flex min-w-0 items-center gap-2.5 font-semibold">
      <Icon
        strokeWidth={1.8}
        className="h-4 w-4 shrink-0 text-primary transition-colors duration-300 group-data-[lit=true]:text-sky-300"
      />
      <span className="truncate">{text}</span>
    </li>
  );
}

function PricingCard({
  plan,
  index,
  lit,
  onPoint,
  isLoggedIn,
  isTeamMember,
  ownerName,
}: {
  plan: DisplayPlan;
  index: number;
  /** Shown as the highlighted plan. Exactly one card is lit at a time. */
  lit: boolean;
  onPoint: () => void;
  isLoggedIn?: boolean;
  isTeamMember?: boolean;
  ownerName?: string | null;
}) {
  return (
    // Each card spans six shared rows, so prices, buttons and lists line up
    // across plans however long their descriptions are.
    <motion.article
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.07, ease: "easeOut" }}
      className="row-span-6 mb-3 grid snap-start grid-rows-subgrid"
    >
      <div
        data-lit={lit}
        onPointerEnter={onPoint}
        onFocus={onPoint}
        className="group row-span-6 grid grid-rows-subgrid rounded-lg border border-slate-200 bg-white p-6 text-[15px] text-slate-700 transition-[background-color,border-color,color,box-shadow,translate] duration-300 data-[lit=true]:-translate-y-2 data-[lit=true]:border-primary-dark data-[lit=true]:bg-primary-dark data-[lit=true]:text-slate-200 data-[lit=true]:shadow-2xl data-[lit=true]:shadow-primary-dark/30 xl:p-5"
      >
        <div>
          <p className="text-sm font-semibold text-primary transition-colors duration-300 group-data-[lit=true]:text-sky-300">
            {plan.positioning}
          </p>
          <h3 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] text-slate-900 transition-colors duration-300 group-data-[lit=true]:text-white">
            {plan.displayName}
          </h3>
          {plan.badge && (
            <p className="mt-2 inline-block rounded bg-emerald-100 px-2 py-0.5 text-sm font-semibold text-emerald-900">
              {plan.badge}
            </p>
          )}
        </div>

        <p className="mt-3 leading-relaxed">{plan.description}</p>

        <div className="mt-6">
          {plan.originalPrice && <p className="font-semibold line-through opacity-70">{plan.originalPrice}</p>}
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="highlight-sweep text-[2.75rem] font-extrabold leading-tight tracking-[-0.04em] text-slate-900 group-data-[lit=true]:[background-size:100%_100%]">
              {plan.displayPrice}
            </span>
            {plan.period && <span className="font-semibold">{plan.period}</span>}
          </p>
          <p className="mt-1 text-sm">{plan.billingNote}</p>
        </div>

        <Link
          href={isTeamMember ? `/dashboard/billing?teamNotice=1` : planSignupHref(plan, isLoggedIn)}
          onClick={() => {
            if (isTeamMember) {
              toast.error(`Only the workspace owner (${ownerName || "team owner"}) can change the plan.`, {
                toastId: "not-owner-pricing",
                autoClose: 5000,
              });
            }
          }}
          className="mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-md border border-primary font-semibold text-primary transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 group-data-[lit=true]:border-white group-data-[lit=true]:bg-white group-data-[lit=true]:text-primary-dark"
        >
          {plan.cta}
          <ArrowRight className="h-4 w-4" />
        </Link>

        <ul className="mt-6 space-y-2.5 border-t border-slate-200 pt-6 text-slate-900 transition-colors duration-300 group-data-[lit=true]:border-white/20 group-data-[lit=true]:text-white">
          <PlanMeta icon={FileText} text={plan.docsDisplay} />
          <PlanMeta icon={Layers} text={plan.pagesDisplay} />
          <PlanMeta icon={Users} text={plan.userDisplay} />
          <PlanMeta icon={Building2} text={plan.companyDisplay} />
          <PlanMeta icon={Database} text={plan.storageDisplay} />
        </ul>

        <ul className="mt-6 space-y-2.5 border-t border-slate-200 pt-6 transition-colors duration-300 group-data-[lit=true]:border-white/20">
          {plan.features.slice(0, 7).map((feature) => (
            <li key={feature} className="flex items-start gap-2.5">
              <Check
                strokeWidth={2.5}
                className="mt-1 h-4 w-4 shrink-0 text-emerald-600 transition-colors duration-300 group-data-[lit=true]:text-[#ffe14d]"
              />
              {feature}
            </li>
          ))}
        </ul>
      </div>
    </motion.article>
  );
}

export default function Pricing() {
  // The plan being pointed at. With none, the recommended plan stays lit.
  const [pointed, setPointed] = useState<string | null>(null);
  const [plans, setPlans] = useState<DisplayPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<"backend" | "fallback">("fallback");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isTeamMember, setIsTeamMember] = useState(false);
  const [ownerName, setOwnerName] = useState<string | null>(null);

  useEffect(() => {
    const signedIn = isSignedIn();
    setIsLoggedIn(signedIn);

    if (signedIn) {
      apiFetch(apiUrl("/api/plan"), { credentials: "include" })
        .then(async (res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && (data.viewerIsOwner === false || data.isManagedByTeam === true)) {
            setIsTeamMember(true);
            setOwnerName(data.ownerName || "the workspace owner");
          }
        })
        .catch(() => {});
    }

    let cancelled = false;

    loadPublicPlans().then((result) => {
      if (cancelled) return;
      setPlans(result.plans);
      setSource(result.source);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <PricingSkeleton />;
  }

  const recommended = plans.find((plan) => plan.popular) ?? plans[Math.min(1, plans.length - 1)];
  const litKey = pointed ?? recommended?.key;

  return (
    <section
      id="pricing"
      data-pricing-source={source}
      data-plan-count={plans.length}
      className="scroll-mt-16 bg-slate-50 py-16 lg:scroll-mt-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <PricingHeader />

        <div
          // Lifting a finger also fires this; keep the plan that was tapped.
          onPointerLeave={(event) => event.pointerType === "mouse" && setPointed(null)}
          onScroll={(event) => {
            // Phones swipe through the plans: light the one in the middle.
            const row = event.currentTarget;
            const middle = row.getBoundingClientRect().left + row.clientWidth / 2;
            const distances = Array.from(row.children, (card) => {
              const box = card.getBoundingClientRect();
              return Math.abs(box.left + box.width / 2 - middle);
            });
            setPointed(plans[distances.indexOf(Math.min(...distances))].key);
          }}
          className={`mt-8 grid gap-x-3 max-md:-mx-5 max-md:snap-x max-md:snap-mandatory max-md:auto-cols-[84%] max-md:grid-flow-col max-md:grid-rows-[repeat(6,auto)] max-md:overflow-x-auto max-md:scroll-px-5 max-md:px-5 max-md:pb-8 max-md:pt-3 lg:mt-14 ${gridClass(plans.length)}`}
        >
          {plans.map((plan, i) => (
            <PricingCard
              key={plan.key}
              plan={plan}
              index={i}
              lit={plan.key === litKey}
              onPoint={() => setPointed(plan.key)}
              isLoggedIn={isLoggedIn}
              isTeamMember={isTeamMember}
              ownerName={ownerName}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
