import { requireRole } from "@/lib/server/auth";
import { Approval1Sample } from "@/components/dashboard/samples/Approval1Sample";

export default async function Approval1SamplePage() {
  const user = await requireRole(["approval1", "admin"]);

  return <Approval1Sample user={user} />;
}
