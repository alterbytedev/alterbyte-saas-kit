import { Link } from "@/components/ui/link";
import { siteConfig } from "@/config/site";

/** Product mark and name. Change the mark here and it changes everywhere. */
export function Brand({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-w-0 items-center gap-2 rounded-sm text-[0.9375rem] font-semibold tracking-tight"
    >
      <svg
        viewBox="0 0 20 20"
        className="size-5 shrink-0 text-primary"
        aria-hidden="true"
      >
        <rect width="20" height="20" rx="4.5" fill="currentColor" />
        <path
          d="M5.5 14.5 10 5.5l4.5 9M7.3 11.5h5.4"
          fill="none"
          className="stroke-primary-foreground"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="truncate">{siteConfig.name}</span>
    </Link>
  );
}
