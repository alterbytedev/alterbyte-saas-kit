import { withPermission } from "@/lib/server/api-helpers";
import { liveStream } from "@/lib/server/live";
import { getActiveTenant } from "@/lib/server/tenant";
import { surveyChannel } from "@/app/dashboard/samples/survey/survey.service";

/** New answers of the tenant, as they arrive. Only people who may read the answers can watch. */
export const GET = withPermission(["samples:survey"], async (request, user) => {
  const tenant = await getActiveTenant(user);
  return liveStream(request, surveyChannel(tenant.id));
});
