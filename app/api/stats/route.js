import { NextResponse } from "next/server";
import { getStormDataset, refreshStormDataset } from "@/lib/liveStormService";
import { STORM_DATA } from "@/data/stormData";

export const revalidate = 600;

export async function GET(request) {
  const searchParams = request.nextUrl.searchParams;
  const requestedYear = Number(searchParams.get("year"));
  const refresh = searchParams.get("refresh") === "1";
  const currentYear = new Date().getUTCFullYear();
  const earliestYear = 2020;
  const latestYear = Math.max(earliestYear, currentYear - 1);
  const defaultYear = latestYear;

  const year = Number.isFinite(requestedYear) && requestedYear >= earliestYear && requestedYear <= latestYear
    ? requestedYear
    : defaultYear;

  try {
    const payload = refresh ? await refreshStormDataset({ year }) : await getStormDataset({ year });
    const safeMeta = { ...payload.meta };

    if (!safeMeta.liveSourceConnected && typeof safeMeta.note === "string" && safeMeta.note.includes("Reason:")) {
      safeMeta.note = "Live data unavailable, using simulated fallback.";
    }

    return NextResponse.json(
      {
        storms: payload.storms,
        meta: {
          ...safeMeta,
          generatedAt: new Date().toISOString()
        }
      },
      {
        headers: {
          "Cache-Control": "s-maxage=600, stale-while-revalidate=3600"
        }
      }
    );
  } catch {
    return NextResponse.json(
      {
        storms: STORM_DATA,
        meta: {
          liveSourceConnected: false,
          liveStormCount: 0,
          activeSevereThunderstormWarnings: null,
          activeWarningsUpdatedAt: null,
          coverageYear: year,
          coverageMonths: [3, 4, 5, 6, 7, 8, 9, 10, 11],
          cacheState: "error",
          note: "Live data unavailable, using simulated fallback.",
          generatedAt: new Date().toISOString()
        }
      },
      {
        headers: {
          "Cache-Control": "s-maxage=600, stale-while-revalidate=3600"
        }
      }
    );
  }
}
