import { requireVerifiedAllPermissions } from "@/lib/server/auth";

export default async function ProtectedExample() {
  await requireVerifiedAllPermissions("protectedpageexample:view");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Example Protected page
        </h1>
        <p className="mt-1 text-muted-foreground">
         you can safely remove it
        </p>
      </div>
    </div>
  );
}
