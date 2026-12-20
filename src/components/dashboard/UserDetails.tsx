"use client";

import { Check, Minus } from "lucide-react";
import { DescriptionList, DetailPanel, FormField, Status } from "@/components/ui";
import { PERMISSIONS, PERMISSION_LABELS } from "@/lib/rbac";
import type { RoleSummary, UserSummary } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import {
  ChangePasswordButton,
  DeleteUserButton,
  UserRoleSelect,
} from "./UserActions";

export function UserStatus({ verified }: { verified: boolean }) {
  return verified ? (
    <Status tone="success">Verified</Status>
  ) : (
    <Status tone="warning">Pending</Status>
  );
}

interface UserDetailsProps {
  user: UserSummary;
  isCurrentUser: boolean;
  availableRoles: RoleSummary[];
  onClose: () => void;
}

export function UserDetails({
  user,
  isCurrentUser,
  availableRoles,
  onClose,
}: UserDetailsProps) {
  const granted =
    availableRoles.find((role) => role.name === user.role)?.permissions ?? [];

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
        hint={isCurrentUser ? "You cannot change your own role." : undefined}
      >
        <UserRoleSelect
          user={user}
          disabled={isCurrentUser}
          availableRoles={availableRoles}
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
        <ChangePasswordButton user={user} />
        <DeleteUserButton user={user} disabled={isCurrentUser} />
      </div>
    </DetailPanel>
  );
}
