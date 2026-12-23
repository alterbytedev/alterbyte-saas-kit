import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { Example } from "../Example";
import { GalleryDemo, UploadDemo, ViewerDemo } from "./FileDemos";

export const metadata: Metadata = { title: "Files" };

export default async function FilesPage() {
  await requirePageAccess("/dashboard/samples/files");

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader title="Files" description="Send files with progress, and show them without leaving the page." />
      <Example
        title="Upload"
        uses="FileUpload"
        description="Each file has its own progress, cancel and retry. Choose a wrong or large file to see the messages."
        className="max-w-xl"
      >
        <UploadDemo />
      </Example>
      <Example title="Viewer" uses="FileViewer" description="PDF, pictures, CSV and text. Anything else gets a download." className="">
        <ViewerDemo />
      </Example>
      <Example title="Pictures" uses="ImageGallery" description="Select one, then use the arrow keys." className="">
        <GalleryDemo />
      </Example>
    </div>
  );
}
