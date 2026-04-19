// Mandatory import for protected page, its already secure and un-authenticated and no-permission user cannot access it
import { requireVerifiedAllPermissions } from "@/lib/server/auth";

// other import
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CheckCircle2, Code, Shield } from "lucide-react";

export default async function ProtectedExample() {
  // Permission check
  await requireVerifiedAllPermissions("protectedpageexample:view");

  // Return content
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          Creating Protected Pages with Permissions
        </h1>
        <p className="mt-2 text-muted-foreground">
          A complete guide to adding new pages, permissions, and role-based access control.
        </p>
      </div>

      {/* Quick Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            How It Works
          </CardTitle>
          <CardDescription>The permission flow in this application</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-white">1</div>
              <div>
                <h4 className="font-semibold">Create a Permission</h4>
                <p className="text-sm text-muted-foreground">Add it to the permissions catalog</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-white">2</div>
              <div>
                <h4 className="font-semibold">Assign to Roles</h4>
                <p className="text-sm text-muted-foreground">Add to built-in roles or let admins assign via UI</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-white">3</div>
              <div>
                <h4 className="font-semibold">Create Your Page</h4>
                <p className="text-sm text-muted-foreground">Use the guard function in your Server Component</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-white">4</div>
              <div>
                <h4 className="font-semibold">Done!</h4>
                <p className="text-sm text-muted-foreground">Users without permission are redirected to /forbidden</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Step 1: Add Permission */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code className="h-5 w-5" />
            Step 1: Define the Permission
          </CardTitle>
          <CardDescription>src/lib/rbac/permissions.ts</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200 mb-4">
            <AlertCircle className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
            <p className="text-sm text-blue-900">Permissions follow the <code className="bg-white px-1 py-0.5 rounded">resource:action</code> pattern. They&apos;re code-reviewed and version-controlled like any public API.</p>
          </div>

          <div className="bg-slate-900 text-slate-50 rounded-lg p-4 overflow-x-auto">
            <pre className="text-sm font-mono">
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
            </pre>
          </div>

          <div className="bg-slate-900 text-slate-50 rounded-lg p-4 overflow-x-auto">
            <pre className="text-sm font-mono">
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
            </pre>
          </div>
        </CardContent>
      </Card>

      {/* Step 2: Assign to Roles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Step 2: Assign to Built-in Roles (Optional)
          </CardTitle>
          <CardDescription>src/lib/rbac/role-permissions.ts</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
            <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
            <p className="text-sm text-green-900">This step is <strong>optional</strong>. You can skip it and let admins assign permissions to roles via the admin UI at <code className="bg-white px-1 py-0.5 rounded">/dashboard/admin → Roles</code></p>
          </div>

          <div className="bg-slate-900 text-slate-50 rounded-lg p-4 overflow-x-auto">
            <pre className="text-sm font-mono">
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
            </pre>
          </div>

          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-900">
            <strong>No Database Migration Needed:</strong> The DB stores custom role permissions. Built-in roles use this static map as a fallback. Deploy and you&apos;re done!
          </div>
        </CardContent>
      </Card>

      {/* Step 3: Create the Page */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code className="h-5 w-5" />
            Step 3: Create Your Page
          </CardTitle>
          <CardDescription>src/app/dashboard/reports/page.tsx (example)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-slate-900 text-slate-50 rounded-lg p-4 overflow-x-auto">
            <pre className="text-sm font-mono">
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
            </pre>
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold text-sm">Available Guard Functions:</h4>
            <div className="space-y-2">
              <div className="p-2 bg-slate-50 rounded border border-slate-200">
                <code className="text-sm font-mono">requireVerifiedAllPermissions(...perms)</code>
                <p className="text-xs text-muted-foreground mt-1">User must have ALL permissions (most common)</p>
              </div>
              <div className="p-2 bg-slate-50 rounded border border-slate-200">
                <code className="text-sm font-mono">requireAnyPermission(...perms)</code>
                <p className="text-xs text-muted-foreground mt-1">User must have at least ONE permission</p>
              </div>
              <div className="p-2 bg-slate-50 rounded border border-slate-200">
                <code className="text-sm font-mono">requireAllPermissions(...perms)</code>
                <p className="text-xs text-muted-foreground mt-1">Same as first, but without email verification check</p>
              </div>
              <div className="p-2 bg-slate-50 rounded border border-slate-200">
                <code className="text-sm font-mono">{`requireRole(["admin"])`}</code>
                <p className="text-xs text-muted-foreground mt-1">User must have a specific role</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* API Routes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code className="h-5 w-5" />
            Protecting API Routes
          </CardTitle>
          <CardDescription>Use withPermissionAndRateLimit decorator</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-slate-900 text-slate-50 rounded-lg p-4 overflow-x-auto">
            <pre className="text-sm font-mono">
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
            </pre>
          </div>
        </CardContent>
      </Card>

      {/* Checking Permissions Client-Side */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Checking Permissions in Client Components
          </CardTitle>
          <CardDescription>For conditional UI rendering</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3 p-3 bg-amber-50 rounded-lg border border-amber-200">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-900">Always validate on the server. Client-side checks are UI enhancements only, not security boundaries.</p>
          </div>

          <div className="bg-slate-900 text-slate-50 rounded-lg p-4 overflow-x-auto">
            <pre className="text-sm font-mono">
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
            </pre>
          </div>

          <div className="bg-slate-900 text-slate-50 rounded-lg p-4 overflow-x-auto">
            <pre className="text-sm font-mono">
{`// Import from the barrel (client-safe exports only)
import {
  PERMISSIONS,           // All permission keys
  PERMISSION_LABELS,     // Human-readable labels
  roleHasPermission,     // Sync check helper
} from "@/lib/rbac";`}
            </pre>
          </div>
        </CardContent>
      </Card>

      {/* Testing Checklist */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            Testing Checklist
          </CardTitle>
          <CardDescription>Before deployment</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            <li className="flex items-start gap-3">
              <div className="h-5 w-5 rounded border border-slate-300 flex items-center justify-center mt-0.5 shrink-0"></div>
              <span className="text-sm">Permission added to PERMISSIONS array in permissions.ts</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="h-5 w-5 rounded border border-slate-300 flex items-center justify-center mt-0.5 shrink-0"></div>
              <span className="text-sm">Label added to PERMISSION_LABELS in permissions.ts</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="h-5 w-5 rounded border border-slate-300 flex items-center justify-center mt-0.5 shrink-0"></div>
              <span className="text-sm">Roles updated in ROLE_PERMISSIONS (if assigning to built-in roles)</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="h-5 w-5 rounded border border-slate-300 flex items-center justify-center mt-0.5 shrink-0"></div>
              <span className="text-sm">Page/route uses appropriate guard function</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="h-5 w-5 rounded border border-slate-300 flex items-center justify-center mt-0.5 shrink-0"></div>
              <span className="text-sm">Run <code className="bg-muted px-1 py-0.5 rounded text-xs font-mono">npm run check</code> to verify types</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="h-5 w-5 rounded border border-slate-300 flex items-center justify-center mt-0.5 shrink-0"></div>
              <span className="text-sm">Test with different roles (admin, manager, standard, viewer)</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="h-5 w-5 rounded border border-slate-300 flex items-center justify-center mt-0.5 shrink-0"></div>
              <span className="text-sm">Verify unauthorized users see /forbidden page</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Import Rules */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            Critical Import Rules
          </CardTitle>
          <CardDescription>Keep the Next.js bundle optimized</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4">
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm font-semibold text-green-900 mb-2">✅ DO: Client components</p>
              <code className="text-xs bg-white px-2 py-1 rounded block font-mono text-green-700">
                {`import { PERMISSIONS, roleHasPermission } from "@/lib/rbac";`}
              </code>
            </div>

            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm font-semibold text-red-900 mb-2">❌ DON&apos;T: Client components</p>
              <code className="text-xs bg-white px-2 py-1 rounded block font-mono text-red-700">
                {`import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";`}
              </code>
              <p className="text-xs text-red-700 mt-2">This is server-only and will bloat your bundle!</p>
            </div>

            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm font-semibold text-green-900 mb-2">✅ DO: Server components & auth guards</p>
              <code className="text-xs bg-white px-2 py-1 rounded block font-mono text-green-700">
                {`import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";`}
              </code>
            </div>
          </div>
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
            <h4 className="font-semibold text-sm mb-2">1. Add to permissions.ts:</h4>
            <div className="flex gap-2 flex-wrap">
              <span className="px-2 py-1 bg-slate-200 text-slate-700 rounded text-xs font-mono">reports:view</span>
              <span className="px-2 py-1 bg-slate-200 text-slate-700 rounded text-xs font-mono">reports:export</span>
              <span className="px-2 py-1 bg-slate-200 text-slate-700 rounded text-xs font-mono">reports:edit</span>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-2">2. Update role-permissions.ts:</h4>
            <div className="text-sm space-y-1">
              <div><span className="font-mono bg-slate-50 px-2 py-1 rounded">admin</span>: all three</div>
              <div><span className="font-mono bg-slate-50 px-2 py-1 rounded">manager</span>: view + export</div>
              <div><span className="font-mono bg-slate-50 px-2 py-1 rounded">standard</span>: view only</div>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-2">3. Create src/app/dashboard/reports/page.tsx:</h4>
            <code className="text-xs bg-slate-50 px-2 py-1 rounded block font-mono">
              {`await requireVerifiedAllPermissions("reports:view");`}
            </code>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-2">4. Protect API routes:</h4>
            <code className="text-xs bg-slate-50 px-2 py-1 rounded block font-mono">
              {`withPermissionAndRateLimit("reports:view", handler)`}
            </code>
          </div>

          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-900">
            <strong>Done!</strong> Run <code className="bg-white px-1 rounded">npm run check</code> and deploy. Users without permissions see /forbidden.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
