// Mandatory import for protected page, its already secure and un-authenticated and no-permission user cannot access it
import { requireVerifiedAllPermissions } from "@/lib/server/auth";

// other import
import { PageHeader } from "@/components/layout/PageHeader";
import { Callout } from "@/components/ui/callout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeBlock, InlineCode } from "@/components/ui/code";
import { AlertCircle, CheckCircle2, Code, Shield, Square } from "lucide-react";

const flowSteps = [
  { title: "Create a Permission", description: "Add it to the permissions catalog" },
  { title: "Assign to Roles", description: "Add to built-in roles or let admins assign via UI" },
  { title: "Create Your Page", description: "Use the guard function in your Server Component" },
  { title: "Done!", description: "Users without permission are redirected to /forbidden" },
];

const guards = [
  {
    signature: "requireVerifiedAllPermissions(...perms)",
    description: "User must have ALL permissions (most common)",
  },
  {
    signature: "requireAnyPermission(...perms)",
    description: "User must have at least ONE permission",
  },
  {
    signature: "requireAllPermissions(...perms)",
    description: "Same as first, but without email verification check",
  },
  { signature: 'requireRole(["admin"])', description: "User must have a specific role" },
];

const checklist = [
  "Permission added to PERMISSIONS array in permissions.ts",
  "Label added to PERMISSION_LABELS in permissions.ts",
  "Roles updated in ROLE_PERMISSIONS (if assigning to built-in roles)",
  "Page/route uses appropriate guard function",
  "Run npm run check to verify types",
  "Test with different roles (admin, manager, standard, viewer)",
  "Verify unauthorized users see /forbidden page",
];

const importRules = [
  {
    title: "DO: Client components",
    variant: "success",
    code: 'import { PERMISSIONS, roleHasPermission } from "@/lib/rbac";',
    note: null,
  },
  {
    title: "DON\'T: Client components",
    variant: "destructive",
    code: 'import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";',
    note: "This is server-only and will bloat your bundle!",
  },
  {
    title: "DO: Server components & auth guards",
    variant: "success",
    code: 'import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";',
    note: null,
  },
] as const;

export default async function ProtectedExample() {
  // Permission check
  await requireVerifiedAllPermissions("protectedpageexample:view");

  // Return content
  return (
    <div className="space-y-6">
      <PageHeader
        title="Creating Protected Pages with Permissions"
        description="A complete guide to adding new pages, permissions, and role-based access control."
      />

      {/* Quick Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="size-5" />
            How It Works
          </CardTitle>
          <CardDescription>The permission flow in this application</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4">
            {flowSteps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="text-muted-foreground">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Step 1: Add Permission */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code className="size-5" />
            Step 1: Define the Permission
          </CardTitle>
          <CardDescription>src/lib/rbac/permissions.ts</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Callout variant="info">
            <p>Permissions follow the <InlineCode>resource:action</InlineCode> pattern. They&apos;re code-reviewed and version-controlled like any public API.</p>
          </Callout>

          <CodeBlock>
{`export const PERMISSIONS = [
  "app:dashboard",
  "app:account",
  "admin:users",
  "admin:site",
  "protectedpageexample:view",
  // ✅ Add your new permission here
  "reports:view",           // View reports
  "reports:export",         // Export reports
  "reports:edit",           // Edit reports
] as const;`}
          </CodeBlock>

          <CodeBlock>
{`// Add the human-readable label
export const PERMISSION_LABELS: Record<Permission, string> = {
  "app:dashboard": "Access Dashboard",
  "app:account": "Manage Own Account",
  "admin:users": "Manage Users",
  "admin:site": "Manage Site Configuration",
  "protectedpageexample:view": "View Protected Example",
  // ✅ Add labels for your permissions
  "reports:view": "View Reports",
  "reports:export": "Export Reports",
  "reports:edit": "Edit Reports",
};`}
          </CodeBlock>
        </CardContent>
      </Card>

      {/* Step 2: Assign to Roles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="size-5" />
            Step 2: Assign to Built-in Roles (Optional)
          </CardTitle>
          <CardDescription>src/lib/rbac/role-permissions.ts</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Callout variant="success">
            <p>This step is <strong>optional</strong>. You can skip it and let admins assign permissions to roles via the admin UI at <InlineCode>/dashboard/admin → Roles</InlineCode></p>
          </Callout>

          <CodeBlock>
{`export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: [
    "app:dashboard",
    "app:account",
    "admin:users",
    "admin:site",
    // ✅ Admin gets all reporting permissions
    "reports:view",
    "reports:export",
    "reports:edit",
  ],
  manager: [
    "app:dashboard",
    "app:account",
    "admin:users",
    // ✅ Manager can view and export, but not edit
    "reports:view",
    "reports:export",
  ],
  standard: [
    "app:dashboard",
    "app:account",
    // ✅ Standard users can only view
    "reports:view",
  ],
  viewer: ["app:dashboard"],
};`}
          </CodeBlock>

          <Callout variant="warning">
            <p><strong>No Database Migration Needed:</strong> The DB stores custom role permissions. Built-in roles use this static map as a fallback. Deploy and you&apos;re done!</p>
          </Callout>
        </CardContent>
      </Card>

      {/* Step 3: Create the Page */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code className="size-5" />
            Step 3: Create Your Page
          </CardTitle>
          <CardDescription>src/app/dashboard/reports/page.tsx (example)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <CodeBlock>
{`import { requireVerifiedAllPermissions } from "@/lib/server/auth";

export default async function ReportsPage() {
  // ✅ Guard the page with permission check
  // Redirects to /forbidden if user lacks permission
  await requireVerifiedAllPermissions("reports:view");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="text-muted-foreground">View and manage reports</p>
      </div>

      {/* Your page content */}
    </div>
  );
}`}
          </CodeBlock>

          <div className="space-y-2">
            <h3 className="font-semibold text-sm">Available Guard Functions:</h3>
            <dl className="space-y-2">
              {guards.map((guard) => (
                <div
                  key={guard.signature}
                  className="rounded-lg border border-border bg-muted/50 p-2"
                >
                  <dt className="font-mono text-xs wrap-anywhere sm:text-sm">
                    {guard.signature}
                  </dt>
                  <dd className="mt-1 text-xs text-muted-foreground">
                    {guard.description}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </CardContent>
      </Card>

      {/* API Routes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code className="size-5" />
            Protecting API Routes
          </CardTitle>
          <CardDescription>Use withPermissionAndRateLimit decorator</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <CodeBlock>
{`import { withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { NextResponse } from "next/server";

// ✅ GET /api/reports - lists all reports
export const GET = withPermissionAndRateLimit(
  "reports:view",
  async (req, { user }) => {
    const reports = await getReports();
    return NextResponse.json({ data: reports });
  }
);

// ✅ POST /api/reports - create a new report
export const POST = withPermissionAndRateLimit(
  "reports:edit",
  async (req, { user }) => {
    const body = await req.json();
    const report = await createReport(body);
    return NextResponse.json({ data: report });
  }
);`}
          </CodeBlock>
        </CardContent>
      </Card>

      {/* Checking Permissions Client-Side */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="size-5" />
            Checking Permissions in Client Components
          </CardTitle>
          <CardDescription>For conditional UI rendering</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Callout variant="warning">
            <p>Always validate on the server. Client-side checks are UI enhancements only, not security boundaries.</p>
          </Callout>

          <CodeBlock>
{`"use client";

import { roleHasPermission } from "@/lib/rbac";
import { Button } from "@/components/ui/button";

export function ReportActions({ userRole }: { userRole: string }) {
  const canEdit = roleHasPermission(userRole, "reports:edit");

  return (
    <div className="flex gap-2">
      <Button>View</Button>
      {/* Only show edit button if user has permission */}
      {canEdit && <Button variant="outline">Edit</Button>}
    </div>
  );
}`}
          </CodeBlock>

          <CodeBlock>
{`// Import from the barrel (client-safe exports only)
import {
  PERMISSIONS,           // All permission keys
  PERMISSION_LABELS,     // Human-readable labels
  roleHasPermission,     // Sync check helper
} from "@/lib/rbac";`}
          </CodeBlock>
        </CardContent>
      </Card>

      {/* Testing Checklist */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="size-5" />
            Testing Checklist
          </CardTitle>
          <CardDescription>Before deployment</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {checklist.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <Square
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Import Rules */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="size-5" />
            Critical Import Rules
          </CardTitle>
          <CardDescription>Keep the Next.js bundle optimized</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {importRules.map((rule) => (
            <Callout key={rule.title} variant={rule.variant}>
              <p className="font-semibold">{rule.title}</p>
              <InlineCode className="block">{rule.code}</InlineCode>
              {rule.note && <p className="text-xs">{rule.note}</p>}
            </Callout>
          ))}
        </CardContent>
      </Card>

      {/* Complete Example Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Complete Example: Reports Feature</CardTitle>
          <CardDescription>What you&apos;ve just learned, applied</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold text-sm mb-2">1. Add to permissions.ts:</h3>
            <div className="flex gap-2 flex-wrap">
              <InlineCode>reports:view</InlineCode>
              <InlineCode>reports:export</InlineCode>
              <InlineCode>reports:edit</InlineCode>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">2. Update role-permissions.ts:</h3>
            <div className="text-sm space-y-1">
              <div><InlineCode>admin</InlineCode>: all three</div>
              <div><InlineCode>manager</InlineCode>: view + export</div>
              <div><InlineCode>standard</InlineCode>: view only</div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">3. Create src/app/dashboard/reports/page.tsx:</h3>
            <InlineCode className="block">{`await requireVerifiedAllPermissions("reports:view");`}</InlineCode>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">4. Protect API routes:</h3>
            <InlineCode className="block">{`withPermissionAndRateLimit("reports:view", handler)`}</InlineCode>
          </div>

          <Callout variant="info">
            <p><strong>Done!</strong> Run <InlineCode>npm run check</InlineCode> and deploy. Users without permissions see /forbidden.</p>
          </Callout>
        </CardContent>
      </Card>
    </div>
  );
}
