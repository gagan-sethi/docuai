"use client";

import { motion } from "framer-motion";

type SectionHeadingProps = {
  label: React.ReactNode;
  title: React.ReactNode;
  /** Supporting copy. Sits beside the title when `split`, otherwise below it. */
  children?: React.ReactNode;
  onDark?: boolean;
  split?: boolean;
  className?: string;
};

/** The one heading style used by every homepage section. */
export default function SectionHeading({
  label,
  title,
  children,
  onDark = false,
  split = false,
  className = "",
}: SectionHeadingProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={`${split ? "grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-16" : ""} ${className}`}
    >
      <div>
        <p className={`text-base font-semibold ${onDark ? "text-sky-300" : "text-primary"}`}>{label}</p>
        <h2
          className={`mt-3 text-balance text-[2rem] font-extrabold leading-[1.06] tracking-[-0.03em] sm:text-4xl lg:text-5xl lg:leading-[1.04] ${
            onDark ? "text-white" : "text-slate-900"
          }`}
        >
          {title}
        </h2>
      </div>
      {children && (
        <div
          className={`text-lg leading-relaxed ${split ? "" : "mt-5"} ${
            onDark ? "text-slate-300" : "text-slate-600"
          }`}
        >
          {children}
        </div>
      )}
    </motion.div>
  );
}
