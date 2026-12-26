"use server";

import { headers } from "next/headers";
import { parseForm, type ActionResult } from "@/lib/forms";
import { checkRateLimit, getClientIdentifier } from "@/lib/server/rate-limit";
import { getPublicTenant, saveSurveyResponse } from "@/app/dashboard/samples/survey/survey.service";
import { surveySchema, toSurveyInput } from "@/app/dashboard/samples/survey/schema";

/**
 * Public: anyone may send an answer, without signing in. The tenant must exist, and one address
 * may send only a few answers in a quarter of an hour.
 */
export async function sendSurvey(tenantId: string, formData: FormData): Promise<ActionResult> {
  if (!(await getPublicTenant(tenantId))) return { error: "This survey does not exist" };
  const { allowed } = await checkRateLimit("survey", getClientIdentifier(await headers()));
  if (!allowed) return { error: "Too many answers from this address. Try again in a few minutes." };
  const parsed = parseForm(surveySchema, formData);
  if (!parsed.success) return parsed;
  await saveSurveyResponse(tenantId, toSurveyInput(parsed.data));
  return { success: true };
}
