import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, parseLocale } from "@/lib/i18n";
import { translate } from "@/lib/i18n/messages";

describe("languages", () => {
  it("falls back to the default language for anything unknown", () => {
    expect(parseLocale("id")).toBe("id");
    expect(parseLocale("fr")).toBe(DEFAULT_LOCALE);
    expect(parseLocale(undefined)).toBe(DEFAULT_LOCALE);
  });

  it("translates a key in every language", () => {
    expect(translate("en", "locale.label")).toBe("Language");
    expect(translate("id", "locale.label")).toBe("Bahasa");
  });

  // samples:start
  it("fills in the values between braces", () => {
    expect(translate("en", "survey.intro", { company: "Acme" })).toContain("team of Acme.");
    expect(translate("id", "survey.intro", { company: "Acme" })).toContain("tim Acme");
  });
  // samples:end
});
