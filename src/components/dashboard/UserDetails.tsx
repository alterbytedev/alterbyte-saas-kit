"use client";

import { Check, Minus } from "lucide-react";
import { DescriptionList, DetailPanel, FormField, Status } from "@/components/ui";
import { canManage, PERMISSIONS, PERMISSION_LABELS } from "@/lib/rbac";
import type { RoleSummary } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import {
  DeleteUserButton,
  SendResetLinkButton,
  UserRoleSelect,
} from "./UserActions";
import type { UserRow } from "./users";

export function UserStatus({ verified }: { verified: boolean }) {
  return verified ? (
    <Status tone="success">Verified</Status>
  ) : (
    <Status tone="warning">Pending</Status>
  );
}

interface UserDetailsProps {
  user: UserRow;
  currentUser: { id: string; permissions: readonly string[] };
  availableRoles: RoleSummary[];
  /** The new role can move the person to another page of the table. */
  onRoleChanged: (role: string) => void;
  onClose: () => void;
}

export function UserDetails({
  user,
  currentUser,
  availableRoles,
  onRoleChanged,
  onClose,
}: UserDetailsProps) {
  const granted =
    availableRoles.find((role) => role.name === user.role)?.permissions ?? [];
  // The server checks the same rules. This only explains them.
  const isCurrentUser = user.id === currentUser.id;
  const locked = !canManage(currentUser.permissions, granted);
  const roles = locked
    ? availableRoles
    : availableRoles.filter((role) => canManage(currentUser.permissions, role.permissions));

  return (
    <DetailPanel title={user.name} description={user.email} onClose={onClose}>
      <DescriptionList
        items={[
          {
            label: "Email status",
            value: <UserStatus verified={user.emailVerified} />,
          },
          { label: "Created", value: formatDate(user.createdAt) },
          { label: "Updated", value: formatDate(user.updatedAt) },
        ]}
      />
      <FormField
        id="user-role"
        label="Role"
        hint={
          isCurrentUser
            ? "You cannot change your own role."
            : locked
              ? "This person has more access than you, so you cannot change them."
              : undefined
        }
      >
        <UserRoleSelect
          user={user}
          disabled={isCurrentUser || locked}
          availableRoles={roles}
          onChanged={onRoleChanged}
        />
      </FormField>
      <div>
        <h3 className="mb-1 font-medium">What this role allows</h3>
        <ul>
          {PERMISSIONS.map((permission) => {
            const allowed = granted.includes(permission);
            const Icon = allowed ? Check : Minus;
            return (
              <li
                key={permission}
                className={
                  allowed
                    ? "flex items-center gap-2 py-0.5"
                    : "flex items-center gap-2 py-0.5 text-muted-foreground"
                }
              >
                <Icon
                  className={allowed ? "size-4 text-success" : "size-4"}
                  aria-label={allowed ? "Allowed" : "Not allowed"}
                />
                {PERMISSION_LABELS[permission]}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex flex-wrap gap-2">
        <SendResetLinkButton user={user} disabled={locked} />
        <DeleteUserButton user={user} disabled={isCurrentUser || locked} onDeleted={onClose} />
      </div>
    </DetailPanel>
  );
}
