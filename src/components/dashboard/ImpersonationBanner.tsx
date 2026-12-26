import { StopImpersonatingButton } from "./StopImpersonatingButton";

/** Above every page while a super admin looks at the site as someone else. */
export function ImpersonationBanner({ email }: { email: string }) {
  return (
    <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-100 px-4 py-2 text-amber-950 dark:bg-amber-950 dark:text-amber-100">
      <p>You are looking as {email}. Anything you change is changed for real.</p>
      <StopImpersonatingButton />
    </div>
  );
}
