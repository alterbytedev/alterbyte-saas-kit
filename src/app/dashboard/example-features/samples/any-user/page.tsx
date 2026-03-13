import { requireAuth } from "@/lib/server/auth";
import { AnyUserSample } from "@/components/dashboard/samples/AnyUserSample";

export default async function AnyUserSamplePage() {
  const user = await requireAuth();

  return <AnyUserSample user={user} />;
}
