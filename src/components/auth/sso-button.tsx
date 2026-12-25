import { SSO_PATH } from "@/config/auth-paths";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";

/** Goes to the other website. A plain link: `Link` would open it ahead of time, and that starts a sign-in. */
export function SsoButton({ name, callbackUrl }: { name: string; callbackUrl?: string }) {
  const query = callbackUrl ? `?${new URLSearchParams({ to: callbackUrl })}` : "";
  return (
    <div className="mb-4 space-y-4">
      <a href={`${SSO_PATH}${query}`} className={cn(buttonVariants({ variant: "outline" }), "w-full")}>Continue with {name}</a>
      <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or with your password</p>
    </div>
  );
}
