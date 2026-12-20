import { requireVerifiedAllPermissions } from "@/lib/server/auth";

export default async function SamplesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireVerifiedAllPermissions("app:dashboard");
  return children;
}
