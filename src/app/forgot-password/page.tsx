import type { Metadata } from "next";
import { Link } from "@/components/ui/link";
import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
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
          <Link
            href="/login"
            className="text-primary underline-offset-4 hover:underline"
          >
            Back to sign in
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthPageLayout>
  );
}
