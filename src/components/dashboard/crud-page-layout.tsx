"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { ArrowLeft } from "lucide-react";

export interface CrudPageLayoutProps {
  title: string;
  backHref: string;
  error?: string | null;
  children: ReactNode;
}

export function CrudPageLayout({
  title,
  backHref,
  error,
  children,
}: CrudPageLayoutProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={backHref}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="size-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-semibold">{title}</h1>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {children}
    </div>
  );
}
