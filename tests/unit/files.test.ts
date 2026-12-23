// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { parseCsv, toCsv } from "@/lib/csv";
import { formatBytes, getFileKind, isAccepted } from "@/lib/files";

vi.mock("server-only", () => ({}));
import { readUpload, type UploadType } from "@/lib/server/file-check";

describe("files in the browser", () => {
  it("writes sizes the way people read them", () => {
    expect([0, 999, 1000, 1234, 340_000, 999_600, 4_000_000, 2_500_000_000].map(formatBytes)).toEqual([
      "0 B", "999 B", "1 KB", "1.2 KB", "340 KB", "1 MB", "4 MB", "2.5 GB",
    ]);
  });

  it("knows a file by its type, and else by its name", () => {
    expect(getFileKind("a.PDF")).toBe("pdf");
    expect(getFileKind("export.csv", "application/vnd.ms-excel")).toBe("csv");
    expect(getFileKind("photo", "image/png")).toBe("image");
    expect(getFileKind("archive.zip", "application/zip")).toBe("other");
  });

  it("accepts dropped files by the rules of the file input", () => {
    const png = { name: "A.PNG", type: "image/png" };
    expect(isAccepted(png, ".pdf, .png")).toBe(true);
    expect(isAccepted(png, "image/*")).toBe(true);
    expect(isAccepted(png, "application/pdf")).toBe(false);
    expect(isAccepted(png, undefined)).toBe(true);
  });
});

describe("parseCsv", () => {
  it("reads back what toCsv writes", () => {
    const rows = [["Name", "Note"], ["Shrink wrap, 500 mm", 'Size "L"'], ["Two\nlines", ""]];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });

  it("finds the separator, skips empty lines and the mark of Excel", () => {
    expect(parseCsv('\uFEFF"a;b";c\r\n\r\n1,5;2\r\n')).toEqual([["a;b", "c"], ["1,5", "2"]]);
    expect(parseCsv("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
    expect(parseCsv("")).toEqual([]);
  });

  it("stops after the rows that were asked for", () => {
    expect(parseCsv("a\n".repeat(1000), 3)).toHaveLength(3);
  });
});

describe("readUpload", () => {
  const types: UploadType[] = ["application/pdf", "image/png", "text/csv"];
  const send = (content: BlobPart, name: string, type: string, maxSize = 1000) => {
    const body = new FormData();
    body.set("file", new File([content], name, { type }));
    return readUpload(new Request("http://localhost/", { method: "POST", body }), { maxSize, types });
  };

  it("believes the content, not the name or type that was sent", async () => {
    expect(await send("%PDF-1.7 ...", "a.pdf", "text/html")).toMatchObject({ ok: true, type: "application/pdf" });
    for (const name of ["a.png", "a.pdf", "a.html"]) {
      expect(await send("<script>alert(1)</script>", name, "image/png"), name).toMatchObject({ ok: false, status: 415 });
    }
    expect(await send(new Uint8Array([97, 0, 98]), "a.csv", "text/csv")).toMatchObject({ status: 415 });
    expect(await send("a,b\n1,2", "a.csv", "")).toMatchObject({ ok: true, type: "text/csv" });
  });

  it("refuses what is too large, empty or not a file", async () => {
    expect(await send("%PDF-" + "x".repeat(2000), "a.pdf", "")).toMatchObject({ status: 413 });
    expect(await send("", "a.csv", "")).toMatchObject({ status: 400 });
    const text = new Request("http://localhost/", { method: "POST", body: "no form" });
    expect(await readUpload(text, { maxSize: 10, types })).toMatchObject({ status: 400 });
    const huge = new Request("http://localhost/", { method: "POST", body: "x", headers: { "content-length": "99999999" } });
    expect(await readUpload(huge, { maxSize: 10, types })).toMatchObject({ status: 413 });
  });
});
