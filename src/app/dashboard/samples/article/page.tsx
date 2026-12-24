import type { Metadata } from "next";
import { requirePageAccess } from "@/lib/server/auth";
import { WriteArticle } from "./WriteArticle";

export const metadata: Metadata = { title: "Article" };

export default async function ArticlePage() {
  await requirePageAccess("/dashboard/samples/article");
  return <WriteArticle />;
}
