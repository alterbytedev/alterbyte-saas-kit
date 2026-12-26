import type { Metadata } from "next";
import { TwoFactorForm } from "@/components/auth/two-factor-form";
import { AuthLink } from "@/components/auth/auth-link";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";

export const metadata: Metadata = { title: "Second step", description: "Check your sign-in" };

export const dynamic = "force-dynamic";

export default async function TwoFactorPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const params = await searchParams;
  return (
    <AuthPageLayout
      title="Second step"
      description="Enter the code from your authenticator app. You can also use one of your backup codes."
      footer={
        <p className="w-full text-center text-sm text-muted-foreground">
          <AuthLink href="/login">Back to sign in</AuthLink>
        </p>
      }
    >
      <TwoFactorForm callbackUrl={params.callbackUrl} />
    </AuthPageLayout>
  );
}
