import { Brand } from "@/components/layout/Brand";

interface AuthPageLayoutProps {
  title: string;
  description: string;
  children?: React.ReactNode;
  footer: React.ReactNode;
}

/** Page frame for sign-in, sign-up, password and "no access" pages. */
export function AuthPageLayout({
  title,
  description,
  children,
  footer,
}: AuthPageLayoutProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-muted px-4 py-10">
      <div className="w-full max-w-sm">
        <Brand href="/home" />
        <div className="mt-4 rounded-lg border border-border bg-card p-5 sm:p-6">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-pretty text-muted-foreground">{description}</p>
          {children && <div className="mt-5">{children}</div>}
          <div className="mt-5">{footer}</div>
        </div>
      </div>
    </main>
  );
}
