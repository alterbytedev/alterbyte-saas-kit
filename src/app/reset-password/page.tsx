import type { Metadata } from "next";
import { Link } from "@/components/ui/link";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Set a new password",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const params = await searchParams;

  if (params.error === "INVALID_TOKEN") {
    return (
      <AuthPageLayout
        title="Reset link invalid"
        description="This password reset link is invalid or has expired."
        footer={
          <p className="w-full text-center text-sm text-muted-foreground">
            <Link
              href="/forgot-password"
              className="text-primary underline-offset-4 hover:underline"
            >
              Request a new link
            </Link>
            {" · "}
            <Link
              href="/login"
              className="text-primary underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        }
      >
        <p className="text-sm text-muted-foreground">
          Request a new reset link to continue.
        </p>
      </AuthPageLayout>
    );
  }

  const token = params.token?.trim();
  if (!token) {
    return (
      <AuthPageLayout
        title="Reset password"
        description="Use the link from your email to set a new password."
        footer={
          <p className="w-full text-center text-sm text-muted-foreground">
            <Link
              href="/forgot-password"
              className="text-primary underline-offset-4 hover:underline"
            >
              Request a reset link
            </Link>
            {" · "}
            <Link
              href="/login"
              className="text-primary underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        }
      >
        <p className="text-sm text-destructive">
          This page needs a valid reset token. Open the link from your email, or
          request a new one.
        </p>
      </AuthPageLayout>
    );
  }

  return (
    <AuthPageLayout
      title="Set a new password"
      description="Choose a strong password you have not used elsewhere."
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
      <ResetPasswordForm token={token} />
    </AuthPageLayout>
  );
}
