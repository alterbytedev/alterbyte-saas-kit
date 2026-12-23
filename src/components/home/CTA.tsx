import type { HomeContent } from "@/config/home";
import { BandActions, Container } from "./Section";

export function CTA({ content, signupEnabled }: { content: HomeContent["closing"]; signupEnabled: boolean }) {
  return (
    <section className="bg-primary text-primary-foreground">
      <Container className="flex flex-col gap-8 py-12 sm:py-16 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="max-w-xl text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{content.title}</h2>
          <p className="mt-3 max-w-xl text-base text-pretty text-primary-foreground/85">{content.text}</p>
        </div>
        <BandActions actions={content.actions} signupEnabled={signupEnabled} />
      </Container>
    </section>
  );
}
