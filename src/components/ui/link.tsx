"use client";

import type { ComponentProps } from "react";
import { createPortal } from "react-dom";
// eslint-disable-next-line no-restricted-imports -- the one place that wraps next/link
import NextLink, { useLinkStatus } from "next/link";
import { LoadingBar } from "./loading-bar";

function PendingBar() {
  const { pending } = useLinkStatus();
  return pending ? createPortal(<LoadingBar />, document.body) : null;
}

/**
 * next/link plus the top loading bar while the target page is loading.
 * Use it for every internal link; ESLint blocks direct next/link imports.
 */
export function Link({ children, ...props }: ComponentProps<typeof NextLink>) {
  return (
    <NextLink {...props}>
      {children}
      <PendingBar />
    </NextLink>
  );
}
