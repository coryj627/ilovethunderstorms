import StatsDashboard from "@/app/stats/StatsDashboard";
import { Suspense } from "react";

export const metadata = {
  title: "Storm Stats Dashboard | ILoveThunderStorms",
  description: "Interactive dashboard for thunderstorm metrics, tracked events, and filterable storm datasets."
};

export default function StatsPage() {
  return (
    <Suspense fallback={<p>Loading dashboard...</p>}>
      <StatsDashboard />
    </Suspense>
  );
}
