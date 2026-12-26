import { ArrowLeft, ArrowRight } from "lucide-react";
import { CodeBlock } from "@/components/ui/code";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { HomeContent, HomeTalk } from "@/config/home";
import { cn } from "@/lib/utils";
import { ItemList, Section, SectionHeading } from "./Section";

type Names = Pick<HomeContent["systems"], "app" | "service">;

/** The messages between two systems, from top to bottom, with an arrow in the direction each one goes. */
function Messages({ messages, app, service }: Names & Pick<HomeTalk, "messages">) {
  return (
    <div className="rounded-lg border border-border bg-background">
      <div aria-hidden="true" className="flex justify-between gap-4 border-b border-border px-4 py-3 text-base font-medium">
        <span>{app}</span>
        <span className="text-right">{service}</span>
      </div>
      <ol className="mx-4 space-y-4 border-x-2 border-primary/30 py-5 sm:mx-10">
        {messages.map(({ from, text }) => {
          const fromApp = from === "app";
          const Arrow = fromApp ? ArrowRight : ArrowLeft;
          return (
            <li key={text} className="text-base">
              <p className={cn("px-4", !fromApp && "text-right")}>
                <span className="sr-only">{fromApp ? app : service}: </span>
                {text}
              </p>
              <div aria-hidden="true" className={cn("mt-1 flex items-center text-primary", !fromApp && "flex-row-reverse")}>
                <span className="h-0.5 flex-1 bg-current" />
                <Arrow className={cn("size-5", fromApp ? "-ml-3" : "-mr-3")} />
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** How the app and another system work together: what they say, and the code of both sides. */
export function Systems({ content }: { content: HomeContent["systems"] }) {
  const { title, text, app, service, talks, items } = content;
  if (talks.length === 0) return null;
  return (
    <Section id="systems" className="bg-muted">
      <SectionHeading title={title} description={text} />
      <Tabs defaultValue={talks[0].tab} className="mt-8 gap-6">
        <TabsList aria-label={title} className="h-auto! w-full bg-accent sm:w-fit">
          {talks.map(({ tab }) => (
            <TabsTrigger key={tab} value={tab} className="h-10 px-2 text-base sm:px-4">
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>
        {talks.map((talk) => (
          <TabsContent key={talk.tab} value={talk.tab} keepMounted className="space-y-6">
            <p className="max-w-2xl text-base text-pretty">{talk.text}</p>
            <Messages messages={talk.messages} app={app} service={service} />
            <div className="grid gap-4 lg:grid-cols-2">
              <CodeBlock title={app}>{talk.appCode}</CodeBlock>
              <CodeBlock title={service}>{talk.serviceCode}</CodeBlock>
            </div>
          </TabsContent>
        ))}
      </Tabs>
      <ItemList items={items} className="mt-10 lg:grid-cols-3" />
    </Section>
  );
}
