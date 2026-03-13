import { FileUploadExample } from "@/components/dashboard/FileUploadExample";

export const metadata = {
  title: "File Upload",
  description: "Upload files to R2 storage",
};

export default function UploadPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">File Upload</h1>
        <p className="text-muted-foreground mt-1">
          Example file upload using Cloudflare R2. Configure R2_* env vars to enable.
        </p>
      </div>
      <FileUploadExample />
    </div>
  );
}
