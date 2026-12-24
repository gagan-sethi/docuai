"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { PRIMARY_CTA_LABEL, TRIAL_DAYS, TRIAL_ENABLED } from "@/lib/siteConfig";
import s from "./InvoiceStory.module.css";

/**
 * Two pinned scenes driven by scroll position: a tax invoice is read, then its
 * figures fly into a workbook and are approved. All names and figures are
 * samples, and are labelled as such in the workbook's title bar.
 *
 * Styles are written straight to the DOM on each frame. Going through React
 * state would re-render the whole section up to 60 times a second.
 */

type Field = "supplier" | "trn" | "date" | "subtotal" | "vat" | "total";

const FIELDS: { key: Field; label: string; value: string; listed: string }[] = [
  { key: "supplier", label: "Supplier", value: "Gulf Paper Supplies", listed: "Gulf Paper Supplies" },
  { key: "trn", label: "TRN", value: "100123456700003", listed: "100123456700003" },
  { key: "date", label: "Invoice date", value: "12 Nov 2026", listed: "12 Nov 2026" },
  { key: "subtotal", label: "Subtotal", value: "4,500.00", listed: "AED 4,500.00" },
  { key: "vat", label: "VAT 5%", value: "225.00", listed: "AED 225.00" },
  { key: "total", label: "Total", value: "4,725.00", listed: "AED 4,725.00" },
];
const VALUE = Object.fromEntries(FIELDS.map((f) => [f.key, f.value])) as Record<Field, string>;

const LINES = [
  ["Copier paper A4, box", "40", "62.00", "2,480.00"],
  ["Toner cartridge, black", "6", "310.00", "1,860.00"],
  ["Delivery, Al Quoz", "1", "160.00", "160.00"],
];

const ROWS = [
  { supplier: VALUE.supplier, date: VALUE.date, trn: VALUE.trn, subtotal: 4500, vat: 225, total: 4725 },
  { supplier: "Creek Side Logistics", date: "13 Nov 2026", trn: "100987654300003", subtotal: 4800, vat: 240, total: 5040 },
  { supplier: "Marina Fuel Station", date: "13 Nov 2026", trn: "100456789900003", subtotal: 177.14, vat: 8.86, total: 186 },
  { supplier: "Hassan Electrical", date: "14 Nov 2026", trn: null, subtotal: 920.5, vat: 46.03, total: 966.53 },
];

const money = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** Progress through the part of the story between `from` and `to`, 0 to 1. */
const part = (p: number, from: number, to: number) => clamp((p - from) / (to - from));
const easeOut = (x: number) => 1 - (1 - x) ** 3;
const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

function Mark({ field }: { field: Field }) {
  return (
    <span className={s.mark} data-mark={field}>
      {VALUE[field]}
    </span>
  );
}

/** Wires the section to the scroll position. Returns the clean-up function. */
function animate(story: HTMLElement): () => void {
  const one = (selector: string) => story.querySelector(selector) as HTMLElement;
  const all = (selector: string) => Array.from(story.querySelectorAll<HTMLElement>(selector));

  // Generated class names can contain characters a selector must escape.
  const byClass = (name: string) => `.${CSS.escape(name)}`;

  const stage = one(byClass(s.stage));
  const night = one(byClass(s.night));
  const intro = one('[data-caption="intro"]');
  const reading = one('[data-caption="reading"]');
  const paper = one(byClass(s.paper));
  const sheetWrap = one(byClass(s.sheetWrap));
  const sheetIntro = one('[data-caption="sheet"]');
  const approval = one('[data-caption="approval"]');
  const workbook = one(byClass(s.workbook));
  const missing = one("[data-missing]");
  const formulaCell = one("[data-formula-cell]");
  const formulaText = one("[data-formula-text]");
  const marks = all("[data-mark]");
  const listed = all("[data-listed]");
  const laterRows = all("[data-row]").map((row) => Array.from(row.querySelectorAll<HTMLElement>("[data-slide]")));
  const statuses = all(byClass(s.status));
  const sums = all("[data-sum]").map((element) => ({
    element,
    values: ROWS.map((row) => row[element.dataset.sum as "subtotal" | "vat" | "total"]),
  }));
  const chips = all("[data-chip]").map((element) => ({
    element,
    mark: one(`[data-mark="${element.dataset.chip}"]`),
    cell: one(`[data-cell="${element.dataset.chip}"]`),
    from: { x: 0, y: 0 },
    to: null as { x: number; y: number; scale: number } | null,
  }));

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const show = (element: HTMLElement, opacity: number, y: number) => {
    element.style.opacity = String(opacity);
    element.style.transform = `translateY(${y}px)`;
    element.style.visibility = opacity < 0.01 ? "hidden" : "visible";
  };

  const posePaper = (p: number) => {
    const settle = easeInOut(part(p, 0.07, 0.34));
    const leave = easeInOut(part(p, 0.39, 0.5));
    paper.style.transform = `translateY(${-90 * leave}px) rotate(${2 - 2 * settle}deg) scale(${1 + 0.04 * settle - 0.16 * leave})`;
    paper.style.opacity = String(1 - part(p, 0.41, 0.48));
  };

  const render = (p: number) => {
    // Scene 1: the invoice is read.
    const introOut = part(p, 0.06, 0.1);
    show(intro, 1 - introOut, -50 * introOut);
    const readingIn = easeOut(part(p, 0.105, 0.15));
    const readingOut = part(p, 0.37, 0.41);
    show(reading, readingIn * (1 - readingOut), 50 * (1 - readingIn) - 50 * readingOut);
    marks.forEach((mark, i) => {
      const drawn = easeInOut(part(p, 0.13 + i * 0.033, 0.165 + i * 0.033));
      mark.style.setProperty("--k", String(drawn));
      listed[i].style.opacity = String(drawn);
      listed[i].style.transform = `translateX(${(1 - drawn) * 26}px)`;
    });
    posePaper(p);

    // Scene 2: the workbook rises and the figures fly into it.
    night.style.opacity = String(part(p, 0.38, 0.47));
    sheetWrap.style.visibility = p > 0.385 ? "visible" : "hidden";
    const risen = easeOut(part(p, 0.39, 0.55));
    workbook.style.transform = `translateY(${(1 - risen) * 105}vh) rotateX(${(1 - risen) * 38}deg)`;

    chips.forEach(({ element, cell, from, to }, i) => {
      const t = easeInOut(part(p, 0.39 + i * 0.012, 0.565 + i * 0.012));
      const flying = t > 0 && t < 1 && to !== null;
      element.style.visibility = flying ? "visible" : "hidden";
      cell.style.opacity = t < 1 ? "0" : "1";
      cell.style.backgroundColor = t < 1 ? "transparent" : `rgba(255, 225, 77, ${1 - part(p, 0.65, 0.7)})`;
      if (flying && to) {
        const lift = Math.sin(Math.PI * t);
        const x = from.x + (to.x - from.x) * t;
        const y = from.y + (to.y - from.y) * t - 70 * lift;
        element.style.transform = `translate(${x}px, ${y}px) rotate(${-5 * lift}deg) scale(${1 + (to.scale - 1) * t + 0.14 * lift})`;
      }
    });

    const arrived = ROWS.map((_, i) =>
      i === 0 ? part(p, 0.6, 0.65) : easeOut(part(p, 0.63 + i * 0.034, 0.71 + i * 0.034)),
    );
    laterRows.forEach((cells, i) => {
      const t = arrived[i + 1];
      cells.forEach((cell, column) => {
        cell.style.opacity = String(t);
        cell.style.transform = `translateX(${(1 - t) * (64 + column * 14)}px)`;
      });
    });
    sums.forEach(({ element, values }) => {
      element.textContent = money(values.reduce((sum, value, i) => sum + value * arrived[i], 0));
    });

    // Scene 3: a person approves it.
    const [cellName, cellText] =
      p < 0.6
        ? ["A2", p > 0.58 ? VALUE.supplier : ""]
        : p < 0.85
          ? ["F6", "=SUM(F2:F5)"]
          : p < 0.93
            ? ["G2", "Approved"]
            : ["C5", "Not on the bill"];
    formulaCell.textContent = cellName;
    formulaText.textContent = cellText;
    const sheetIn = easeOut(part(p, 0.475, 0.535));
    const sheetOut = part(p, 0.81, 0.845);
    show(sheetIntro, sheetIn * (1 - sheetOut), 40 * (1 - sheetIn) - 40 * sheetOut);
    const approvalIn = easeOut(part(p, 0.85, 0.885));
    show(approval, approvalIn, 40 * (1 - approvalIn));
    statuses.forEach((status, i) => {
      const t = part(p, 0.865 + i * 0.02, 0.89 + i * 0.02);
      status.style.opacity = String(clamp(t * 2));
      status.style.transform = `scale(${1 + 1.1 * (1 - easeOut(t))})`;
    });
    missing.style.setProperty("--k", String(easeInOut(part(p, 0.92, 0.955))));
  };

  /** Finds where each figure leaves the invoice and where it lands. */
  const measure = () => {
    story.classList.remove(s.play);
    posePaper(0.385);
    workbook.style.transform = "none";
    const origin = stage.getBoundingClientRect();
    chips.forEach((chip) => {
      const size = parseFloat(getComputedStyle(chip.mark).fontSize);
      const from = chip.mark.getBoundingClientRect();
      const to = chip.cell.getBoundingClientRect();
      chip.element.style.fontSize = `${size}px`;
      chip.from = { x: from.left - origin.left, y: from.top - origin.top };
      // A column hidden on small screens has no box, so its figure stays put.
      chip.to = to.width
        ? {
            x: to.left - origin.left - 5,
            y: to.top - origin.top - 2,
            scale: parseFloat(getComputedStyle(chip.cell).fontSize) / size,
          }
        : null;
    });
  };

  const target = () =>
    clamp(
      (window.scrollY - (story.getBoundingClientRect().top + window.scrollY)) /
        (story.offsetHeight - stage.offsetHeight),
    );

  let current = 0;
  let frame = 0;
  const tick = () => {
    const goal = target();
    const distance = goal - current;
    current = Math.abs(distance) < 0.0004 ? goal : current + distance * 0.16;
    render(current);
    frame = current === goal ? 0 : requestAnimationFrame(tick);
  };
  const onScroll = () => {
    if (!reducedMotion.matches && !frame) frame = requestAnimationFrame(tick);
  };

  const setUp = () => {
    const still = reducedMotion.matches;
    story.classList.toggle(s.still, still);
    if (still) {
      // Nothing is pinned: show the read invoice, then the finished workbook.
      render(1);
      show(intro, 1, 0);
      paper.style.opacity = "1";
      paper.style.transform = "none";
      return;
    }
    measure();
    current = target();
    render(current);
  };

  setUp();
  let settled = 0;
  if (!reducedMotion.matches && window.scrollY < 50) {
    story.classList.add(s.play);
    settled = window.setTimeout(setUp, 1100);
  }
  document.fonts?.ready.then(() => {
    if (story.isConnected && !story.classList.contains(s.play)) setUp();
  });

  // Watching the stage, not the window: phones fire "resize" while scrolling
  // whenever the address bar hides, and re-measuring then would cause a jump.
  let width = stage.offsetWidth;
  let height = stage.offsetHeight;
  const observer = new ResizeObserver(() => {
    if (stage.offsetWidth === width && stage.offsetHeight === height) return;
    width = stage.offsetWidth;
    height = stage.offsetHeight;
    setUp();
  });
  observer.observe(stage);
  window.addEventListener("scroll", onScroll, { passive: true });
  reducedMotion.addEventListener("change", setUp);

  return () => {
    observer.disconnect();
    window.removeEventListener("scroll", onScroll);
    reducedMotion.removeEventListener("change", setUp);
    window.clearTimeout(settled);
    cancelAnimationFrame(frame);
  };
}

export default function InvoiceStory() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => (ref.current ? animate(ref.current) : undefined), []);

  return (
    <section ref={ref} className={s.story} aria-label="How Invonix turns an invoice into a spreadsheet">
      <div className={s.stage}>
        <div className={s.night} />

        <div className={`${s.hero} ${s.shell}`}>
          <div className={s.stack}>
            <div data-caption="intro">
              <h1>
                Turn supplier invoices into{" "}
                <span className="gradient-text whitespace-nowrap">VAT-ready books</span>
              </h1>
              <p className={s.lead}>
                Built for finance teams in the UAE, GCC and Africa. Send a PDF, scan or photo and watch it become a
                line in your accounts.
              </p>
              <div className={s.cta}>
                <Link href="/signup">{PRIMARY_CTA_LABEL}</Link>
                <Link href="/contact">Talk to Sales</Link>
              </div>
              <p className={s.note}>
                {TRIAL_ENABLED ? `Free ${TRIAL_DAYS}-day trial.` : "Free plan to start. No credit card required."}
              </p>
            </div>
            <div className={s.reading} data-caption="reading">
              <h2>Invonix finds the figures your accountant needs</h2>
              <p className={s.lead}>Whatever the layout, and in more than one currency.</p>
              <ul className={s.found}>
                {FIELDS.map((field) => (
                  <li key={field.key}>
                    <span>{field.label}</span>
                    <b data-listed>{field.listed}</b>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className={s.paper}>
            <div className={s.pair}>
              <div>
                <b>
                  <Mark field="supplier" />
                </b>
                <small>Al Quoz 3, Dubai</small>
              </div>
              <div className={s.kind}>
                Tax invoice
                <br />
                <span lang="ar" dir="rtl">
                  فاتورة ضريبية
                </span>
              </div>
            </div>
            <div className={s.meta}>
              <div>
                <i>TRN</i> &nbsp;
                <Mark field="trn" />
              </div>
              <div>
                <i>Date</i> &nbsp;
                <Mark field="date" />
              </div>
            </div>
            <table className={s.lines}>
              <thead>
                <tr>
                  <th scope="col">Description</th>
                  <th scope="col">Qty</th>
                  <th scope="col">Rate</th>
                  <th scope="col">Amount</th>
                </tr>
              </thead>
              <tbody>
                {LINES.map(([description, ...figures]) => (
                  <tr key={description}>
                    <th scope="row">{description}</th>
                    {figures.map((figure, i) => (
                      <td key={i}>{figure}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className={s.sum}>
              <div className={s.pair}>
                <span>Subtotal</span>
                <Mark field="subtotal" />
              </div>
              <div className={s.pair}>
                <span>VAT 5%</span>
                <Mark field="vat" />
              </div>
              <div className={s.pair}>
                <span>Total AED</span>
                <Mark field="total" />
              </div>
            </div>
          </div>
        </div>

        <div className={s.sheetWrap}>
          <div className={`${s.shell} ${s.stack}`}>
            <div data-caption="sheet">
              <h2>Every supplier lands in the same spreadsheet</h2>
              <p className={s.lead}>
                Different layouts in, one Excel or CSV file out, ready for QuickBooks, Xero or Zoho Books.
              </p>
            </div>
            <div data-caption="approval">
              <h2>Nothing counts until someone approves it</h2>
              <p className={s.lead}>
                The last bill has no TRN, so its VAT of AED 46.03 stays out of your refundable total until you add one.
              </p>
            </div>
          </div>

          <div className={`${s.shell} ${s.book}`}>
            <div className={s.workbook}>
              <div className={s.bar}>
                invonix-november.xlsx<em>Sample companies and figures</em>
              </div>
              <div className={s.formula} aria-hidden="true">
                <b data-formula-cell>A2</b>
                <i>fx</i>
                <span data-formula-text />
              </div>
              <table className={s.grid}>
                <thead>
                  <tr className={s.cols} aria-hidden="true">
                    <th />
                    <th>A</th>
                    <th className={s.wide}>B</th>
                    <th className={s.wide}>C</th>
                    <th className={s.wide}>D</th>
                    <th>E</th>
                    <th>F</th>
                    <th>G</th>
                  </tr>
                  <tr className={s.heads}>
                    <th aria-hidden="true">1</th>
                    <th scope="col" className={s.left}>Supplier</th>
                    <th scope="col" className={`${s.left} ${s.wide}`}>Date</th>
                    <th scope="col" className={`${s.left} ${s.wide}`}>TRN</th>
                    <th scope="col" className={s.wide}>Subtotal</th>
                    <th scope="col">VAT 5%</th>
                    <th scope="col">Total AED</th>
                    <th scope="col" className={s.left}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((row, i) => {
                    // The first row is filled by the flying figures; the rest slide in.
                    const cell = (field: Field) => (i === 0 ? { "data-cell": field } : { "data-slide": true });
                    return (
                      <tr key={row.supplier} className={s.row} {...(i > 0 && { "data-row": true })}>
                        <td aria-hidden="true">{i + 2}</td>
                        <td className={`${s.left} ${s.strong}`}><span {...cell("supplier")}>{row.supplier}</span></td>
                        <td className={`${s.left} ${s.wide}`}><span {...cell("date")}>{row.date}</span></td>
                        <td className={`${s.left} ${s.wide}`}>
                          <span {...cell("trn")}>
                            {row.trn ?? <span className={s.mark} data-missing>Not on the bill</span>}
                          </span>
                        </td>
                        <td className={s.wide}><span {...cell("subtotal")}>{money(row.subtotal)}</span></td>
                        <td><span {...cell("vat")}>{money(row.vat)}</span></td>
                        <td><span {...cell("total")}>{money(row.total)}</span></td>
                        <td className={s.left}>
                          <span className={row.trn ? s.status : `${s.status} ${s.warn}`}>
                            {row.trn ? "Approved" : "Needs TRN"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  <tr className={s.total}>
                    <td aria-hidden="true">6</td>
                    <td className={s.left}>Total</td>
                    <td className={s.wide} />
                    <td className={s.wide} />
                    <td className={s.wide} data-sum="subtotal" />
                    <td data-sum="vat" />
                    <td data-sum="total" />
                    <td />
                  </tr>
                </tbody>
              </table>
              <div className={s.tabs} aria-hidden="true">
                <span>November</span>
                <span>VAT report</span>
                <em>4 documents</em>
              </div>
            </div>
          </div>
        </div>

        {FIELDS.map((field) => (
          <div key={field.key} className={s.chip} data-chip={field.key} aria-hidden="true">
            {field.value}
          </div>
        ))}
      </div>
    </section>
  );
}
