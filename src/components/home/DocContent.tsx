import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { InlineCode } from "@/components/ui/code";
import { Prose } from "@/components/ui/prose";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

/** A Markdown file from `docs` as a page. `Prose` styles the text; only what it leaves out is here. */
export function DocContent({ content }: { content: string }) {
  return (
    <Prose className="max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Code in a block has a language or several lines. Everything else is inside a sentence.
          code: ({ children, className }) =>
            className || String(children).includes("\n") ? <code>{children}</code> : <InlineCode>{children}</InlineCode>,
          pre: ({ children }) => (
            <pre tabIndex={0} className="overflow-x-auto rounded-lg bg-code p-4 font-mono text-xs text-code-foreground sm:text-sm">
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="overflow-hidden rounded-lg border border-border">
              <Table>{children}</Table>
            </div>
          ),
          thead: ({ children }) => <TableHeader>{children}</TableHeader>,
          tbody: ({ children }) => <TableBody>{children}</TableBody>,
          tr: ({ children }) => <TableRow>{children}</TableRow>,
          th: ({ children }) => <TableHead>{children}</TableHead>,
          td: ({ children }) => <TableCell className="h-auto py-2 align-top whitespace-normal">{children}</TableCell>,
          a: ({ href, children }) =>
            // Links to other files work in the repository, not on this page.
            href?.startsWith(".") ? (
              <span className="font-medium">{children}</span>
            ) : (
              <a href={href} {...(href?.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
                {children}
              </a>
            ),
        }}
      >
        {content}
      </ReactMarkdown>
    </Prose>
  );
}
