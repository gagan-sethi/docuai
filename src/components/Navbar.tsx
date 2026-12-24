"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Menu, X, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BLOG_LIVE,
  PARTNER_PROGRAM_LIVE,
  PRIMARY_CTA_LABEL,
  WHATSAPP_LIVE,
} from "@/lib/siteConfig";

type NavLink = { name: string; href: string; highlight?: boolean };

/**
 * Sections that are not live yet stay out of the nav entirely. Linking to a
 * WhatsApp section that says "Coming soon", or to a blog of template posts,
 * was flagged as a launch blocker in the Oct 2026 QA review.
 */
const navLinks: NavLink[] = [
  { name: "Features", href: "/#features" },
  { name: "Insights", href: "/#financial-intelligence" },
  { name: "How It Works", href: "/#how-it-works" },
  ...(WHATSAPP_LIVE
    ? [{ name: "WhatsApp", href: "/#whatsapp", highlight: true } as NavLink]
    : []),
  { name: "Pricing", href: "/pricing" },
  { name: "FAQ", href: "/faq" },
  ...(PARTNER_PROGRAM_LIVE ? [{ name: "Partners", href: "/#partners" }] : []),
  ...(BLOG_LIVE ? [{ name: "Blog", href: "/blog" }] : []),
  { name: "Contact", href: "/contact" },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -90 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300 ${
        scrolled || isOpen
          ? "bg-white shadow-[0_1px_0_#e2e8f0,0_12px_32px_-18px_rgba(8,47,115,0.35)]"
          : "bg-transparent"
      }`}
    >
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-6 lg:h-20 lg:px-8"
      >
        <Link href="/" aria-label="Invonix home" className="shrink-0 rounded-md">
          {/* Trimmed, transparent artwork: the padded logo file rendered far
              smaller than its box. */}
          <Image
            src="/brand/invonix-wordmark.png"
            alt="Invonix"
            width={397}
            height={87}
            preload
            className="h-auto w-[146px] sm:w-[160px] xl:w-[184px]"
          />
        </Link>

        <div className="hidden items-center gap-6 lg:flex xl:gap-8">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.name}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`group relative inline-flex items-center gap-1.5 whitespace-nowrap py-2 text-[15px] font-medium transition-colors ${
                  link.highlight
                    ? "text-emerald-700"
                    : active
                      ? "text-primary"
                      : "text-slate-700 hover:text-slate-950"
                }`}
              >
                {link.highlight && <MessageCircle className="h-4 w-4" />}
                {link.name}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary transition-transform duration-300 ${
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  }`}
                />
              </Link>
            );
          })}
        </div>

        <div className="hidden shrink-0 items-center gap-6 lg:flex">
          <Link
            href="/login"
            className="whitespace-nowrap py-2 text-[15px] font-medium text-slate-700 transition-colors hover:text-primary"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="group inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-md bg-primary px-5 text-[15px] font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {PRIMARY_CTA_LABEL}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-slate-900 transition-colors hover:bg-slate-900/5 lg:hidden"
          aria-label={isOpen ? "Close menu" : "Open menu"}
          aria-expanded={isOpen}
          aria-controls="mobile-menu"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden bg-white lg:hidden"
          >
            <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-slate-200 px-5 pb-6 pt-2">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className="block border-b border-slate-100 py-3.5 text-lg font-medium text-slate-900 hover:text-primary"
                >
                  {link.name}
                </Link>
              ))}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  className="flex h-12 items-center justify-center rounded-md border border-slate-300 font-semibold text-slate-900"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="flex h-12 items-center justify-center rounded-md bg-primary font-semibold text-white"
                >
                  {PRIMARY_CTA_LABEL}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
