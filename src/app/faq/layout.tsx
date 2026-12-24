import type { Metadata } from "next";

// UX-07 / N-20: /faq is a client page and showed the generic site title.
export const metadata: Metadata = {
  title: "FAQ – Invonix",
  description:
    "Answers about Invonix plans, document extraction, VAT reports, team roles, security and your data.",
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
