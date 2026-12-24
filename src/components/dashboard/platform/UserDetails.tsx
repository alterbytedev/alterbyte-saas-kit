"use client";

import { DescriptionList, DetailPanel, Status } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { DeleteUserButton, SuperAdminButton, SendResetLinkButton } from "./UserActions";
import { getRoleLabel, type UserRow } from "./users";

export function UserStatus({ verified }: { verified: boolean }) {
  return verified ? (
    <Status tone="success">Verified</Status>
  ) : (
    <Status tone="warning">Pending</Status>
  );
}

interface UserDetailsProps {
  user: UserRow;
  currentUserId: string;
  onClose: () => void;
}

export function UserDetails({ user, currentUserId, onClose }: UserDetailsProps) {
  // The server checks the same rule. This only explains it.
  const isCurrentUser = user.id === currentUserId;

  return (
    <DetailPanel title={user.name} description={user.email} onClose={onClose}>
      <DescriptionList
        items={[
          { label: "Email status", value: <UserStatus verified={user.emailVerified} /> },
          { label: "Tenant", value: user.membership?.tenant.name ?? "None yet" },
          { label: "Role there", value: getRoleLabel(user) ?? "None yet" },
          { label: "Super admin", value: user.superAdmin ? "Yes, runs the platform" : "No" },
          { label: "Created", value: formatDate(user.createdAt) },
          { label: "Updated", value: formatDate(user.updatedAt) },
        ]}
      />
      <p className="text-muted-foreground">
        {isCurrentUser
          ? "This is you. Another super admin can change or remove your account."
          : "The admins of a tenant decide who is in it and with which role."}
      </p>
      <div className="flex flex-wrap gap-2">
        <SendResetLinkButton user={user} />
        <SuperAdminButton user={user} disabled={isCurrentUser} />
        <DeleteUserButton user={user} disabled={isCurrentUser} onDeleted={onClose} />
      </div>
    </DetailPanel>
  );
}
