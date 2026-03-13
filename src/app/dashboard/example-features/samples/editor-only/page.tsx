import { requireRole } from "@/lib/server/auth";
import { EditorOnlySample } from "@/components/dashboard/samples/EditorOnlySample";

export default async function EditorOnlySamplePage() {
  const user = await requireRole(["editor", "admin"]);

  return <EditorOnlySample user={user} />;
}
