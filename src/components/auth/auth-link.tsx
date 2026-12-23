import type { ReactNode } from "react";
import { Link } from "@/components/ui/link";

/** Link in the text of the sign-in, sign-up and password pages. */
export function AuthLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-primary underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}
