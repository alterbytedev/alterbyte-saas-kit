import { NextRequest, NextResponse } from "next/server";
import { putObject, getSignedUrlForKey } from "@/lib/server/r2";
import { withAuthAndRateLimit } from "@/lib/server/api-helpers";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

/**
 * POST /api/upload - Upload a file to R2.
 * Requires multipart/form-data with a "file" field.
 * Returns { data: { key, url } } on success.
 */
export const POST = withAuthAndRateLimit(async (request: NextRequest) => {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File too large (max 5MB)" },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Allowed: JPEG, PNG, WebP, PDF" },
        { status: 400 }
      );
    }

    const key = `uploads/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    await putObject(key, buffer, file.type);
    const url = await getSignedUrlForKey(key);

    return NextResponse.json({
      data: { key, url },
    });
  } catch (e) {
    if (e instanceof Error && e.message === "R2 is not configured") {
      return NextResponse.json(
        { error: "File upload is not configured" },
        { status: 503 }
      );
    }
    console.error("Upload error:", e);
    return NextResponse.json(
      { error: "Failed to upload file" },
      { status: 500 }
    );
  }
});
