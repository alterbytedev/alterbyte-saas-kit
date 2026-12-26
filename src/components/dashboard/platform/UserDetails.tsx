"use client";

import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { DescriptionList, DetailPanel, Status } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { ChangeRoleButton, DeleteUserButton, LookAsButton, SuperAdminButton, SendResetLinkButton } from "./UserActions";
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
  const words = useTenantWords();
  // The server checks the same rule. This only explains it.
  const isCurrentUser = user.id === currentUserId;

  return (
    <DetailPanel title={user.name} description={user.email} onClose={onClose}>
      <DescriptionList
        items={[
          { label: "Email status", value: <UserStatus verified={user.emailVerified} /> },
          ...(words.multiTenant ? [{ label: "Tenant", value: user.membership?.tenant.name ?? "None yet" }] : []),
          { label: "Role", value: getRoleLabel(user, words) ?? "None yet" },
          { label: "Created", value: formatDate(user.createdAt) },
          { label: "Updated", value: formatDate(user.updatedAt) },
        ]}
      />
      <p className="text-muted-foreground">
        {isCurrentUser
          ? "This is you. Another super admin can change or remove your account."
          : user.superAdmin
            ? "Super admins are above all roles."
            : `${words.roles.admin}s manage operators and viewers. Only you and other super admins choose who is ${words.roles.admin}.`}
      </p>
      <div className="flex flex-wrap gap-2">
        {user.membership && !user.superAdmin && <ChangeRoleButton user={user} />}
        {!isCurrentUser && !user.superAdmin && <LookAsButton user={user} />}
        <SendResetLinkButton user={user} />
        <SuperAdminButton user={user} disabled={isCurrentUser} />
        <DeleteUserButton user={user} disabled={isCurrentUser} onDeleted={onClose} />
      </div>
    </DetailPanel>
  );
}
