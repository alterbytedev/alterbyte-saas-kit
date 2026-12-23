"use client";

import { Button, Callout } from "@/components/ui";
import { useServerAction } from "@/hooks";
import { acceptInvite, declineInvite } from "@/lib/server/workspace-actions";
import type { InviteForMe } from "@/lib/workspace-roles";

/** On every dashboard page until the person answers. */
export function InvitesForMe({ invites }: { invites: InviteForMe[] }) {
  const { run, pending } = useServerAction();

  function answer(invite: InviteForMe, accept: boolean) {
    if (accept) run(() => acceptInvite(invite.id), `You are now in ${invite.workspaceName}`);
    else run(() => declineInvite(invite.id));
  }

  return invites.map((invite) => (
    <Callout key={invite.id} className="mb-4">
      <p className="font-medium">You are invited to {invite.workspaceName}</p>
      <p>Everything the team makes there is shared. Your personal workspace stays private.</p>
      <div className="mt-2 flex gap-2">
        <Button disabled={pending} onClick={() => answer(invite, true)}>
          Accept
        </Button>
        <Button variant="outline" disabled={pending} onClick={() => answer(invite, false)}>
          Decline
        </Button>
      </div>
    </Callout>
  ));
}
