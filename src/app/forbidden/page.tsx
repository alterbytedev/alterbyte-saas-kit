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
      title="403 — Access Forbidden"
      description="You don't have permission to view this page. Contact your administrator if you believe this is a mistake."
      footer={
        <ButtonLink href="/dashboard" className="w-full">
          Back to Dashboard
        </ButtonLink>
      }
    />
  );
}
