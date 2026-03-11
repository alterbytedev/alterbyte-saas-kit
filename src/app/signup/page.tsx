import Link from "next/link";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/signup-form";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { isSignupEnabled } from "@/lib/server/site-config";

export default async function SignupPage() {
  const signupAllowed = await isSignupEnabled();
  if (!signupAllowed) {
    redirect("/login?error=signup_disabled");
  }
  return (
    <AuthPageLayout
      title="Create an account"
      description="Enter your email and password to get started."
      footer={
        <p className="w-full text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <SignupForm />
    </AuthPageLayout>
  );
}
