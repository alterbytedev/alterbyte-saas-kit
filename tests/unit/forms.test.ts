import { describe, expect, it } from "vitest";
import { z } from "zod";
import { fieldError, parseForm } from "@/lib/forms";
import { changePasswordSchema, signupSchema } from "@/lib/validation/user";

function form(fields: [string, string | File][]): FormData {
  const data = new FormData();
  fields.forEach(([name, value]) => data.append(name, value));
  return data;
}

describe("parseForm", () => {
  it("converts what a form can only send as text", () => {
    const schema = z.object({
      amount: z.number(),
      due: z.date().optional(),
      active: z.boolean(),
      hidden: z.boolean(),
      tags: z.array(z.string()),
      sizes: z.array(z.number()),
    });
    const result = parseForm(
      schema,
      form([["amount", "12.5"], ["due", "2026-12-20"], ["active", "on"], ["tags", "a"], ["tags", "b"], ["sizes", "3"]])
    );
    expect(result).toEqual({
      success: true,
      data: { amount: 12.5, due: new Date("2026-12-20"), active: true, hidden: false, tags: ["a", "b"], sizes: [3] },
    });
  });

  it("treats an empty optional field as not filled in, and an empty number never as 0", () => {
    const schema = z.object({ website: z.url().optional(), role: z.string().default("standard"), amount: z.number("Enter an amount") });
    const result = parseForm(schema, form([["website", ""], ["role", ""], ["amount", ""]]));
    expect(result).toMatchObject({ success: false, fieldErrors: { amount: "Enter an amount" } });
    expect(parseForm(schema, form([["website", ""], ["role", ""], ["amount", "1"]]))).toEqual({
      success: true,
      data: { website: undefined, role: "standard", amount: 1 },
    });
  });

  it("gives the first message of every wrong field", () => {
    const result = parseForm(signupSchema, form([["email", "nope"], ["password", "short"]]));
    expect(result).toEqual({
      success: false,
      error: "Enter a valid email address",
      fieldErrors: { email: "Enter a valid email address", password: "Use at least 8 characters" },
    });
  });

  it("works with rules about two fields", () => {
    const result = parseForm(
      changePasswordSchema,
      form([["currentPassword", "x"], ["newPassword", "12345678"], ["confirmPassword", "87654321"]])
    );
    expect(result).toMatchObject({ fieldErrors: { confirmPassword: "The passwords are not the same" } });
  });

  it("ignores fields the schema does not know, and refuses missing ones", () => {
    const schema = z.object({ name: z.string() });
    expect(parseForm(schema, form([["name", "A"], ["role", "admin"]]))).toEqual({ success: true, data: { name: "A" } });
    expect(parseForm(schema, form([])).success).toBe(false);
  });

  it("cleans an email address", () => {
    const result = parseForm(signupSchema, form([["email", " Me@Example.COM "], ["password", "12345678"]]));
    expect(result).toMatchObject({ data: { email: "me@example.com" } });
  });
});

it("fieldError puts a message from the server at its field", () => {
  expect(fieldError("email", "Taken")).toEqual({ error: "Taken", fieldErrors: { email: "Taken" } });
});
