import type { ReactNode } from "react";
import type { PreviewName } from "@/config/home";
import { cn } from "@/lib/utils";
import * as screens from "./PreviewScreens";

const previews: Record<PreviewName, { label: string; screen: () => ReactNode }> = {
  members: { label: "Members of a tenant with their roles, and an open invitation", screen: screens.Members },
  roles: { label: "Pages that an operator and a viewer may open", screen: screens.Roles },
  secondStep: { label: "The second step of signing in, with a code of six digits", screen: screens.SecondStep },
  signInSettings: { label: "Switches for the ways to sign in", screen: screens.SignInSettings },
  payments: { label: "Payments with their amount and status", screen: screens.Payments },
  provider: { label: "The choice between Stripe and Xendit", screen: screens.Provider },
  tasks: { label: "Background tasks with their progress", screen: screens.Tasks },
  bell: { label: "Notifications about finished work and people", screen: screens.Bell },
  chart: { label: "Orders of six months in a chart", screen: screens.Chart },
  feed: { label: "A list that is loading more rows", screen: screens.Feed },
  editor: { label: "An article that was saved by itself", screen: screens.Editor },
  files: { label: "Files with their size", screen: screens.Files },
  survey: { label: "A survey with stars and a question", screen: screens.Survey },
  answers: { label: "Answers of a survey, counted", screen: screens.Answers },
  error: { label: "An error found by its ID, with the file and line", screen: screens.ErrorId },
  speed: { label: "How long pages take with a full database", screen: screens.Speed },
};

/** A small screen with sample data. Only a picture, so it is one image to a screen reader. */
export function FeaturePreview({ name, className }: { name: PreviewName; className?: string }) {
  const { label, screen: Screen } = previews[name];
  return (
    <div role="img" aria-label={label} className={cn("flex min-w-0 flex-col justify-center rounded-lg bg-muted p-4", className)}>
      <div aria-hidden="true" inert className="overflow-hidden rounded-lg border border-border bg-background">
        <Screen />
      </div>
    </div>
  );
}
