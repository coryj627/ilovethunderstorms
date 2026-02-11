import { Suspense } from "react";
import OutreachConfirmationClient from "@/app/outreach-confirmation/OutreachConfirmationClient";

export const metadata = {
  title: "Outreach Confirmation | ILoveThunderStorms",
  description: "Outreach submission confirmation page for ILoveThunderStorms."
};

export default function OutreachConfirmationPage() {
  return (
    <Suspense fallback={<p>Loading confirmation...</p>}>
      <OutreachConfirmationClient />
    </Suspense>
  );
}
