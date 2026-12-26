import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, LOCALES, parseLocale } from "@/lib/i18n";
import { translate } from "@/lib/i18n/messages";

describe("languages", () => {
  it("falls back to the default language for anything unknown", () => {
    expect(parseLocale("id")).toBe("id");
    expect(parseLocale("fr")).toBe(DEFAULT_LOCALE);
    expect(parseLocale(undefined)).toBe(DEFAULT_LOCALE);
  });

  it("translates a key in every language", () => {
    expect(translate("en", "survey.send")).toBe("Send answers");
    expect(translate("id", "survey.send")).toBe("Kirim jawaban");
    for (const locale of LOCALES) expect(translate(locale, "survey.title")).not.toBe("");
  });

  it("fills in the values between braces", () => {
    expect(translate("en", "survey.intro", { company: "Acme" })).toContain("team of Acme.");
    expect(translate("id", "survey.intro", { company: "Acme" })).toContain("tim Acme");
  });
});
