import { withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { toCsvFile } from "@/lib/csv";
import { getActiveTenant } from "@/lib/server/tenant";
import { FAVORITES } from "@/app/dashboard/samples/survey/schema";
import { listSurveyResponses } from "@/app/dashboard/samples/survey/survey.service";

/** The answers of the tenant as a CSV file, newest first. At most 10,000 rows, so a file stays small. */
const EXPORT_LIMIT = 10_000;

export const GET = withPermissionAndRateLimit(["samples:survey"], async (_request, user) => {
  const tenant = await getActiveTenant(user);
  const responses = await listSurveyResponses(tenant.id, EXPORT_LIMIT);
  const rows = [
    ["Date", "Name", "Email", "Satisfaction (1-5)", "Recommend", "Likes", "Comment"],
    ...responses.map((response) => [
      response.createdAt.toISOString(),
      response.name,
      response.email,
      response.satisfaction,
      response.recommend,
      response.favorites.map((value) => FAVORITES.find((option) => option.value === value)?.label ?? value).join("; "),
      response.comment,
    ]),
  ];
  return new Response(toCsvFile(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="customer-survey.csv"',
      "Cache-Control": "no-store",
    },
  });
});
