import { SettingsClient } from "@/components/dashboard/SettingsClient";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Account Settings
        </h1>
        <p className="mt-1 text-muted-foreground">
          Manage your account and security preferences.
        </p>
      </div>
      <SettingsClient />
    </div>
  );
}
