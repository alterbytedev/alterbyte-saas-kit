import { cookies } from "next/headers";
import { IMPERSONATOR_COOKIE } from "@/lib/server/impersonation";
import { StopImpersonatingButton } from "./StopImpersonatingButton";

/** Above every page while a super admin looks at the site as someone else. Only shown then. */
export async function ImpersonationBanner({ email }: { email: string }) {
  const jar = await cookies();
  if (!jar.has(IMPERSONATOR_COOKIE)) return null;
  return (
    <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-100 px-4 py-2 text-amber-950 dark:bg-amber-950 dark:text-amber-100">
      <p>You are looking as {email}. Anything you change is changed for real.</p>
      <StopImpersonatingButton />
    </div>
  );
}
