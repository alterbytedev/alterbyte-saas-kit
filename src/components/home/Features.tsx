import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { HomeContent } from "@/config/home";
import { FeaturePreview } from "./FeaturePreviews";
import { ItemList, Section, SectionHeading } from "./Section";

/** Every feature, one tab for each area. `keepMounted` keeps all text in the page, for search engines too. */
export function Features({ content }: { content: HomeContent["features"] }) {
  if (content.areas.length === 0) return null;
  return (
    <Section id="features">
      <SectionHeading title={content.title} description={content.text} />
      <Tabs
        orientation="vertical"
        defaultValue={content.areas[0].tab}
        className="mt-8 flex-col gap-8 lg:mt-10 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12"
      >
        <TabsList
          aria-label={content.title}
          className="grid w-full grid-cols-2 gap-1 bg-transparent p-0 sm:grid-cols-4 lg:sticky lg:top-20 lg:grid-cols-1 lg:self-start"
        >
          {content.areas.map(({ tab }) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="h-11 justify-start border-border px-3 text-base shadow-none! data-active:border-transparent data-active:bg-primary-soft data-active:text-primary data-active:hover:text-primary lg:border-transparent"
            >
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>
        {content.areas.map(({ tab, title, text, previews, items }) => (
          <TabsContent key={tab} value={tab} keepMounted className="min-w-0">
            <h3 className="text-xl font-semibold tracking-tight text-balance">{title}</h3>
            <p className="mt-2 max-w-2xl text-base text-pretty text-muted-foreground">{text}</p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {previews.map((name, index) => (
                <FeaturePreview key={name} name={name} className={index > 0 ? "max-md:hidden" : undefined} />
              ))}
            </div>
            <ItemList items={items} className="mt-8" />
          </TabsContent>
        ))}
      </Tabs>
    </Section>
  );
}
