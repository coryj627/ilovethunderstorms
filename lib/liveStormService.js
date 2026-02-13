import { STORM_DATA } from "@/data/stormData";

const USER_AGENT = "ilovethunderstorms-demo/1.0 (https://ilovethunderstorms.local)";
const CACHE_TTL_MS = 1000 * 60 * 60 * 6;
const MAX_REAL_STORMS = 30;
// 1-based calendar month numbers (March–November). The dashboard filter and
// chart logic uses 0-based indices from Date.getMonth(), so the callout that
// renders these converts with monthNames[month - 1].
const LIVE_MONTHS = [3, 4, 5, 6, 7, 8, 9, 10, 11];

const regionByState = {
  CT: "Northeast",
  ME: "Northeast",
  MA: "Northeast",
  NH: "Northeast",
  RI: "Northeast",
  VT: "Northeast",
  NJ: "Northeast",
  NY: "Northeast",
  PA: "Northeast",
  IL: "Midwest",
  IN: "Midwest",
  MI: "Midwest",
  OH: "Midwest",
  WI: "Midwest",
  IA: "Midwest",
  KS: "Midwest",
  MN: "Midwest",
  MO: "Midwest",
  NE: "Midwest",
  ND: "Midwest",
  SD: "Midwest",
  DE: "South",
  FL: "South",
  GA: "South",
  MD: "South",
  NC: "South",
  SC: "South",
  VA: "South",
  DC: "South",
  WV: "South",
  AL: "South",
  KY: "South",
  MS: "South",
  TN: "South",
  AR: "South",
  LA: "South",
  OK: "South",
  TX: "South",
  AZ: "Southwest",
  NM: "Southwest",
  CO: "Mountain",
  ID: "Mountain",
  MT: "Mountain",
  UT: "Mountain",
  WY: "Mountain",
  AK: "West",
  CA: "West",
  HI: "West",
  NV: "West",
  OR: "West",
  WA: "West"
};

const globalCache = globalThis.__iltsLiveStormCache || new Map();
globalThis.__iltsLiveStormCache = globalCache;

const toErrorMessage = (error) => {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Unknown upstream error";
};

const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
];

const toIsoDate = (validValue) => {
  if (!validValue || String(validValue).length < 8) {
    return null;
  }

  const text = String(validValue);
  const year = text.slice(0, 4);
  const month = text.slice(4, 6);
  const day = text.slice(6, 8);
  return `${year}-${month}-${day}`;
};

const parseCsvLine = (line) => {
  const values = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      values.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  values.push(current);
  return values;
};

const parseCsv = (csvText) => {
  const lines = csvText
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (!lines.length) {
    return [];
  }

  const headers = parseCsvLine(lines[0]);

  return lines.slice(1).map((line) => {
    const fields = parseCsvLine(line);
    const row = {};
    headers.forEach((header, index) => {
      row[header] = fields[index] ?? "";
    });
    return row;
  });
};

const isThunderRelated = (typeText) => {
  return /(TSTM|THUNDERSTORM|LIGHTNING|HAIL|FLASH FLOOD|HEAVY RAIN)/i.test(typeText || "");
};

const asNumber = (value) => {
  if (value === null || value === undefined || value === "" || String(value).toLowerCase() === "none") {
    return null;
  }

  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

const parseRainFromRemark = (remark = "") => {
  const match = remark.match(/(\d+(?:\.\d+)?)\s*(?:to\s*(\d+(?:\.\d+)?))?\s*(?:inches|inch)\s+of\s+rain/i);
  if (!match) {
    return null;
  }

  const first = Number(match[1]);
  const second = match[2] ? Number(match[2]) : null;
  if (Number.isFinite(second)) {
    return Math.max(first, second);
  }

  return Number.isFinite(first) ? first : null;
};

const parseStruckFromRemark = (remark = "") => {
  const injuryMatch = remark.match(/(\d+)\s+(?:people|person|persons)?\s*(?:injured|injury|injuries|struck)/i);
  if (injuryMatch) {
    return Number(injuryMatch[1]);
  }

  if (/person\s+struck\s+by\s+lightning/i.test(remark)) {
    return 1;
  }

  return 0;
};

const toBucketKey = (validValue = "", state = "") => {
  const text = String(validValue);
  if (text.length < 10) {
    return `unknown-${state}`;
  }

  const day = text.slice(0, 8);
  const hour = Number(text.slice(8, 10));
  const bucketHour = Number.isFinite(hour) ? String(Math.floor(hour / 6) * 6).padStart(2, "0") : "00";
  return `${day}-${bucketHour}-${state}`;
};

const getRegionForState = (state) => regionByState[state] || "Unknown";

const buildStormEvents = (rows, year) => {
  const grouped = new Map();

  rows.forEach((row) => {
    if (!isThunderRelated(row.TYPETEXT)) {
      return;
    }

    const state = (row.STATE || "").trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(state)) {
      return;
    }

    const key = toBucketKey(row.VALID, state);
    if (!grouped.has(key)) {
      grouped.set(key, {
        key,
        startDate: toIsoDate(row.VALID),
        states: new Set([state]),
        counties: new Set(row.COUNTY ? [row.COUNTY] : []),
        wfos: new Set(row.WFO ? [row.WFO] : []),
        regions: new Set([getRegionForState(state)]),
        reportCount: 0,
        lightningReports: 0,
        hailReports: 0,
        windReports: 0,
        floodReports: 0,
        peakRainfallIn: 0,
        maxMag: 0,
        peopleStruck: 0
      });
    }

    const group = grouped.get(key);
    group.reportCount += 1;
    if (row.COUNTY) {
      group.counties.add(row.COUNTY);
    }
    if (row.WFO) {
      group.wfos.add(row.WFO);
    }
    group.states.add(state);
    group.regions.add(getRegionForState(state));

    const type = (row.TYPETEXT || "").toUpperCase();
    const mag = asNumber(row.MAG);

    if (type.includes("LIGHTNING")) {
      group.lightningReports += 1;
    }
    if (type.includes("HAIL")) {
      group.hailReports += 1;
    }
    if (type.includes("TSTM WND") || type.includes("THUNDERSTORM WIND")) {
      group.windReports += 1;
    }
    if (type.includes("FLOOD") || type.includes("RAIN")) {
      group.floodReports += 1;
    }

    if (Number.isFinite(mag)) {
      group.maxMag = Math.max(group.maxMag, mag);
      if (type.includes("FLOOD") || type.includes("RAIN")) {
        group.peakRainfallIn = Math.max(group.peakRainfallIn, mag);
      }
    }

    const rainInRemark = parseRainFromRemark(row.REMARK || "");
    if (Number.isFinite(rainInRemark)) {
      group.peakRainfallIn = Math.max(group.peakRainfallIn, rainInRemark);
    }

    group.peopleStruck += parseStruckFromRemark(row.REMARK || "");
  });

  const events = [...grouped.values()]
    .map((group, index) => {
      const inferredLightning =
        group.lightningReports * 260 + group.windReports * 120 + group.hailReports * 90 + group.reportCount * 25;

      const lightningStrikes = Math.max(0, Math.round(inferredLightning));
      const peakBrightnessLux = Math.min(250000, 110000 + lightningStrikes * 1.7);
      const areaSqMiles = Math.max(400, group.counties.size * 420);
      const stateList = [...group.states].sort();
      const region = [...group.regions][0] || "Unknown";

      const iso = group.startDate || `${year}-01-01`;
      const d = new Date(`${iso}T00:00:00Z`);
      const titleState = stateList[0] || "US";
      const titleMonth = Number.isNaN(d.getTime()) ? "Storm" : monthNames[d.getUTCMonth()];
      const name = `${titleState} ${titleMonth} Thunder Cluster ${String(index + 1).padStart(2, "0")}`;

      return {
        id: `live-${group.key}`,
        name,
        startDate: iso,
        region,
        states: stateList,
        peakRainfallIn: Number(group.peakRainfallIn.toFixed(1)),
        peakBrightnessLux: Math.round(peakBrightnessLux),
        lightningStrikes,
        peopleStruck: group.peopleStruck,
        fatalities: 0,
        areaSqMiles,
        sourceType: "NOAA",
        sourceDetail: "NWS Local Storm Reports via IEM",
        reportCount: group.reportCount
      };
    })
    .sort((a, b) => {
      const scoreA = a.lightningStrikes + a.peakRainfallIn * 1200 + a.areaSqMiles;
      const scoreB = b.lightningStrikes + b.peakRainfallIn * 1200 + b.areaSqMiles;
      return scoreB - scoreA;
    })
    .slice(0, MAX_REAL_STORMS);

  return events;
};

const monthBounds = (year, month) => {
  const start = `${year}-${String(month).padStart(2, "0")}-01T00:00Z`;
  const endDate = new Date(Date.UTC(year, month, 0));
  const day = String(endDate.getUTCDate()).padStart(2, "0");
  const end = `${year}-${String(month).padStart(2, "0")}-${day}T23:59Z`;
  return { start, end };
};

const fetchLsrMonth = async (year, month) => {
  const { start, end } = monthBounds(year, month);
  const url = `https://mesonet.agron.iastate.edu/cgi-bin/request/gis/lsr.py?wfo=ALL&sts=${encodeURIComponent(
    start
  )}&ets=${encodeURIComponent(end)}&fmt=csv&justcsv=1`;

  const response = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/csv"
    },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`IEM LSR request failed (${response.status}) for ${year}-${String(month).padStart(2, "0")}`);
  }

  return response.text();
};

const fetchActiveThunderWarnings = async () => {
  const url = "https://api.weather.gov/alerts/active?event=Severe%20Thunderstorm%20Warning";

  const response = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/geo+json"
    },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store"
  });

  if (!response.ok) {
    return { count: null, updated: null };
  }

  const json = await response.json();
  return {
    count: Array.isArray(json.features) ? json.features.length : 0,
    updated: json.updated || null
  };
};

const blendWithFallback = (liveEvents) => {
  const seenIds = new Set(liveEvents.map((event) => event.id));
  const fallback = STORM_DATA.filter((event) => !seenIds.has(event.id));
  const blended = [...liveEvents, ...fallback].slice(0, 45);
  return blended;
};

const makeFallbackPayload = (year, reason, cacheState) => {
  return {
    storms: STORM_DATA,
    meta: {
      liveSourceConnected: false,
      liveStormCount: 0,
      activeSevereThunderstormWarnings: null,
      activeWarningsUpdatedAt: null,
      coverageYear: year,
      coverageMonths: LIVE_MONTHS,
      cacheState,
      note: reason
    }
  };
};

const buildLivePayload = async (year) => {
  const months = LIVE_MONTHS;
  const monthTexts = [];
  const failedMonths = [];

  for (let i = 0; i < months.length; i += 3) {
    const batch = months.slice(i, i + 3);
    const results = await Promise.all(
      batch.map(async (month) => {
        try {
          const text = await fetchLsrMonth(year, month);
          return { month, text, ok: true };
        } catch {
          return { month, text: null, ok: false };
        }
      })
    );

    results.forEach((result) => {
      if (result.ok && result.text) {
        monthTexts.push(result.text);
      } else {
        failedMonths.push(result.month);
      }
    });
  }

  const rows = monthTexts.flatMap((text) => parseCsv(text));
  if (!rows.length) {
    throw new Error("No live storm rows returned from upstream sources");
  }

  const liveEvents = buildStormEvents(rows, year);
  const activeWarnings = await fetchActiveThunderWarnings();

  return {
    storms: blendWithFallback(liveEvents),
    meta: {
      liveSourceConnected: true,
      liveStormCount: liveEvents.length,
      activeSevereThunderstormWarnings: activeWarnings.count,
      activeWarningsUpdatedAt: activeWarnings.updated,
      coverageYear: year,
      coverageMonths: months,
      cacheState: "fresh",
      note:
        `Live storm reports are from NOAA/NWS Local Storm Reports (via IEM). Metrics like lightning strikes and brightness are modeled when direct observations are unavailable.${failedMonths.length ? ` Missing months: ${failedMonths.join(", ")}.` : ""}`
    }
  };
};

const startBackgroundRefresh = (year) => {
  const cacheKey = String(year);
  const entry = globalCache.get(cacheKey) || {};

  if (entry.refreshPromise) {
    return entry.refreshPromise;
  }

  const refreshPromise = (async () => {
    try {
      const livePayload = await buildLivePayload(year);
      const current = globalCache.get(cacheKey) || {};
      const updated = {
        ...current,
        payload: livePayload,
        cachedAt: Date.now(),
        refreshPromise: null,
        lastRefreshError: null
      };
      globalCache.set(cacheKey, updated);
      return livePayload;
    } catch (error) {
      const message = toErrorMessage(error);
      console.error(`[stats-live] refresh failed for year ${year}: ${message}`);
      const current = globalCache.get(cacheKey) || {};
      const fallback = makeFallbackPayload(
        year,
        `Live data unavailable, using simulated fallback. Reason: ${message}`,
        "error"
      );
      const payloadToKeep = current.payload?.meta?.liveSourceConnected ? current.payload : fallback;
      const updated = {
        ...current,
        payload: payloadToKeep,
        cachedAt: current.cachedAt || Date.now(),
        refreshPromise: null,
        lastRefreshError: message
      };
      globalCache.set(cacheKey, updated);
      return payloadToKeep;
    }
  })();

  globalCache.set(cacheKey, {
    ...entry,
    refreshPromise
  });

  return refreshPromise;
};

export async function refreshStormDataset({ year }) {
  const payload = await startBackgroundRefresh(year);
  return {
    ...payload,
    meta: {
      ...payload.meta,
      cacheState: payload.meta.liveSourceConnected ? "refreshed" : payload.meta.cacheState || "error"
    }
  };
}

export async function getStormDataset({ year }) {
  const now = Date.now();
  const cacheKey = String(year);
  const cached = globalCache.get(cacheKey);

  if (cached?.payload) {
    const ageMs = now - (cached.cachedAt || 0);
    const stale = ageMs > CACHE_TTL_MS;

    if (stale) {
      void startBackgroundRefresh(year);
    }

    return {
      ...cached.payload,
      meta: {
        ...cached.payload.meta,
        cacheState: stale ? "stale" : cached.payload.meta.cacheState || "fresh",
        cachedAt: cached.cachedAt ? new Date(cached.cachedAt).toISOString() : null,
        staleAgeMinutes: Math.max(0, Math.round(ageMs / 60000))
      }
    };
  }

  const warmingPayload = makeFallbackPayload(
    year,
    "Live data cache is warming in the background. Showing simulated fallback data.",
    "warming"
  );

  globalCache.set(cacheKey, {
    payload: warmingPayload,
    cachedAt: now,
    refreshPromise: null,
    lastRefreshError: null
  });

  void startBackgroundRefresh(year);

  return warmingPayload;
}
