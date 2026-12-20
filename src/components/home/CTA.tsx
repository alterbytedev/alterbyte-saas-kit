import { BandActions, Container } from "./Section";

interface CTAProps {
  signupEnabled?: boolean;
}

export function CTA({ signupEnabled = true }: CTAProps) {
  return (
    <section className="bg-primary text-primary-foreground">
      <Container className="py-12 sm:py-16">
        <h2 className="max-w-xl text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          Run it where you already run your software
        </h2>
        <p className="mt-3 max-w-xl text-base text-pretty text-primary-foreground/85">
          Deploy to Vercel, Render or any Node.js host with a PostgreSQL
          database. Your data stays in your own infrastructure.
        </p>
        <BandActions signupEnabled={signupEnabled} />
      </Container>
    </section>
  );
}
