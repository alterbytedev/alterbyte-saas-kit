"use client";

import { useState } from "react";
import { toast } from "sonner";
import { SettingsRow, SettingsSection } from "@/components/layout/SettingsSection";
import { ConfirmDialog, Status, Switch } from "@/components/ui";
import { setMultiTenant } from "@/lib/server/platform-actions";

interface TenancySettingProps {
  multiTenant: boolean;
  /** People who would join the only tenant when it goes off. */
  waiting: number;
}

/** Asks first, because it also opens or closes sign-up and lets people in. */
export function TenancySetting({ multiTenant, waiting }: TenancySettingProps) {
  const [open, setOpen] = useState(false);

  return (
    <SettingsSection title="Customers" description="Whether the app serves many customers, or one company or community.">
      <SettingsRow
        title="Multi-tenancy"
        description={
          multiTenant
            ? "Every customer has a tenant of their own. People join by invitation."
            : "Everyone who signs up works together."
        }
      >
        <span className="max-sm:hidden">
          <Status tone={multiTenant ? "success" : "neutral"}>{multiTenant ? "On" : "Off"}</Status>
        </span>
        <Switch aria-label="Multi-tenancy" checked={multiTenant} onCheckedChange={() => setOpen(true)} />
      </SettingsRow>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={multiTenant ? "Turn multi-tenancy off" : "Turn multi-tenancy on"}
        confirmLabel={multiTenant ? "Turn off" : "Turn on"}
        onConfirm={async () => {
          const result = await setMultiTenant(!multiTenant);
          if (!result?.error) toast.success(multiTenant ? "Multi-tenancy is off" : "Multi-tenancy is on");
          return result;
        }}
      >
        <ul className="list-disc space-y-1 pl-5">
          {multiTenant ? (
            <>
              <li>This only works when there is exactly one tenant. Everyone works in that one.</li>
              <li>
                <strong>Sign-up opens for everyone</strong>, and whoever signs up can see what is in it. For an app
                inside a company, close sign-up again below.
              </li>
              {waiting > 0 && (
                <li>
                  {waiting} {waiting === 1 ? "person" : "people"} without a tenant will join it.
                </li>
              )}
              <li>Nobody can leave, and no tenant can be added or deleted.</li>
            </>
          ) : (
            <>
              <li>The people and data stay together in the first tenant.</li>
              <li>You can add other tenants, on the Tenants page.</li>
              <li>Sign-up closes: people join by invitation.</li>
            </>
          )}
        </ul>
      </ConfirmDialog>
    </SettingsSection>
  );
}
