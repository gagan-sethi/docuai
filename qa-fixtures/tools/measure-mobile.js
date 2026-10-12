/*
 * Mobile overflow measurement, matching the method used in the 11 Oct 2026
 * regression audit: load each page in a same-origin frame at a phone width
 * and measure the content width.
 *
 * Reports the offending elements as well as the page width, because the page
 * number alone says a page overflows without saying what makes it overflow.
 *
 * Run it in the browser console on the portal while signed in. Read-only:
 * it loads pages in a frame and measures. It submits nothing and changes
 * nothing.
 */
(async () => {
  const WIDTHS = [320, 390];
  const PAGES = [
    "/dashboard",
    "/dashboard/upload",
    "/dashboard/documents",
    "/dashboard/review",
    "/dashboard/finance",
    "/dashboard/analytics",
    "/dashboard/finance/vat",
    "/dashboard/finance/pnl",
    "/dashboard/billing",
    "/dashboard/settings",
    "/dashboard/team",
    "/dashboard/activities",
    "/dashboard/notifications",
    "/dashboard/video-tutorials",
    "/dashboard/support",
    "/dashboard/company",
    "/dashboard/referrals",
  ];
  const SETTLE_MS = 2500;

  const frame = document.createElement("iframe");
  Object.assign(frame.style, {
    position: "fixed", left: "-9999px", top: "0", height: "844px",
    border: "0",
  });
  document.body.appendChild(frame);

  const load = (url) =>
    new Promise((resolve) => {
      frame.onload = () => setTimeout(resolve, SETTLE_MS);
      frame.src = url;
    });

  // The elements actually sticking out past the viewport, deepest first, so
  // the report names a component rather than just a number.
  function culprits(doc, width) {
    const out = [];
    for (const el of doc.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const right = r.left + r.width;
      if (right <= width + 1) continue;
      // Skip an element whose parent already overflows by as much: report the
      // outermost cause, not every descendant of it.
      const pr = el.parentElement?.getBoundingClientRect();
      if (pr && pr.left + pr.width >= right - 1) continue;
      out.push({
        overflowPx: Math.round(right - width),
        tag: el.tagName.toLowerCase(),
        cls: (typeof el.className === "string" ? el.className : "").slice(0, 90),
        text: (el.textContent || "").trim().slice(0, 40),
      });
    }
    return out.sort((a, b) => b.overflowPx - a.overflowPx).slice(0, 3);
  }

  const results = [];
  for (const width of WIDTHS) {
    frame.style.width = width + "px";
    for (const path of PAGES) {
      await load(location.origin + path);
      let row = { width, path, contentPx: null, fits: null, worst: "" };
      try {
        const doc = frame.contentDocument;
        const contentPx = Math.max(
          doc.documentElement.scrollWidth,
          doc.body ? doc.body.scrollWidth : 0,
        );
        const worst = culprits(doc, width);
        row = {
          width,
          path,
          contentPx,
          fits: contentPx <= width + 1 ? "yes" : "NO",
          worst: worst
            .map((w) => `+${w.overflowPx}px ${w.tag}.${w.cls.split(/\s+/)[0] || "-"}` +
                        (w.text ? ` "${w.text}"` : ""))
            .join(" | "),
        };
      } catch (e) {
        row.fits = "blocked: " + e.message;
      }
      results.push(row);
      console.log(`${width}px ${path.padEnd(32)} ${String(row.contentPx).padStart(5)}  ${row.fits}`);
    }
  }

  frame.remove();
  console.table(results);
  const failing = results.filter((r) => r.fits === "NO");
  console.log(`\n${failing.length} of ${results.length} page/width combinations overflow.`);
  console.log("Copy the JSON below and send it back:\n");
  console.log(JSON.stringify(results, null, 1));
})();
