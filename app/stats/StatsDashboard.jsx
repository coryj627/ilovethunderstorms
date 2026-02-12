"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { STORM_DATA } from "@/data/stormData";

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

const formatNum = new Intl.NumberFormat("en-US");
const formatOne = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const collator = new Intl.Collator("en", { sensitivity: "base" });

const sortMap = {
  "lightning-desc": { key: "lightningStrikes", direction: "desc" },
  "rain-desc": { key: "peakRainfallIn", direction: "desc" },
  "brightness-desc": { key: "peakBrightnessLux", direction: "desc" },
  "struck-desc": { key: "peopleStruck", direction: "desc" },
  "area-desc": { key: "areaSqMiles", direction: "desc" },
  "date-desc": { key: "startDate", direction: "desc" }
};

const defaultFilters = {
  searchQuery: "",
  region: "all",
  month: "all",
  sourceType: "all",
  sortBy: "lightning-desc",
  rainMin: 0,
  lightningMin: 0
};

const defaultMeta = {
  liveSourceConnected: false,
  liveStormCount: 0,
  activeSevereThunderstormWarnings: null,
  activeWarningsUpdatedAt: null,
  coverageYear: new Date().getUTCFullYear() - 1,
  coverageMonths: [3, 4, 5, 6, 7, 8, 9, 10, 11],
  note: "Loading live data..."
};

const toMonthIndex = (dateString) => new Date(dateString).getMonth();

const toComparableValue = (storm, key) => {
  switch (key) {
    case "name":
      return storm.name ?? "";
    case "startDate":
      return new Date(storm.startDate).getTime();
    case "region":
      return storm.region ?? "";
    case "states":
      return (storm.states || []).join(", ");
    case "sourceType":
      return storm.sourceType ?? "";
    default:
      return storm[key] ?? 0;
  }
};

const compareBy = (a, b, key, direction) => {
  const aValue = toComparableValue(a, key);
  const bValue = toComparableValue(b, key);
  const result =
    typeof aValue === "string" && typeof bValue === "string"
      ? collator.compare(aValue, bValue)
      : Number(aValue) - Number(bValue);

  return direction === "asc" ? result : -result;
};

export default function StatsDashboard() {
  const earliestYear = 2020;
  const currentYear = new Date().getUTCFullYear();
  const latestSelectableYear = Math.max(earliestYear, currentYear - 1);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState(defaultFilters);
  const [activeSort, setActiveSort] = useState(sortMap[defaultFilters.sortBy]);
  const [stormsData, setStormsData] = useState(STORM_DATA);
  const [dataMeta, setDataMeta] = useState(defaultMeta);
  const [loadingLiveData, setLoadingLiveData] = useState(true);
  const requestVersionRef = useRef(0);

  const selectedYear = useMemo(() => {
    const requested = Number(searchParams.get("year"));
    if (Number.isFinite(requested) && requested >= earliestYear && requested <= latestSelectableYear) {
      return requested;
    }
    return latestSelectableYear;
  }, [searchParams, earliestYear, latestSelectableYear]);

  const availableYears = useMemo(() => {
    const years = [];
    for (let year = latestSelectableYear; year >= earliestYear; year -= 1) {
      years.push(year);
    }
    return years;
  }, [earliestYear, latestSelectableYear]);

  const setYearInUrl = (year) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("year", String(year));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const loadLiveData = useCallback(async (yearToLoad, { forceRefresh = false } = {}) => {
    const requestVersion = requestVersionRef.current + 1;
    requestVersionRef.current = requestVersion;
    setLoadingLiveData(true);

    try {
      const response = await fetch(`/api/stats?year=${yearToLoad}${forceRefresh ? "&refresh=1" : ""}`, {
        headers: {
          Accept: "application/json"
        }
      });

      if (!response.ok) {
        throw new Error(`API responded ${response.status}`);
      }

      const payload = await response.json();
      if (requestVersion !== requestVersionRef.current) {
        return;
      }

      if (Array.isArray(payload.storms) && payload.storms.length) {
        setStormsData(payload.storms);
      } else {
        setStormsData(STORM_DATA);
      }

      setDataMeta(payload.meta || defaultMeta);
    } catch (error) {
      if (requestVersion !== requestVersionRef.current) {
        return;
      }

      setStormsData(STORM_DATA);
      setDataMeta({
        ...defaultMeta,
        coverageYear: yearToLoad,
        note: `Live data unavailable, using simulated fallback. Reason: ${error.message}`
      });
    } finally {
      if (requestVersion === requestVersionRef.current) {
        setLoadingLiveData(false);
      }
    }
  }, []);

  useEffect(() => {
    loadLiveData(selectedYear);
  }, [loadLiveData, selectedYear]);

  const regions = useMemo(
    () => [...new Set(stormsData.map((storm) => storm.region))].sort((a, b) => collator.compare(a, b)),
    [stormsData]
  );

  const months = useMemo(
    () => [...new Set(stormsData.map((storm) => toMonthIndex(storm.startDate)))].sort((a, b) => a - b),
    [stormsData]
  );

  const filteredStorms = useMemo(() => {
    const query = filters.searchQuery.trim().toLowerCase();

    return stormsData
      .filter((storm) => {
        if (query) {
          const searchable = `${storm.name} ${(storm.states || []).join(" ")}`.toLowerCase();
          if (!searchable.includes(query)) {
            return false;
          }
        }

        if (filters.region !== "all" && storm.region !== filters.region) {
          return false;
        }

        if (filters.month !== "all" && toMonthIndex(storm.startDate) !== Number(filters.month)) {
          return false;
        }

        if (filters.sourceType !== "all" && storm.sourceType !== filters.sourceType) {
          return false;
        }

        if ((storm.peakRainfallIn ?? 0) < Number(filters.rainMin)) {
          return false;
        }

        if ((storm.lightningStrikes ?? 0) < Number(filters.lightningMin)) {
          return false;
        }

        return true;
      })
      .sort((a, b) => compareBy(a, b, activeSort.key, activeSort.direction));
  }, [filters, activeSort, stormsData]);

  const totals = useMemo(() => {
    return filteredStorms.reduce(
      (acc, storm) => {
        acc.rain += storm.peakRainfallIn ?? 0;
        acc.lightning += storm.lightningStrikes ?? 0;
        acc.struck += storm.peopleStruck ?? 0;
        return acc;
      },
      { rain: 0, lightning: 0, struck: 0 }
    );
  }, [filteredStorms]);

  const monthlyTotals = useMemo(() => {
    const values = new Array(12).fill(0);

    filteredStorms.forEach((storm) => {
      values[toMonthIndex(storm.startDate)] += storm.lightningStrikes ?? 0;
    });

    return values;
  }, [filteredStorms]);

  const maxMonthly = Math.max(...monthlyTotals, 1);
  const maxRain = Math.max(...filteredStorms.map((storm) => storm.peakRainfallIn ?? 0), 1);
  const maxBrightness = Math.max(...filteredStorms.map((storm) => storm.peakBrightnessLux ?? 0), 1);

  const onFilterChange = (event) => {
    const { name, value } = event.target;
    if (!(name in defaultFilters)) {
      return;
    }

    setFilters((prev) => {
      const next = { ...prev, [name]: value };

      if (name === "sortBy") {
        setActiveSort(sortMap[value]);
      }

      return next;
    });
  };

  const resetFilters = () => {
    setFilters(defaultFilters);
    setActiveSort(sortMap[defaultFilters.sortBy]);
  };

  const onTableSort = (key) => {
    setActiveSort((prev) => {
      if (prev.key === key) {
        return { ...prev, direction: prev.direction === "asc" ? "desc" : "asc" };
      }

      const direction = ["name", "startDate", "region", "states", "sourceType"].includes(key) ? "asc" : "desc";
      return { key, direction };
    });
  };

  const ariaSort = (key) => {
    if (activeSort.key !== key) {
      return "none";
    }

    return activeSort.direction === "asc" ? "ascending" : "descending";
  };

  const width = 620;
  const height = 300;
  const barMargin = { top: 24, right: 16, bottom: 54, left: 64 };
  const barInnerWidth = width - barMargin.left - barMargin.right;
  const barInnerHeight = height - barMargin.top - barMargin.bottom;
  const barStep = barInnerWidth / 12;
  const barWidth = barStep * 0.62;

  const scatterMargin = { top: 20, right: 20, bottom: 50, left: 76 };
  const scatterInnerWidth = width - scatterMargin.left - scatterMargin.right;
  const scatterInnerHeight = height - scatterMargin.top - scatterMargin.bottom;

  return (
    <>
      <header className="page-intro">
        <p className="kicker">Data playground</p>
        <h1>Thunderstorm stats dashboard</h1>
        <p>
          Live NOAA/NWS storm reports are blended with simulated fallback data so your dashboard has real signals when
          available and stable test coverage at all times.
        </p>
      </header>

      <section className="section">
        <div className="callout" aria-live="polite">
          <strong>{dataMeta.liveSourceConnected ? "Live data connected." : "Fallback mode active."}</strong>{" "}
          {dataMeta.note} Coverage year: {dataMeta.coverageYear}. Coverage months:{" "}
          {(dataMeta.coverageMonths || []).map((month) => monthNames[month - 1]?.slice(0, 3)).join(", ")}. Live storms
          imported: {dataMeta.liveStormCount}. Active severe thunderstorm warnings now:{" "}
          {dataMeta.activeSevereThunderstormWarnings ?? "n/a"}.
          <div className="inline-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => loadLiveData(selectedYear, { forceRefresh: true })}
              disabled={loadingLiveData}
            >
              {loadingLiveData ? "Refreshing..." : "Refresh live data"}
            </button>
          </div>
        </div>
      </section>

      <section className="panel card" aria-labelledby="filters-title">
        <h2 id="filters-title">Filters and controls</h2>
        <form className="filters" aria-describedby="filter-help" onChange={onFilterChange}>
          <div className="field">
            <label htmlFor="coverageYear">Coverage year</label>
            <select
              id="coverageYear"
              name="coverageYear"
              value={selectedYear}
              onChange={(event) => setYearInUrl(Number(event.target.value))}
              aria-describedby="coverageYearHint"
            >
              {availableYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            <p id="coverageYearHint" className="hint">
              Available range is 2020 through {latestSelectableYear} based on currently accessible upstream data.
            </p>
          </div>

          <div className="field">
            <label htmlFor="searchQuery">Search by storm name or state</label>
            <input
              id="searchQuery"
              name="searchQuery"
              type="search"
              value={filters.searchQuery}
              onChange={onFilterChange}
              placeholder="e.g., TX, Cluster"
            />
          </div>

          <div className="field">
            <label htmlFor="region">Region</label>
            <select id="region" name="region" value={filters.region} onChange={onFilterChange}>
              <option value="all">All regions</option>
              {regions.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="month">Month</label>
            <select id="month" name="month" value={filters.month} onChange={onFilterChange}>
              <option value="all">All months</option>
              {months.map((month) => (
                <option key={month} value={month}>
                  {monthNames[month]}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="sourceType">Data source</label>
            <select id="sourceType" name="sourceType" value={filters.sourceType} onChange={onFilterChange}>
              <option value="all">All sources</option>
              <option value="NOAA">NOAA / NWS live</option>
              <option value="Simulated">Simulated fallback</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="sortBy">Sort by</label>
            <select id="sortBy" name="sortBy" value={filters.sortBy} onChange={onFilterChange}>
              <option value="lightning-desc">Lightning strikes (high to low)</option>
              <option value="rain-desc">Peak rainfall (high to low)</option>
              <option value="brightness-desc">Peak brightness (high to low)</option>
              <option value="struck-desc">People struck (high to low)</option>
              <option value="area-desc">Impact area (high to low)</option>
              <option value="date-desc">Latest date first</option>
            </select>
          </div>

          <div className="field field-wide">
            <label htmlFor="rainMin">Minimum peak rainfall (inches): {filters.rainMin}</label>
            <input
              id="rainMin"
              name="rainMin"
              type="range"
              min="0"
              max="12"
              step="0.5"
              value={filters.rainMin}
              onChange={onFilterChange}
            />
          </div>

          <div className="field">
            <label htmlFor="lightningMin">
              Minimum lightning strikes: {formatNum.format(Number(filters.lightningMin))}
            </label>
            <input
              id="lightningMin"
              name="lightningMin"
              type="range"
              min="0"
              max="55000"
              step="500"
              value={filters.lightningMin}
              onChange={onFilterChange}
            />
          </div>

          <div className="field">
            <button type="button" className="secondary" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
        </form>
        <p id="filter-help" className="hint">
          All dashboard values, charts, and the storms table below update immediately based on your selected filters.
        </p>
      </section>

      <section className="section" aria-labelledby="kpi-title">
        <div className="section-head">
          <h2 id="kpi-title">Key indicators</h2>
          <span className="badge" aria-live="polite">
            {formatNum.format(filteredStorms.length)} {filteredStorms.length === 1 ? "storm" : "storms"}
          </span>
        </div>

        <div className="grid grid-4">
          <article className="card metric-card">
            <p className="metric-label">Total storms</p>
            <p className="metric-value">{formatNum.format(filteredStorms.length)}</p>
          </article>

          <article className="card metric-card">
            <p className="metric-label">Avg. peak rainfall</p>
            <p className="metric-value">
              {filteredStorms.length ? formatOne.format(totals.rain / filteredStorms.length) : "0.0"} in
            </p>
          </article>

          <article className="card metric-card">
            <p className="metric-label">Total lightning strikes</p>
            <p className="metric-value">{formatNum.format(totals.lightning)}</p>
          </article>

          <article className="card metric-card">
            <p className="metric-label">People struck by lightning</p>
            <p className="metric-value">{formatNum.format(totals.struck)}</p>
          </article>
        </div>
      </section>

      <section className="stats-layout section" aria-label="Data visualizations">
        <article className="panel chart-wrap">
          <h2>Monthly lightning volume</h2>
          <svg viewBox="0 0 620 300" role="img" aria-labelledby="lightningChartTitle lightningChartDesc">
            <title id="lightningChartTitle">Bar chart of monthly lightning strike counts</title>
            <desc id="lightningChartDesc">
              Compares total lightning strikes by month for currently filtered storms.
            </desc>

            <line
              x1={barMargin.left}
              y1={height - barMargin.bottom}
              x2={width - barMargin.right}
              y2={height - barMargin.bottom}
              stroke="currentColor"
              strokeOpacity="0.65"
            />
            <line
              x1={barMargin.left}
              y1={barMargin.top}
              x2={barMargin.left}
              y2={height - barMargin.bottom}
              stroke="currentColor"
              strokeOpacity="0.65"
            />

            {monthlyTotals.map((value, monthIndex) => {
              const x = barMargin.left + monthIndex * barStep + (barStep - barWidth) / 2;
              const barHeight = (value / maxMonthly) * barInnerHeight;
              const y = height - barMargin.bottom - barHeight;

              return (
                <g key={monthNames[monthIndex]}>
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    fill={monthIndex % 2 === 0 ? "#3f76ff" : "#66a3ff"}
                    rx="6"
                  >
                    <title>{`${monthNames[monthIndex]}: ${formatNum.format(value)} strikes`}</title>
                  </rect>
                  <text
                    x={x + barWidth / 2}
                    y={height - barMargin.bottom + 18}
                    textAnchor="middle"
                    fontSize="11"
                    fill="currentColor"
                  >
                    {monthNames[monthIndex].slice(0, 3)}
                  </text>
                </g>
              );
            })}

            {[0, 1, 2, 3, 4].map((tick) => {
              const value = (maxMonthly / 4) * tick;
              const y = height - barMargin.bottom - (barInnerHeight * tick) / 4;

              return (
                <g key={`tick-${tick}`}>
                  <line
                    x1={barMargin.left}
                    y1={y}
                    x2={width - barMargin.right}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={tick === 0 ? "0.25" : "0.18"}
                    strokeDasharray={tick === 0 ? "none" : "4 6"}
                  />
                  <text x={barMargin.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="currentColor">
                    {formatNum.format(Math.round(value))}
                  </text>
                </g>
              );
            })}
          </svg>
          <p className="chart-caption">Bars represent total lightning strikes for storms in each month.</p>
        </article>

        <article className="panel chart-wrap">
          <h2>Rainfall versus brightness</h2>
          <svg viewBox="0 0 620 300" role="img" aria-labelledby="scatterChartTitle scatterChartDesc">
            <title id="scatterChartTitle">Scatter chart of rainfall and brightness</title>
            <desc id="scatterChartDesc">
              Each point is one storm, comparing peak rainfall to measured brightness in lux.
            </desc>

            <line
              x1={scatterMargin.left}
              y1={height - scatterMargin.bottom}
              x2={width - scatterMargin.right}
              y2={height - scatterMargin.bottom}
              stroke="currentColor"
              strokeOpacity="0.65"
            />
            <line
              x1={scatterMargin.left}
              y1={scatterMargin.top}
              x2={scatterMargin.left}
              y2={height - scatterMargin.bottom}
              stroke="currentColor"
              strokeOpacity="0.65"
            />

            <text x={width / 2} y={height - 10} textAnchor="middle" fontSize="12" fill="currentColor">
              Peak rainfall (inches)
            </text>
            <text
              x={scatterMargin.left / 2}
              y={height / 2}
              transform={`rotate(-90 ${scatterMargin.left / 2} ${height / 2})`}
              textAnchor="middle"
              fontSize="12"
              fill="currentColor"
            >
              Peak brightness (lux)
            </text>

            {filteredStorms.map((storm) => {
              const x = scatterMargin.left + ((storm.peakRainfallIn ?? 0) / maxRain) * scatterInnerWidth;
              const y =
                height - scatterMargin.bottom - ((storm.peakBrightnessLux ?? 0) / maxBrightness) * scatterInnerHeight;
              const radius = 4 + Math.min((storm.peopleStruck ?? 0) / 4, 10);

              return (
                <circle
                  key={storm.id}
                  cx={x}
                  cy={y}
                  r={radius}
                  fill={storm.sourceType === "NOAA" ? "#375eea" : "#4db4c8"}
                  fillOpacity="0.82"
                  stroke="#ffffff"
                  strokeWidth="1.2"
                >
                  <title>{`${storm.name}: ${storm.peakRainfallIn ?? 0} in rain, ${formatNum.format(
                    storm.peakBrightnessLux ?? 0
                  )} lux, ${storm.peopleStruck ?? 0} struck`}</title>
                </circle>
              );
            })}
          </svg>
          <p className="chart-caption">Dot size indicates how many people were struck during that event.</p>
        </article>
      </section>

      <section className="section" aria-labelledby="table-title">
        <div className="section-head">
          <h2 id="table-title">Largest tracked storms in the U.S. ({dataMeta.coverageYear})</h2>
          <span className="badge">live + fallback dataset</span>
        </div>

        <div className="table-wrap" tabIndex="0">
          <table>
            <caption>Filterable storm events from NOAA/NWS reports with fallback simulated scenarios</caption>
            <thead>
              <tr>
                <th scope="col" aria-sort={ariaSort("name")}>
                  <button type="button" onClick={() => onTableSort("name")}>
                    Storm
                  </button>
                </th>
                <th scope="col" aria-sort={ariaSort("startDate")}>
                  <button type="button" onClick={() => onTableSort("startDate")}>
                    Start date
                  </button>
                </th>
                <th scope="col" aria-sort={ariaSort("region")}>
                  <button type="button" onClick={() => onTableSort("region")}>
                    Region
                  </button>
                </th>
                <th scope="col" aria-sort={ariaSort("states")}>
                  <button type="button" onClick={() => onTableSort("states")}>
                    States
                  </button>
                </th>
                <th scope="col" aria-sort={ariaSort("peakRainfallIn")}>
                  <button type="button" onClick={() => onTableSort("peakRainfallIn")}>
                    Peak rainfall (in)
                  </button>
                </th>
                <th scope="col" aria-sort={ariaSort("peakBrightnessLux")}>
                  <button type="button" onClick={() => onTableSort("peakBrightnessLux")}>
                    Peak brightness (lux)
                  </button>
                </th>
                <th scope="col" aria-sort={ariaSort("lightningStrikes")}>
                  <button type="button" onClick={() => onTableSort("lightningStrikes")}>
                    Lightning strikes
                  </button>
                </th>
                <th scope="col" aria-sort={ariaSort("peopleStruck")}>
                  <button type="button" onClick={() => onTableSort("peopleStruck")}>
                    People struck
                  </button>
                </th>
                <th scope="col" aria-sort={ariaSort("areaSqMiles")}>
                  <button type="button" onClick={() => onTableSort("areaSqMiles")}>
                    Impact area (sq mi)
                  </button>
                </th>
                <th scope="col" aria-sort={ariaSort("sourceType")}>
                  <button type="button" onClick={() => onTableSort("sourceType")}>
                    Source
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredStorms.length ? (
                filteredStorms.map((storm) => (
                  <tr key={storm.id}>
                    <td>{storm.name}</td>
                    <td>{storm.startDate}</td>
                    <td>{storm.region}</td>
                    <td>{(storm.states || []).join(", ")}</td>
                    <td>{formatOne.format(storm.peakRainfallIn ?? 0)}</td>
                    <td>{formatNum.format(storm.peakBrightnessLux ?? 0)}</td>
                    <td>{formatNum.format(storm.lightningStrikes ?? 0)}</td>
                    <td>{formatNum.format(storm.peopleStruck ?? 0)}</td>
                    <td>{formatNum.format(storm.areaSqMiles ?? 0)}</td>
                    <td>{storm.sourceType}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="10">No storms match your filters. Try reducing rainfall or lightning thresholds.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
