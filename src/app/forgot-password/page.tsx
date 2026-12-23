import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { AuthLink } from "@/components/auth/auth-link";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { isForgotPasswordEnabled } from "@/lib/server/site-config";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a password reset link",
};

export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage() {
  const allowed = await isForgotPasswordEnabled();
  if (!allowed) {
    redirect("/login");
  }

  return (
    <AuthPageLayout
      title="Forgot password"
      description="Enter your email and we will send you a reset link if an account exists."
      footer={
        <p className="w-full text-center text-sm text-muted-foreground">
          <AuthLink href="/login">Back to sign in</AuthLink>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthPageLayout>
  );
}
