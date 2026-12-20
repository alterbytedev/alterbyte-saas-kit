"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button, Callout } from "@/components/ui";
import { acceptInvite, declineInvite } from "@/lib/server/workspace-actions";
import type { InviteForMe } from "@/lib/workspace-roles";

/** On every dashboard page until the person answers. */
export function InvitesForMe({ invites }: { invites: InviteForMe[] }) {
  const [pending, startTransition] = useTransition();

  function answer(invite: InviteForMe, accept: boolean) {
    startTransition(async () => {
      const result = await (accept ? acceptInvite(invite.id) : declineInvite(invite.id));
      if (result?.error) toast.error(result.error);
      else if (accept) toast.success(`You are now in ${invite.workspaceName}`);
    });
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
