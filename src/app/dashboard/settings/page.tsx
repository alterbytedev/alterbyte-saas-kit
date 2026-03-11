import { SettingsClient } from "@/components/dashboard/SettingsClient";

export default function SettingsPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Account Settings</h1>
      <p className="text-muted-foreground mt-1">
        Manage your account and security preferences.
      </p>
      <SettingsClient />
    </div>
  );
}
