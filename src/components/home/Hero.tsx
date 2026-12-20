import { siteConfig } from "@/config/site";
import { ProductPreview } from "./ProductPreview";
import { BandActions, Container } from "./Section";

interface HeroProps {
  signupEnabled?: boolean;
}

export function Hero({ signupEnabled = true }: HeroProps) {
  return (
    <section className="overflow-hidden bg-primary text-primary-foreground">
      <Container className="grid gap-10 pt-14 sm:pt-20 lg:grid-cols-[5fr_6fr] lg:items-center lg:gap-14">
        <div className="lg:pb-20">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
            Build faster.
            <br />
            Ship smarter.
          </h1>
          <p className="mt-5 max-w-md text-base text-pretty text-primary-foreground/85 sm:text-lg">
            {siteConfig.name} gives your product accounts, roles and an admin
            console from the first commit, so your team starts with the part
            only you can build.
          </p>
          <BandActions signupEnabled={signupEnabled} />
        </div>
        <ProductPreview />
      </Container>
    </section>
  );
}
