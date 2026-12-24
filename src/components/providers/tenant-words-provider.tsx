"use client";

import { createContext, useContext, type ReactNode } from "react";
import { getTenantWords, type TenantWords } from "@/lib/tenant-words";

const TenantWordsContext = createContext<TenantWords>(getTenantWords(true));

/** Around the dashboard and /welcome. */
export function TenantWordsProvider({ multiTenant, children }: { multiTenant: boolean; children: ReactNode }) {
  return <TenantWordsContext value={getTenantWords(multiTenant)}>{children}</TenantWordsContext>;
}

export const useTenantWords = () => useContext(TenantWordsContext);
