const NWS_ALERTS_URL =
  "https://api.weather.gov/alerts/active?event=Severe%20Thunderstorm%20Warning&status=actual";
const USER_AGENT = "ilovethunderstorms-demo/1.0 (https://ilovethunderstorms.local)";

export async function getActiveSevereThunderstormCount() {
  try {
    const response = await fetch(NWS_ALERTS_URL, {
      headers: {
        Accept: "application/geo+json",
        "User-Agent": USER_AGENT
      },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(10_000)
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return Array.isArray(data?.features) ? data.features.length : null;
  } catch {
    return null;
  }
}
