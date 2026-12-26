import "server-only";

import { prisma } from "@/lib/server/prisma";
import { publish } from "@/lib/server/live";
import type { SurveyInput } from "./schema";

/** The survey of a tenant, or null when no tenant has this id. */
export async function getPublicTenant(tenantId: string) {
  return prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true, name: true } });
}

/** Saves one answer for one tenant. Anyone can send one, so only the fields of the survey are kept. */
export async function saveSurveyResponse(tenantId: string, input: SurveyInput): Promise<void> {
  await prisma.surveyResponse.create({ data: { ...input, tenantId } });
  publish(surveyChannel(tenantId), { satisfaction: input.satisfaction, recommend: input.recommend });
}

/** The live channel of a tenant's answers. Read it with `/api/samples/survey/live`. */
export function surveyChannel(tenantId: string): string {
  return `survey:${tenantId}`;
}

/** Totals for the admin page, all counted by the database. */
export async function getSurveySummary(tenantId: string) {
  const week = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [count, average, recommend, thisWeek] = await Promise.all([
    prisma.surveyResponse.count({ where: { tenantId } }),
    prisma.surveyResponse.aggregate({ where: { tenantId }, _avg: { satisfaction: true } }),
    prisma.surveyResponse.count({ where: { tenantId, recommend: "yes" } }),
    prisma.surveyResponse.count({ where: { tenantId, createdAt: { gte: week } } }),
  ]);
  return { count, average: average._avg.satisfaction, recommend, thisWeek };
}

/** The newest answers of one tenant, one page at a time. */
export async function listSurveyResponses(tenantId: string, take = 50) {
  return prisma.surveyResponse.findMany({
    where: { tenantId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
    select: { id: true, name: true, email: true, satisfaction: true, recommend: true, favorites: true, comment: true, createdAt: true },
  });
}
