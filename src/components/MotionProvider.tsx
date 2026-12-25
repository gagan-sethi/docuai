"use client";

import { MotionConfig } from "framer-motion";

/** Drops movement (but not fades) for visitors who ask for reduced motion. */
export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
