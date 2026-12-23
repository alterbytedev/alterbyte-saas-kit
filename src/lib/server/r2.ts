import "server-only";

import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/config/env";

const accountId = env.R2_ACCOUNT_ID;
const accessKeyId = env.R2_ACCESS_KEY_ID;
const secretAccessKey = env.R2_SECRET_ACCESS_KEY;
const bucketName = env.R2_BUCKET_NAME;

function createR2Client(): S3Client | null {
  if (!accountId || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export const r2Client = createR2Client();
export const r2BucketName = bucketName ?? "";

/**
 * Upload a file to R2. Returns the key on success.
 * Requires R2 credentials to be configured.
 */
export async function putObject(
  key: string,
  body: Buffer | Uint8Array | string,
  contentType?: string
): Promise<string> {
  if (!r2Client || !r2BucketName) {
    throw new Error("R2 is not configured");
  }
  await r2Client.send(
    new PutObjectCommand({
      Bucket: r2BucketName,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  return key;
}

/**
 * Delete a file from R2.
 */
export async function deleteObject(key: string): Promise<void> {
  if (!r2Client || !r2BucketName) {
    throw new Error("R2 is not configured");
  }
  await r2Client.send(
    new DeleteObjectCommand({
      Bucket: r2BucketName,
      Key: key,
    })
  );
}

/** For files that everyone may see, always. Needs R2_PUBLIC_URL and a public bucket. */
export function getPublicUrl(key: string): string {
  if (!env.R2_PUBLIC_URL) throw new Error("R2_PUBLIC_URL is not configured");
  return `${env.R2_PUBLIC_URL.replace(/\/$/, "")}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

/** A link for reading a private file. Expires in 1 hour by default. */
export async function getSignedUrlForKey(
  key: string,
  expiresIn = 3600
): Promise<string> {
  if (!r2Client || !r2BucketName) {
    throw new Error("R2 is not configured");
  }
  const command = new GetObjectCommand({
    Bucket: r2BucketName,
    Key: key,
  });
  return getSignedUrl(r2Client, command, { expiresIn });
}
