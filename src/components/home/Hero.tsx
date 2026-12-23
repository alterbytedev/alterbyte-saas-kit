import type { HomeContent } from "@/config/home";
import { ProductPreview } from "./ProductPreview";
import { BandActions, Container } from "./Section";

export function Hero({ content, signupEnabled }: { content: HomeContent["hero"]; signupEnabled: boolean }) {
  return (
    <section className="overflow-hidden bg-primary text-primary-foreground">
      <Container className="pt-12 sm:pt-16 lg:pt-20">
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[7fr_5fr] lg:items-end">
          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
            {content.title}
          </h1>
          <div>
            <p className="mb-6 max-w-md text-base text-pretty text-primary-foreground/85 sm:text-lg">
              {content.text}
            </p>
            <BandActions actions={content.actions} signupEnabled={signupEnabled} />
          </div>
        </div>
        <ProductPreview />
      </Container>
    </section>
  );
}
