import type { ReactNode } from "react";

interface SettingsSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

/**
 * A part of a settings page: what it is about on the left, the settings in a
 * frame on the right. Children are `SettingsRow` or `SettingsBody`.
 */
export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  return (
    <section className="grid gap-x-10 gap-y-3 border-t border-border pt-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="text-pretty text-muted-foreground">{description}</p>}
      </div>
      <div className="divide-y divide-border rounded-lg border border-border">{children}</div>
    </section>
  );
}

interface SettingsRowProps {
  title: string;
  description?: string;
  /** The switch, select or button at the end. */
  children: ReactNode;
}

/** One setting with its control. */
export function SettingsRow({ title, description, children }: SettingsRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <h3 className="font-medium">{title}</h3>
        {description && <p className="text-pretty text-muted-foreground">{description}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-4">{children}</div>
    </div>
  );
}

/** Anything else in the frame, such as a form. Two short fields go side by side: `grid gap-4 sm:grid-cols-2`. */
export function SettingsBody({ children }: { children: ReactNode }) {
  return <div className="p-4">{children}</div>;
}
