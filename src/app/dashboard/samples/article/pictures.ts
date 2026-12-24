import { uploadFile } from "@/lib/upload";

/**
 * The sample keeps pictures in the open page (`blob:`). In your app both of these
 * give the address in your storage, see "Text with formatting" in docs/ai/backend.md.
 */
export async function uploadPicture(file: File, options: Parameters<typeof uploadFile>[2]): Promise<string> {
  await uploadFile("/api/samples/upload", file, options);
  return URL.createObjectURL(file);
}

export async function importPicture(address: string, { signal }: { signal?: AbortSignal }): Promise<string> {
  const answer = await fetch("/api/samples/picture", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address }),
    signal,
  });
  if (answer.ok) return URL.createObjectURL(await answer.blob());
  const { error } = (await answer.json().catch(() => ({}))) as { error?: string };
  throw new Error(error ?? "The picture did not come in");
}
