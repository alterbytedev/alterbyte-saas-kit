"use client";

import { Refine } from "@refinedev/core";
import routerProvider from "@refinedev/nextjs-router/app";
import dataProvider from "@refinedev/simple-rest";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";

export function RefineProvider({ children }: { children: React.ReactNode }) {
  return (
    <Refine
      routerProvider={routerProvider}
      dataProvider={dataProvider(API_URL)}
      resources={[
        {
          name: "customers",
          list: "/dashboard/customers",
          create: "/dashboard/customers/create",
          edit: "/dashboard/customers/edit/:id",
          meta: { label: "Customers" },
        },
      ]}
      options={{ disableTelemetry: true, disableRouteChangeHandler: true }}
    >
      {children}
    </Refine>
  );
}
