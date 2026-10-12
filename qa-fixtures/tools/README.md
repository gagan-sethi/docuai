# Measurement tools

## measure-mobile.js

Measures mobile layout overflow the way the 11 Oct 2026 regression audit did:
each page is loaded in a same-origin frame at 320px and 390px and the content
width is measured.

It also reports **which elements overflow**, deepest cause first. The page
width alone says a page is too wide without saying what makes it too wide,
which is the part needed to fix it.

### Running it

1. Sign in to the portal in Chrome.
2. Open DevTools → Console.
3. Paste the whole contents of `measure-mobile.js` and press Enter.
4. Wait — it loads 17 pages at two widths, about 90 seconds.
5. Copy the JSON printed at the end.

Read-only. It loads pages in a hidden frame and measures them. It submits
nothing, changes nothing, and uploads nothing.

### Reading the output

```
390px /dashboard/documents              751  NO   +361px div.overflow-x-auto "Supplier Invoice..."
```

- `751` — content width in pixels. Anything above the frame width overflows.
- `NO` — does not fit.
- the trailing part — the elements responsible, with how far each sticks out.

A page can read `NO` while looking fine if the overflow is inside a container
that scrolls on its own; the element name distinguishes the two cases.
