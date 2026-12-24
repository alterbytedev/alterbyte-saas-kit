import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/signup-form";
import { AuthLink } from "@/components/auth/auth-link";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { isSignupEnabled } from "@/lib/server/site-config";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a new account to get started",
};

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const signupEnabled = await isSignupEnabled();
  return (
    <AuthPageLayout
      title="Create an account"
      description={
        signupEnabled
          ? "Enter your email and password to get started."
          : "Only for people who were invited. Use the email address that got the invitation."
      }
      footer={
        <p className="w-full text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <AuthLink href="/login">Sign in</AuthLink>
        </p>
      }
    >
      <SignupForm />
    </AuthPageLayout>
  );
}
