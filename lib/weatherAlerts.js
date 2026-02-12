const NWS_ALERTS_URL =
  "https://api.weather.gov/alerts/active?event=Severe%20Thunderstorm%20Warning&status=actual";

export async function getActiveSevereThunderstormCount() {
  try {
    const response = await fetch(NWS_ALERTS_URL, {
      headers: { Accept: "application/geo+json" },
      next: { revalidate: 300 }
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
