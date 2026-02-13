#!/usr/bin/env node

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

function loadDotEnv(pathname = ".env") {
  const fullPath = resolve(process.cwd(), pathname);
  if (!existsSync(fullPath)) {
    return;
  }

  const content = readFileSync(fullPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const match = line.match(/^([\w.-]+)\s*=\s*(.*)$/);
    if (!match) {
      continue;
    }

    const key = match[1];
    let value = match[2] ?? "";
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function getArgValue(flag, fallback) {
  const args = process.argv.slice(2);
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === flag && args[index + 1] !== undefined) {
      return args[index + 1];
    }
    if (arg.startsWith(`${flag}=`)) {
      return arg.slice(flag.length + 1);
    }
  }
  return fallback;
}

function hasFlag(flag) {
  return process.argv.slice(2).includes(flag);
}

function toPositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

function toBoundedFloat(value, fallback, min, max) {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  if (parsed < min || parsed > max) {
    return fallback;
  }
  return parsed;
}

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted(list, rng) {
  const totalWeight = list.reduce((sum, item) => sum + item.weight, 0);
  let cursor = rng() * totalWeight;
  for (const item of list) {
    cursor -= item.weight;
    if (cursor <= 0) {
      return item;
    }
  }
  return list[list.length - 1];
}

function randomInt(min, max, rng) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function chunkArray(items, chunkSize) {
  const chunks = [];
  for (let index = 0; index < items.length; index += chunkSize) {
    chunks.push(items.slice(index, index + chunkSize));
  }
  return chunks;
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;
  let active = 0;

  return await new Promise((resolvePromise, rejectPromise) => {
    const launch = () => {
      if (nextIndex >= items.length && active === 0) {
        resolvePromise(results);
        return;
      }

      while (active < limit && nextIndex < items.length) {
        const currentIndex = nextIndex;
        nextIndex += 1;
        active += 1;

        Promise.resolve(worker(items[currentIndex], currentIndex))
          .then((result) => {
            results[currentIndex] = result;
            active -= 1;
            launch();
          })
          .catch((error) => {
            rejectPromise(error);
          });
      }
    };

    launch();
  });
}

function readBlogSlugs() {
  const blogDir = resolve(process.cwd(), "blog");
  if (!existsSync(blogDir)) {
    return [];
  }

  return readdirSync(blogDir)
    .filter((filename) => filename.endsWith(".mdx"))
    .map((filename) => filename.replace(/\.mdx$/i, ""))
    .sort();
}

function createSimulationModel(blogSlugs) {
  const entryPages = [
    { value: "/", weight: 42 },
    { value: "/blog", weight: 19 },
    { value: "/stats", weight: 16 },
    { value: "/shop", weight: 15 },
    { value: "/outreach", weight: 8 }
  ];

  const depthDistribution = [
    { value: 1, weight: 12 },
    { value: 2, weight: 19 },
    { value: 3, weight: 23 },
    { value: 4, weight: 18 },
    { value: 5, weight: 13 },
    { value: 6, weight: 8 },
    { value: 7, weight: 5 },
    { value: 8, weight: 2 }
  ];

  const globalNavLinks = [
    { target: "/", label: "nav_home", weight: 8 },
    { target: "/blog", label: "nav_blog", weight: 9 },
    { target: "/stats", label: "nav_stats", weight: 10 },
    { target: "/shop", label: "nav_shop", weight: 10 },
    { target: "/outreach", label: "nav_outreach", weight: 6 }
  ];

  const blogPostLinks = blogSlugs.map((slug, index) => ({
    target: `/blog/${slug}`,
    label: `blog_post_${index + 1}`,
    weight: Math.max(4, 28 - index * 5)
  }));

  const linksByPage = {
    "/": [
      { target: "/stats", label: "home_hero_stats", weight: 38 },
      { target: "/shop", label: "home_hero_shop", weight: 31 },
      { target: "/blog", label: "home_journal_section", weight: 24 },
      { target: "/outreach", label: "home_pitch_story", weight: 9 },
      ...blogPostLinks
    ],
    "/blog": [
      ...blogPostLinks.map((link, index) => ({
        ...link,
        label: `blog_archive_open_post_${index + 1}`,
        weight: Math.max(6, link.weight + 8)
      })),
      { target: "/stats", label: "blog_explore_stats", weight: 18 },
      { target: "/shop", label: "blog_shop_banner", weight: 13 }
    ],
    "/stats": [
      { target: "/blog", label: "stats_to_blog", weight: 20 },
      { target: "/shop", label: "stats_to_shop", weight: 23 },
      { target: "/outreach", label: "stats_to_outreach", weight: 11 },
      { target: "/", label: "stats_to_home", weight: 8 }
    ],
    "/shop": [
      { target: "/cart", label: "shop_open_cart", weight: 37 },
      { target: "/cart", label: "shop_checkout_cta", weight: 19 },
      { target: "/blog", label: "shop_to_blog", weight: 8 },
      { target: "/stats", label: "shop_to_stats", weight: 9 }
    ],
    "/cart": [
      { target: "/order-confirmation", label: "cart_checkout", weight: 35 },
      { target: "/shop", label: "cart_continue_shopping", weight: 24 },
      { target: "/shop", label: "cart_browse_products", weight: 18 }
    ],
    "/order-confirmation": [
      { target: "/shop", label: "order_back_to_shop", weight: 27 },
      { target: "/stats", label: "order_view_stats", weight: 16 },
      { target: "/", label: "order_back_home", weight: 9 }
    ],
    "/outreach": [
      { target: "/outreach-confirmation", label: "outreach_submit", weight: 25 },
      { target: "/blog", label: "outreach_read_blog", weight: 15 },
      { target: "/", label: "outreach_back_home", weight: 10 }
    ],
    "/outreach-confirmation": [
      { target: "/", label: "outreach_done_home", weight: 19 },
      { target: "/blog", label: "outreach_done_blog", weight: 11 },
      { target: "/stats", label: "outreach_done_stats", weight: 8 }
    ]
  };

  for (const slug of blogSlugs) {
    const currentPath = `/blog/${slug}`;
    const siblingTargets = blogSlugs
      .filter((candidate) => candidate !== slug)
      .slice(0, 3)
      .map((candidate, index) => ({
        target: `/blog/${candidate}`,
        label: `blog_related_${index + 1}`,
        weight: Math.max(8, 20 - index * 4)
      }));

    linksByPage[currentPath] = [
      { target: "/blog", label: "post_back_to_archive", weight: 25 },
      { target: "/stats", label: "post_explore_stats", weight: 18 },
      { target: "/shop", label: "post_to_shop", weight: 12 },
      ...siblingTargets
    ];
  }

  const fallbackTransitions = {
    "/": [
      { value: "/stats", weight: 24 },
      { value: "/blog", weight: 19 },
      { value: "/shop", weight: 16 },
      { value: "/outreach", weight: 9 }
    ],
    "/blog": [
      ...blogSlugs.map((slug, index) => ({
        value: `/blog/${slug}`,
        weight: Math.max(5, 20 - index * 3)
      })),
      { value: "/stats", weight: 16 },
      { value: "/shop", weight: 12 }
    ],
    "/stats": [
      { value: "/blog", weight: 19 },
      { value: "/shop", weight: 18 },
      { value: "/", weight: 12 }
    ],
    "/shop": [
      { value: "/cart", weight: 23 },
      { value: "/blog", weight: 12 },
      { value: "/stats", weight: 11 },
      { value: "/", weight: 8 }
    ],
    "/cart": [
      { value: "/order-confirmation", weight: 20 },
      { value: "/shop", weight: 18 },
      { value: "/", weight: 10 }
    ],
    "/order-confirmation": [
      { value: "/shop", weight: 19 },
      { value: "/stats", weight: 12 },
      { value: "/", weight: 11 }
    ],
    "/outreach": [
      { value: "/outreach-confirmation", weight: 17 },
      { value: "/blog", weight: 13 },
      { value: "/", weight: 11 }
    ],
    "/outreach-confirmation": [
      { value: "/", weight: 18 },
      { value: "/blog", weight: 12 },
      { value: "/stats", weight: 9 }
    ]
  };

  for (const slug of blogSlugs) {
    fallbackTransitions[`/blog/${slug}`] = [
      { value: "/blog", weight: 24 },
      { value: "/stats", weight: 14 },
      { value: "/shop", weight: 11 }
    ];
  }

  return {
    entryPages,
    depthDistribution,
    globalNavLinks,
    linksByPage,
    fallbackTransitions
  };
}

function getPageTitle(pathname) {
  if (pathname === "/") return "ILoveThunderStorms";
  if (pathname === "/blog") return "Storm Journal | ILoveThunderStorms";
  if (pathname.startsWith("/blog/")) return "Storm Journal Post | ILoveThunderStorms";
  if (pathname === "/stats") return "Storm Stats Dashboard | ILoveThunderStorms";
  if (pathname === "/shop") return "Shop | ILoveThunderStorms";
  if (pathname === "/cart") return "Cart | ILoveThunderStorms";
  if (pathname === "/order-confirmation") return "Order Confirmation | ILoveThunderStorms";
  if (pathname === "/outreach") return "Outreach | ILoveThunderStorms";
  if (pathname === "/outreach-confirmation") return "Outreach Confirmation | ILoveThunderStorms";
  return "ILoveThunderStorms";
}

function sampleClicksForPage(pathname, rng) {
  const baseDistribution = [
    { value: 0, weight: 19 },
    { value: 1, weight: 45 },
    { value: 2, weight: 25 },
    { value: 3, weight: 11 }
  ];

  if (pathname === "/shop" || pathname === "/cart") {
    return pickWeighted(
      [
        { value: 1, weight: 28 },
        { value: 2, weight: 38 },
        { value: 3, weight: 24 },
        { value: 4, weight: 10 }
      ],
      rng
    ).value;
  }

  return pickWeighted(baseDistribution, rng).value;
}

function formatPercent(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function createSimulation({
  targetEvents,
  targetUsers,
  userProfile,
  baseUrl,
  seed,
  model
}) {
  const rng = createRng(seed);
  const sessions = [];
  const eventNameCounts = new Map();
  const linkClickCounts = new Map();
  const depthCounts = new Map();
  let eventCount = 0;
  let sessionCounter = 0;
  const hasEventCap = Number.isFinite(targetEvents);

  const pushNamedCount = (map, key, increment = 1) => {
    map.set(key, (map.get(key) || 0) + increment);
  };

  const hasEventCapacity = () => !hasEventCap || eventCount < targetEvents;
  const hasSessionCapacity = () => (targetUsers ? sessionCounter < targetUsers : true);

  while (hasSessionCapacity() && hasEventCapacity()) {
    sessionCounter += 1;
    const sessionEvents = [];
    const sessionNumber = sessionCounter;
    const sessionId = Date.now() - randomInt(0, 12 * 60 * 60 * 1000, rng);
    const clientId = `${sessionId}.${randomInt(100000000, 999999999, rng)}`;
    const depthTarget = targetUsers
      ? rng() < userProfile.bounceRate
        ? 1
        : randomInt(userProfile.minPages, userProfile.maxPages, rng)
      : pickWeighted(model.depthDistribution, rng).value;
    const referrer = pickWeighted(
      [
        { value: "https://www.google.com/", weight: 64 },
        { value: "https://www.bing.com/", weight: 9 },
        { value: "https://www.reddit.com/", weight: 8 },
        { value: "https://news.ycombinator.com/", weight: 5 },
        { value: "https://duckduckgo.com/", weight: 7 },
        { value: "https://ilovethunderstorms.com/", weight: 7 }
      ],
      rng
    ).value;

    let previousPage = null;
    let currentPage = pickWeighted(model.entryPages, rng).value;
    let pageViewsThisSession = 0;
    let checkoutSeen = false;
    let outreachSubmitted = false;

    const appendEvent = (name, params) => {
      if (!hasEventCapacity()) {
        return false;
      }

      sessionEvents.push({
        name,
        params: {
          engagement_time_msec: randomInt(80, 2400, rng),
          session_id: sessionId,
          session_number: sessionNumber,
          ...params
        }
      });
      eventCount += 1;
      pushNamedCount(eventNameCounts, name);
      return true;
    };

    for (let depthIndex = 0; depthIndex < depthTarget && hasEventCapacity(); depthIndex += 1) {
      const pageLocation = `${baseUrl}${currentPage}`;
      const pageReferrer = previousPage ? `${baseUrl}${previousPage}` : referrer;

      if (
        !appendEvent("page_view", {
          page_location: pageLocation,
          page_referrer: pageReferrer,
          page_title: getPageTitle(currentPage)
        })
      ) {
        break;
      }

      pageViewsThisSession += 1;
      pushNamedCount(depthCounts, pageViewsThisSession, 0);

      if (rng() < 0.44 && hasEventCapacity()) {
        appendEvent("scroll", {
          page_location: pageLocation,
          percent_scrolled: pickWeighted(
            [
              { value: 50, weight: 48 },
              { value: 75, weight: 33 },
              { value: 90, weight: 19 }
            ],
            rng
          ).value
        });
      }

      if (currentPage === "/shop" && hasEventCapacity()) {
        if (rng() < 0.71) {
          appendEvent("view_item", {
            currency: "USD",
            value: pickWeighted(
              [
                { value: 28, weight: 36 },
                { value: 35, weight: 27 },
                { value: 45, weight: 19 },
                { value: 62, weight: 12 },
                { value: 89, weight: 6 }
              ],
              rng
            ).value,
            item_category: "storm-merch"
          });
        }
        if (rng() < 0.38 && hasEventCapacity()) {
          appendEvent("add_to_cart", {
            currency: "USD",
            value: pickWeighted(
              [
                { value: 28, weight: 34 },
                { value: 35, weight: 28 },
                { value: 45, weight: 21 },
                { value: 62, weight: 11 },
                { value: 89, weight: 6 }
              ],
              rng
            ).value
          });
        }
      }

      if (currentPage === "/cart" && rng() < 0.42 && hasEventCapacity()) {
        appendEvent("begin_checkout", {
          currency: "USD",
          value: pickWeighted(
            [
              { value: 45, weight: 20 },
              { value: 78, weight: 31 },
              { value: 116, weight: 27 },
              { value: 152, weight: 14 },
              { value: 210, weight: 8 }
            ],
            rng
          ).value
        });
        checkoutSeen = true;
      }

      if (currentPage === "/order-confirmation" && checkoutSeen && rng() < 0.84 && hasEventCapacity()) {
        appendEvent("purchase", {
          currency: "USD",
          transaction_id: `ILTS-${sessionId}-${depthIndex + 1}`,
          value: pickWeighted(
            [
              { value: 78, weight: 24 },
              { value: 116, weight: 32 },
              { value: 152, weight: 23 },
              { value: 210, weight: 13 },
              { value: 285, weight: 8 }
            ],
            rng
          ).value
        });
      }

      if (currentPage === "/outreach" && !outreachSubmitted && rng() < 0.37 && hasEventCapacity()) {
        appendEvent("generate_lead", {
          method: pickWeighted(
            [
              { value: "form", weight: 82 },
              { value: "chat", weight: 11 },
              { value: "email", weight: 7 }
            ],
            rng
          ).value
        });
        outreachSubmitted = true;
      }

      const pageSpecificLinks = model.linksByPage[currentPage] || [];
      const clickLinks = [...pageSpecificLinks, ...model.globalNavLinks];
      let nextPage = null;
      const clickCount = sampleClicksForPage(currentPage, rng);

      for (let clickIndex = 0; clickIndex < clickCount && hasEventCapacity(); clickIndex += 1) {
        const chosenLink = pickWeighted(clickLinks, rng);
        const linkUrl = `${baseUrl}${chosenLink.target}`;

        appendEvent("select_content", {
          content_type: "link",
          link_text: chosenLink.label,
          link_url: linkUrl
        });

        pushNamedCount(linkClickCounts, chosenLink.target);

        if (!nextPage && rng() < 0.78) {
          nextPage = chosenLink.target;
        }
      }

      previousPage = currentPage;
      if (nextPage) {
        currentPage = nextPage;
      } else {
        const fallbackChoices = model.fallbackTransitions[currentPage] || model.entryPages.map((item) => ({
          value: item.value,
          weight: item.weight
        }));
        currentPage = pickWeighted(fallbackChoices, rng).value;
      }
    }

    if (sessionEvents.length > 0) {
      sessions.push({
        client_id: clientId,
        events: sessionEvents
      });
      pushNamedCount(depthCounts, pageViewsThisSession);
    }
  }

  return {
    sessions,
    counts: {
      totalEvents: eventCount,
      eventNameCounts,
      linkClickCounts,
      depthCounts
    }
  };
}

async function postEventBatch(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Request failed (${response.status}): ${body || "No body"}`);
  }
}

function printSummary({
  mode,
  targetEvents,
  targetUsers,
  userProfile,
  sessions,
  counts,
  requestCount,
  dryRun
}) {
  const eventNameRows = [...counts.eventNameCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, total]) => `${name}=${total}`)
    .join(", ");

  const depthRows = [...counts.depthCounts.entries()]
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([depth, total]) => `${depth}:${total}`)
    .join(", ");

  const topLinks = [...counts.linkClickCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const totalLinkClicks = [...counts.linkClickCounts.values()].reduce((sum, value) => sum + value, 0);
  const topThreeLinkShare =
    totalLinkClicks === 0
      ? 0
      : topLinks.slice(0, 3).reduce((sum, [, value]) => sum + value, 0) / totalLinkClicks;

  console.log("");
  console.log("Simulation summary");
  if (mode === "users") {
    console.log(`- Target users (sessions): ${targetUsers}`);
    console.log(
      `- Session profile: ${userProfile.minPages}-${userProfile.maxPages} pages, bounce rate ${formatPercent(
        userProfile.bounceRate
      )}`
    );
  } else {
    console.log(`- Target events: ${targetEvents}`);
  }
  console.log(`- Generated events: ${counts.totalEvents}`);
  console.log(`- Sessions simulated: ${sessions.length}`);
  console.log(`- Request batches: ${requestCount}${dryRun ? " (dry-run, not sent)" : ""}`);
  console.log(`- Event mix: ${eventNameRows}`);
  console.log(`- Page depth distribution (page_views per session): ${depthRows}`);
  console.log(
    `- Link popularity concentration: top 3 links = ${formatPercent(topThreeLinkShare)} of select_content clicks`
  );
  console.log(
    `- Top clicked links: ${topLinks.map(([path, total]) => `${path}:${total}`).join(", ")}`
  );
}

loadDotEnv();

const measurementId = process.env.measurement_id || process.env.GA_MEASUREMENT_ID;
const apiSecret = process.env.api_secret || process.env.GA_API_SECRET;
const baseUrl = (getArgValue("--base-url", process.env.traffic_base_url || "https://ilovethunderstorms.com") || "")
  .trim()
  .replace(/\/$/, "");
const targetUsers = toPositiveInt(getArgValue("--users", ""), null);
const targetEvents = targetUsers ? null : toPositiveInt(getArgValue("--events", "1000"), 1000);
const minPages = toPositiveInt(getArgValue("--min-pages", "3"), 3);
const maxPages = toPositiveInt(getArgValue("--max-pages", "6"), 6);
const bounceRate = toBoundedFloat(getArgValue("--bounce-rate", "0.22"), 0.22, 0, 0.95);
const concurrency = toPositiveInt(getArgValue("--concurrency", "12"), 12);
const dryRun = hasFlag("--dry-run");
const skipDebug = hasFlag("--skip-debug");
const seed = toPositiveInt(getArgValue("--seed", `${Date.now()}`), Date.now());
const blogSlugs = readBlogSlugs();
const mode = targetUsers ? "users" : "events";

const userProfile = {
  minPages: Math.max(1, Math.min(minPages, maxPages)),
  maxPages: Math.max(1, Math.max(minPages, maxPages)),
  bounceRate
};

if (!measurementId || !apiSecret) {
  console.error("Missing GA credentials in environment.");
  console.error("Required: measurement_id and api_secret (or GA_MEASUREMENT_ID / GA_API_SECRET).");
  process.exit(1);
}

if (!baseUrl.startsWith("http://") && !baseUrl.startsWith("https://")) {
  console.error(`Invalid --base-url value: "${baseUrl}"`);
  process.exit(1);
}

const model = createSimulationModel(blogSlugs);
const simulation = createSimulation({
  targetEvents,
  targetUsers,
  userProfile,
  baseUrl,
  seed,
  model
});

const query = new URLSearchParams({
  measurement_id: measurementId,
  api_secret: apiSecret
});

const collectUrl = `https://www.google-analytics.com/mp/collect?${query.toString()}`;
const debugUrl = `https://www.google-analytics.com/debug/mp/collect?${query.toString()}`;

const requestPayloads = simulation.sessions.flatMap((session) =>
  chunkArray(session.events, 25).map((eventsChunk) => ({
    client_id: session.client_id,
    events: eventsChunk
  }))
);

if (mode === "users") {
  console.log(`GA simulation start: ${targetUsers} users`);
  console.log(
    `session profile: ${userProfile.minPages}-${userProfile.maxPages} pages, bounce rate ${formatPercent(
      userProfile.bounceRate
    )}`
  );
} else {
  console.log(`GA simulation start: ${targetEvents} events`);
}
console.log(`measurement_id: ${measurementId}`);
console.log(`seed: ${seed}`);
console.log(`sessions prepared: ${simulation.sessions.length}`);
console.log(`request batches: ${requestPayloads.length}`);

if (requestPayloads.length === 0) {
  console.error("No request payloads were generated.");
  process.exit(1);
}

if (!dryRun && !skipDebug) {
  const debugResponse = await fetch(debugUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(requestPayloads[0])
  });

  let debugBody = {};
  try {
    debugBody = await debugResponse.json();
  } catch {
    // Ignore parse failures from debug endpoint and continue with status checks.
  }

  const validationMessages = Array.isArray(debugBody?.validationMessages)
    ? debugBody.validationMessages
    : [];

  if (!debugResponse.ok) {
    console.error(`Debug validation failed with status ${debugResponse.status}.`);
    process.exit(1);
  }

  if (validationMessages.length > 0) {
    console.error("GA debug endpoint returned validation messages:");
    for (const message of validationMessages) {
      const code = message.validationCode || "UNKNOWN";
      const description = message.description || "No description";
      console.error(`- ${code}: ${description}`);
    }
    process.exit(1);
  }

  console.log("Debug validation passed.");
}

if (dryRun) {
  printSummary({
    mode,
    targetEvents,
    targetUsers,
    userProfile,
    sessions: simulation.sessions,
    counts: simulation.counts,
    requestCount: requestPayloads.length,
    dryRun
  });
  process.exit(0);
}

let sentBatches = 0;
await runWithConcurrency(requestPayloads, concurrency, async (payload, index) => {
  await postEventBatch(collectUrl, payload);
  sentBatches += 1;

  if (sentBatches % 25 === 0 || sentBatches === requestPayloads.length) {
    console.log(`Sent batches: ${sentBatches}/${requestPayloads.length}`);
  }

  return index;
});

printSummary({
  mode,
  targetEvents,
  targetUsers,
  userProfile,
  sessions: simulation.sessions,
  counts: simulation.counts,
  requestCount: requestPayloads.length,
  dryRun: false
});
