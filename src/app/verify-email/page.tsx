import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { VerifyEmailActions } from "@/components/auth/verify-email-actions";
import { getAuthUser } from "@/lib/server/auth";

export const metadata: Metadata = {
  title: "Verify your email",
  description: "Confirm your email address to continue",
};

export default async function VerifyEmailPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }
  if (user.emailVerified) {
    redirect("/dashboard");
  }

  return (
    <AuthPageLayout
      title="Check your email"
      description="We sent a verification link to your inbox. Open it to activate your account."
      footer={
        <p className="w-full text-center text-sm text-muted-foreground">
          Wrong account? Use sign out and sign in with a different email.
        </p>
      }
    >
      <p className="mb-6 rounded-md border border-border bg-muted/40 px-3 py-2 text-center text-sm text-foreground">
        Sent to <span className="font-medium">{user.email}</span>
      </p>
      <VerifyEmailActions />
    </AuthPageLayout>
  );
}
