import { requireAuth } from "@/lib/server/auth";
import { ExternalDataClient } from "@/components/dashboard/ExternalDataClient";

export default async function ExternalDataPage() {
  await requireAuth();

  return <ExternalDataClient />;
}
