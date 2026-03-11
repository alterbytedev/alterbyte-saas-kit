interface Approval1SampleProps {
  user: { email: string; role: string };
}

export function Approval1Sample({ user }: Approval1SampleProps) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Sample: Approval1 Only</h1>
      <p className="text-muted-foreground">
        This page is accessible only to users with approval1 or admin role.
      </p>
      <div className="rounded-xl border border-border bg-card p-6">
        <p className="font-medium">You have access.</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Logged in as {user.email} ({user.role})
        </p>
      </div>
    </div>
  );
}
