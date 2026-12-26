import { SSO_PATH } from "@/config/auth-paths";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";

/** Goes to the other website. A plain link: `Link` would open it ahead of time, and that starts a sign-in. */
export function SsoButton({ name, callbackUrl }: { name: string; callbackUrl?: string }) {
  const query = callbackUrl ? `?${new URLSearchParams({ to: callbackUrl })}` : "";
  return (
    <a href={`${SSO_PATH}${query}`} className={cn(buttonVariants({ variant: "outline" }), "mb-4 w-full")}>
      Continue with {name}
    </a>
  );
}
