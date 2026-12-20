import type { Metadata } from "next";
import { AuthPageLayout } from "@/components/auth/auth-page-layout";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = {
  title: "Forbidden",
  description: "You do not have permission to access this page.",
};

export default function ForbiddenPage() {
  return (
    <AuthPageLayout
      title="You can't open this page"
      description="Your role does not include access to it. If you need it, ask an administrator to change your role."
      footer={
        <ButtonLink href="/dashboard" className="w-full">
          Back to dashboard
        </ButtonLink>
      }
    />
  );
}
