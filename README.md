# ILoveThunderStorms (Next.js Demo)

A fully React + Next.js demo website designed for ongoing frontend QA and automation testing.

## Stack

- Next.js App Router
- React 18
- Plain CSS (single global stylesheet)

## Routes

- `/` marketing/blog-style landing page with storm gallery
- `/blog` full storm journal archive page with all post content
- `/blog/[slug]` storm journal post pages linked from the homepage cards
- `/stats` interactive dashboard with filters, KPI cards, charts, and sortable data table
- `/shop` ecommerce demo with cart popover preview
- `/cart` dedicated cart management and checkout page
- `/order-confirmation` simulated checkout confirmation
- `/outreach` validated outreach/contact form
- `/outreach-confirmation` outreach submission confirmation

## Features included

- Dark/light mode toggle persisted in `localStorage`
- Markdown-first blog workflow using root-level `blog/*.mdx` files
- MDX blog rendering compiled at build time for `/blog` and `/blog/[slug]`
- Filtered storm dataset with NOAA-inspired + simulated 2025 data
- Live data wiring for `/stats`:
  - NOAA/NWS Local Storm Reports via IEM API (March-November for selected year)
  - NOAA Weather.gov active severe thunderstorm warning count
  - Automatic blend with simulated fallback when upstream data is unavailable or incomplete
- Year selector constrained to 2020 through current year minus one
  - Year selection persists in URL query params (for example `/stats?year=2022`)
- Interactive SVG charts (bar + scatter)
- Cart state in `localStorage` with a shop popover preview and dedicated cart page
- Checkout preview in `sessionStorage`
- Accessible form validation with summary and field-level errors
- Homepage story-pitch modal that routes to outreach confirmation (demo-only)
- Responsive layout across desktop and mobile

## Accessibility

The UI is structured to align with WCAG 2.2 AA expectations, including:

- Semantic landmarks and heading hierarchy
- Keyboard focus visibility and skip link support
- Alt text, chart labels, and live regions where needed
- Input labels, error messaging, and target sizing
- Reduced-motion support via `prefers-reduced-motion`

## Run locally

```bash
cd /Users/coryjoseph/Dev/ilovethunderstorms
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production checks

```bash
npm run lint
npm run build
npm start
```

## Live stats notes

- `/api/stats?year=YYYY` is stale-first:
  - It serves cached payloads immediately when available.
  - It refreshes upstream data in the background when cache is stale.
  - Cold-start responses return simulated fallback while cache warms.
- Add `refresh=1` to force synchronous refresh (`/api/stats?year=2024&refresh=1`).
- Results are cached in-memory for the app process (`6h` TTL).
- Some metrics (for example lightning strike counts and brightness) are modeled when direct observed values are not present in the source reports.
