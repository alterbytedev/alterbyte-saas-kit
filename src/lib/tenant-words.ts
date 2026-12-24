import type { Rank } from "@/lib/rbac";

/**
 * The words that differ between many tenants and one. With one tenant nobody has
 * to know the word "tenant". Write every other text so that it is true for both.
 * On the server: `readTenantWords`. In client components: `useTenantWords`.
 */
export interface TenantWords {
  /** False when the app serves a single tenant: leave out what is about choosing or naming one. */
  multiTenant: boolean;
  /** Name of the page with the people and their roles. */
  page: string;
  roles: Record<Rank, string>;
}

export function getTenantWords(multiTenant: boolean): TenantWords {
  return {
    multiTenant,
    page: multiTenant ? "Tenant" : "Team",
    roles: {
      "super-admin": "Super admin",
      admin: multiTenant ? "Tenant admin" : "Admin",
      operator: "Operator",
      viewer: "Viewer",
    },
  };
}

/** Name of a page in the menu, or of its permission. Use it wherever a label from `nav.ts` is shown. */
export const getPageName = (page: { label: string; permission?: string }, words: TenantWords): string =>
  page.permission === "tenant:read" ? words.page : page.label;
