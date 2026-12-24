import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** The look of `Prose`, also for the text in an editor. */
export const proseClass = cn(
  "text-base/7 wrap-anywhere [&>*+*]:mt-4",
  "[&_h1]:text-3xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&>*+h2]:mt-10 [&_h3]:font-semibold [&>*+h3]:mt-6 [&_:is(h1,h2,h3)+*]:mt-2",
  "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_small]:text-sm [&_small]:text-muted-foreground",
  "[&_:is(ul,ol)]:space-y-1 [&_:is(ul,ol)]:pl-5 [&_li]:marker:text-muted-foreground [&_ol]:list-decimal [&_ul]:list-disc",
  "[&_dt]:font-semibold [&_dd+dt]:mt-3",
  "[&_blockquote]:border-l-2 [&_blockquote]:border-input [&_blockquote]:pl-4 [&_blockquote_footer]:text-sm [&_blockquote_footer]:text-muted-foreground",
  "[&_img+figcaption]:mt-2 [&_img+figcaption]:text-sm [&_img+figcaption]:text-muted-foreground [&_img]:rounded-lg",
  "[&_mark]:bg-warning/20 [&_mark]:text-foreground [&_hr]:my-8 [&_hr]:border-border"
);

/**
 * Styles plain HTML for reading: headings, paragraphs, lists, quotes, tables,
 * code and figures. For articles, help pages and terms, not for app screens.
 */
export function Prose({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("max-w-[68ch]", proseClass, className)} {...props} />;
}

/** Opening paragraph that sums up the page. */
export function Lead({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-lg/8 text-muted-foreground", className)} {...props} />;
}
