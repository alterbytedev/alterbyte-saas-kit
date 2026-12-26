import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, checkRateLimit, locale } = vi.hoisted(() => ({
  locale: { value: "" },
  db: {
    tenant: { findUnique: vi.fn() },
    surveyResponse: { create: vi.fn(), count: vi.fn(), aggregate: vi.fn(), findMany: vi.fn() },
  },
  checkRateLimit: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => locale.value && { value: locale.value } }) }));
vi.mock("@/lib/server/prisma", () => ({ prisma: db }));
vi.mock("@/lib/server/rate-limit", () => ({ checkRateLimit, getClientIdentifier: () => "1.2.3.4" }));

import { sendSurvey } from "@/app/survey/[tenant]/actions";
import { surveySchemas, toSurveyInput } from "@/app/dashboard/samples/survey/schema";

const TENANT = "cabcdefghijklmnopqrstuvwx";

function answers(extra: Record<string, string | string[]> = {}) {
  const form = new FormData();
  const values: Record<string, string | string[]> = { satisfaction: "4", recommend: "yes", consent: "on", ...extra };
  for (const [key, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) form.append(key, item);
  }
  return form;
}

beforeEach(() => {
  vi.clearAllMocks();
  locale.value = "";
  checkRateLimit.mockResolvedValue({ allowed: true });
  db.tenant.findUnique.mockResolvedValue({ id: TENANT, name: "Alterbyte" });
});

describe("survey answers", () => {
  it("needs a rating, a recommendation and consent", () => {
    expect(surveySchemas.en.safeParse({ satisfaction: 0, recommend: "yes", consent: true }).success).toBe(false);
    expect(surveySchemas.en.safeParse({ satisfaction: 3, recommend: "maybe", consent: false }).success).toBe(false);
    expect(surveySchemas.en.safeParse({ satisfaction: 3, recommend: "later", consent: true }).success).toBe(false);
  });

  it("keeps name, email and comment optional, and saves empty text as empty", () => {
    const parsed = surveySchemas.en.parse({ satisfaction: 5, recommend: "no", consent: "on" });
    expect(toSurveyInput(parsed)).toEqual({ name: "", email: "", satisfaction: 5, favorites: [], recommend: "no", comment: "" });
  });
});

describe("sendSurvey", () => {
  it("says what is wrong in the language of the person", async () => {
    locale.value = "id";
    const result = await sendSurvey(TENANT, answers({ recommend: "" }));
    expect(result).toMatchObject({ fieldErrors: { recommend: "Pilih satu jawaban" } });
  });

  it("saves an answer for the tenant of the link", async () => {
    db.surveyResponse.create.mockResolvedValue({});
    const result = await sendSurvey(TENANT, answers({ favorites: ["price", "quality"] }));
    expect(result).toEqual({ success: true });
    expect(db.surveyResponse.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ tenantId: TENANT, satisfaction: 4, recommend: "yes", favorites: ["price", "quality"] }),
    });
  });

  it("saves nothing for a tenant that does not exist", async () => {
    db.tenant.findUnique.mockResolvedValue(null);
    expect(await sendSurvey("nobody", answers())).toEqual({ error: "This survey does not exist" });
    expect(db.surveyResponse.create).not.toHaveBeenCalled();
  });

  it("refuses when one address sends too many answers", async () => {
    checkRateLimit.mockResolvedValue({ allowed: false });
    const result = await sendSurvey(TENANT, answers());
    expect(result).toMatchObject({ error: expect.stringMatching(/Too many/) });
    expect(db.surveyResponse.create).not.toHaveBeenCalled();
  });

  it("gives the field errors and saves nothing when an answer is wrong", async () => {
    const result = await sendSurvey(TENANT, answers({ consent: [] }));
    expect(result).toMatchObject({ fieldErrors: { consent: expect.any(String) } });
    expect(db.surveyResponse.create).not.toHaveBeenCalled();
  });
});
