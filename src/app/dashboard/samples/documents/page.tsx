import type { Metadata } from "next";
import { requirePageAccess } from "@/lib/server/auth";
import { FileManager } from "./FileManager";

export const metadata: Metadata = { title: "File manager" };

export default async function DocumentsPage() {
  await requirePageAccess("/dashboard/samples/documents");
  return <FileManager />;
}
