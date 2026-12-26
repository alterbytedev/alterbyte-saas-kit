"use server";

import { headers } from "next/headers";
import { parseForm, type ActionResult } from "@/lib/forms";
import { translate } from "@/lib/i18n/messages";
import { currentLocale } from "@/lib/server/locale";
import { checkRateLimit, getClientIdentifier } from "@/lib/server/rate-limit";
import { getPublicTenant, saveSurveyResponse } from "@/app/dashboard/samples/survey/survey.service";
import { surveySchemas, toSurveyInput } from "@/app/dashboard/samples/survey/schema";

/**
 * Public: anyone may send an answer, without signing in. The tenant must exist, and one address
 * may send only a few answers in a quarter of an hour.
 */
export async function sendSurvey(tenantId: string, formData: FormData): Promise<ActionResult> {
  const locale = await currentLocale();
  if (!(await getPublicTenant(tenantId))) return { error: translate(locale, "survey.error.unknown") };
  const { allowed } = await checkRateLimit("survey", getClientIdentifier(await headers()));
  if (!allowed) return { error: translate(locale, "survey.error.tooMany") };
  const parsed = parseForm(surveySchemas[locale], formData);
  if (!parsed.success) return parsed;
  await saveSurveyResponse(tenantId, toSurveyInput(parsed.data));
  return { success: true };
}
