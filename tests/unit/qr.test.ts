import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { createQr } from "@/lib/qr";

const draw = (text: string) => createQr(text).map((row) => row.map(Number).join("")).join("\n");

// These codes were read back with a separate reader (jsQR), as were all lengths from 1 to 213.
// A change here needs that check again: a wrong code looks just as good to the eye.
it.each([
  ["HELLO", 21, "c346c75add569873"],
  ["https://pay.northwind.example/INV-2041", 29, "50b36d370bf965c0"],
  ["x".repeat(150), 49, "9782fa7f0642d3e6"],
])("draws the code that a reader understood for %s", (text, size, hash) => {
  expect(createQr(text)).toHaveLength(size);
  expect(createHash("sha256").update(draw(text)).digest("hex").slice(0, 16)).toBe(hash);
});

it("says so when the text is too long", () => {
  expect(createQr("é".repeat(106))).toHaveLength(57);
  expect(() => createQr("é".repeat(107))).toThrow("Too long");
});
