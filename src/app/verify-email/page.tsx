import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { VerifyEmailActions } from "@/components/auth/verify-email-actions";
import { getAuthUser } from "@/lib/server/auth";
import { isEmailReady } from "@/lib/server/email";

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
      title={isEmailReady ? "Check your email" : "Your email is not verified yet"}
      description={
        isEmailReady
          ? "We sent a verification link to your inbox. Open it to activate your account."
          : "This site cannot send email yet, so there is no link on its way. Ask an administrator."
      }
      footer={
        <p className="w-full text-center text-sm text-muted-foreground">
          Wrong account? Use sign out and sign in with a different email.
        </p>
      }
    >
      <p className="mb-6 rounded-md border border-border bg-muted/40 px-3 py-2 text-center text-sm text-foreground">
        {isEmailReady ? "Sent to" : "Signed in as"} <span className="font-medium">{user.email}</span>
      </p>
      <VerifyEmailActions />
    </AuthPageLayout>
  );
}
