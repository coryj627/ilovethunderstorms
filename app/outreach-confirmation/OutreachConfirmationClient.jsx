"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

const toSafeSummaryValue = (value, fallback, maxLength = 60) => {
  if (typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return fallback;
  }

  return trimmed.slice(0, maxLength);
};

export default function OutreachConfirmationClient() {
  const searchParams = useSearchParams();
  const firstName = toSafeSummaryValue(searchParams.get("firstName"), "Friend");
  const topic = toSafeSummaryValue(searchParams.get("topic"), "General inquiry", 80);

  return (
    <article className="panel success-panel" aria-describedby="confirmation-note">
      <p className="kicker">Message received (demo mode)</p>
      <h1>Thanks for reaching out</h1>
      <p>
        {firstName}, your outreach request has been submitted in simulation mode. We did not store any personal data.
      </p>

      <h3>What happens next</h3>

      <div className="stack">
        <p>
          <strong>Topic:</strong> {topic}
        </p>
        <p>
          <strong>Next step:</strong> pretend we send you a charming response in 24-48 hours with at least one thunder
          pun.
        </p>
      </div>

      <div className="inline-actions">
        <Link className="button-link primary" href="/outreach">
          Submit another message
        </Link>
        <Link className="button-link secondary" href="/">
          Return home
        </Link>
      </div>
    </article>
  );
}
