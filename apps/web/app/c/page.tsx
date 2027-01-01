import { Suspense } from "react";
import { CampaignPage } from "@/components/CampaignPage";

export default function Campaign() {
  return (
    <Suspense>
      <CampaignPage />
    </Suspense>
  );
}
