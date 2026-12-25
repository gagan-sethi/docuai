import { documentAllowance, formatPlanName, type DisplayPlan } from "./plans";

/**
 * What the customer is buying, as shown on the payment and success pages.
 *
 * Both pages used to be hard-coded to "Professional", with one feature list
 * for every plan. Everything here comes from the plan being paid for; when it
 * cannot be found, the pages leave these details out rather than guess.
 */
export type CheckoutSummary = {
  planName?: string;
  /** "month", "year" and so on, from the payment itself. */
  interval?: string;
  includes: string[];
};

const STORAGE_KEY = "checkoutSummary";

/** Matches the number of features listed on the pricing cards. */
const MAX_FEATURES = 7;

export function summarisePlan(plan: DisplayPlan): Pick<CheckoutSummary, "planName" | "includes"> {
  const allowance = documentAllowance(plan);
  return {
    planName: formatPlanName(plan.displayName),
    includes: [...(allowance ? [allowance] : []), ...plan.features.slice(0, MAX_FEATURES)],
  };
}

/** Kept for the success page, which loads after Stripe may have redirected. */
export function saveCheckoutSummary(summary: CheckoutSummary): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(summary));
}

export function readCheckoutSummary(): CheckoutSummary {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as Partial<CheckoutSummary> | null;
    return { ...saved, includes: Array.isArray(saved?.includes) ? saved.includes : [] };
  } catch {
    return { includes: [] };
  }
}

export function billingPeriod(interval?: string): string | undefined {
  if (interval === "year") return "Yearly";
  if (interval === "month") return "Monthly";
  return undefined;
}
