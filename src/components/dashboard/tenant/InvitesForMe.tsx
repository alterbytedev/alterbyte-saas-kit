"use client";

import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { Button, Callout } from "@/components/ui";
import { useServerAction } from "@/hooks";
import { acceptInvite, declineInvite } from "@/lib/server/tenant-actions";
import { TENANT_ROLE_DESCRIPTIONS } from "@/lib/rbac";
import type { InviteForMe } from "@/lib/types";

/** On every dashboard page and on /welcome until the person answers. `current` is the tenant they are in. */
export function InvitesForMe({ invites, current }: { invites: InviteForMe[]; current?: string }) {
  const { run, pending } = useServerAction();
  const words = useTenantWords();

  return invites.map((invite) => (
    <Callout key={invite.id} className="mb-4">
      <p className="font-medium">You are invited to {invite.tenantName}</p>
      <p>
        {current
          ? `You can be in one tenant at a time. To join, leave ${current} first, on the ${words.page} page.`
          : `As ${words.roles[invite.role]}. ${TENANT_ROLE_DESCRIPTIONS[invite.role]}`}
      </p>
      <div className="mt-2 flex gap-2">
        {!current && (
          <Button
            disabled={pending}
            onClick={() => run(() => acceptInvite(invite.id), `You are now in ${invite.tenantName}`)}
          >
            Accept
          </Button>
        )}
        <Button variant="outline" disabled={pending} onClick={() => run(() => declineInvite(invite.id))}>
          Decline
        </Button>
      </div>
    </Callout>
  ));
}
