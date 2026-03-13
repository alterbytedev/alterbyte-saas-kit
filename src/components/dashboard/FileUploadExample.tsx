"use client";

import { useState } from "react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { Upload, FileIcon } from "lucide-react";
import { toast } from "sonner";

/**
 * Example file upload component. Requires R2 to be configured.
 * Add to a dashboard page to demonstrate upload functionality.
 */
export function FileUploadExample() {
  const [file, setFile] = useState<File | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      toast.error("Select a file first");
      return;
    }

    setIsLoading(true);
    setUploadedUrl(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error ?? "Upload failed");
        return;
      }

      setUploadedUrl(json.data.url);
      setFile(null);
      toast.success("File uploaded");
    } catch {
      toast.error("Upload failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>File Upload (R2)</CardTitle>
        <CardDescription>
          Upload images or PDFs. Requires R2 to be configured in .env.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-4">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:py-2 file:text-primary-foreground"
            />
            <Button type="submit" disabled={!file || isLoading}>
              <Upload className="mr-2 size-4" />
              {isLoading ? "Uploading..." : "Upload"}
            </Button>
          </div>
        </form>
        {uploadedUrl && (
          <div className="rounded-lg border border-border p-4">
            <p className="text-sm font-medium mb-2">Uploaded:</p>
            <a
              href={uploadedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <FileIcon className="size-4" />
              {uploadedUrl}
            </a>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
