import type { Metadata } from "next";
import { Link } from "@/components/ui/link";
import { LoginForm } from "@/components/auth/login-form";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { isForgotPasswordEnabled, isSignupEnabled } from "@/lib/server/site-config";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your account",
};

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; reset?: string; callbackUrl?: string }>;
}) {
  const signupEnabled = await isSignupEnabled();
  const forgotPasswordEnabled = await isForgotPasswordEnabled();
  const params = await searchParams;

  return (
    <AuthPageLayout
      title="Sign in"
      description="Enter your credentials to access your account."
      footer={
        <p className="w-full text-center text-sm text-muted-foreground">
          {signupEnabled ? (
            <>
              Don&apos;t have an account?{" "}
              <Link href="/signup" className="text-primary underline-offset-4 hover:underline">
                Sign up
              </Link>
            </>
          ) : (
            "Contact an administrator to create an account."
          )}
        </p>
      }
    >
      {params.error === "signup_disabled" && (
        <p className="mb-4 text-center text-sm text-muted-foreground">
          Signup is currently disabled. Contact an administrator for access.
        </p>
      )}
      {params.reset === "success" && (
        <p className="mb-4 text-center text-sm text-muted-foreground">
          Your password was updated. You can sign in below.
        </p>
      )}
      <LoginForm showForgotPassword={forgotPasswordEnabled} callbackUrl={params.callbackUrl} />
    </AuthPageLayout>
  );
}
