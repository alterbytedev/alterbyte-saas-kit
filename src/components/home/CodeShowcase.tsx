export function CodeShowcase() {
  return (
    <section className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16 lg:items-center">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
              From schema to UI in minutes
            </h2>
            <p className="mt-4 text-muted-foreground">
              Define your model in Prisma, generate validation with Zod, and get
              full CRUD with React Hook Form. Type-safe end to end.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <span className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground">
                Prisma
              </span>
              <span className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground">
                Zod
              </span>
              <span className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground">
                React Hook Form
              </span>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-xl border border-border bg-[#0d1117]">
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
              <div className="size-2 rounded-full bg-[#ff5f56]" />
              <div className="size-2 rounded-full bg-[#ffbd2e]" />
              <div className="size-2 rounded-full bg-[#27ca40]" />
              <span className="ml-4 text-xs text-white/50">
                prisma/schema.prisma
              </span>
            </div>
            <pre className="overflow-x-auto p-4 text-sm">
              <code className="text-[#e6edf3]">
                <span className="text-[#7ee787]">model</span>{" "}
                <span className="text-[#d2a8ff]">Customer</span>{" "}
                <span className="text-[#7ee787]">{"{"}</span>
                {"\n"}
                {"  "}
                <span className="text-[#79c0ff]">id</span>{" "}
                <span className="text-[#7ee787]">String</span>{" "}
                <span className="text-[#7ee787]">@id</span>{" "}
                <span className="text-[#7ee787]">@default</span>
                <span className="text-[#ff7b72]">(cuid())</span>
                {"\n"}
                {"  "}
                <span className="text-[#79c0ff]">name</span>{" "}
                <span className="text-[#7ee787]">String</span>
                {"\n"}
                {"  "}
                <span className="text-[#79c0ff]">email</span>{" "}
                <span className="text-[#7ee787]">String</span>{" "}
                <span className="text-[#7ee787]">@unique</span>
                {"\n"}
                {"  "}
                <span className="text-[#79c0ff]">createdAt</span>{" "}
                <span className="text-[#7ee787]">DateTime</span>{" "}
                <span className="text-[#7ee787]">@default</span>
                <span className="text-[#ff7b72]">(now())</span>
                {"\n"}
                <span className="text-[#7ee787]">{"}"}</span>
              </code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
