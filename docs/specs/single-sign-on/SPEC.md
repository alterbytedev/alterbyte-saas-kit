---
title: "Single sign-on"
slug: "single-sign-on"
status: done
created: "2026-12-24"
updated: "2026-12-24"
owner: ""
---

# Single sign-on

## Problem / outcome

People who are signed in on another website of the same owner have to sign in here again.
Afterwards one click opens this app, and signing out there signs them out here.

## Scope & non-goals

**In scope**

- One other website, by OpenID Connect or by a page that signs a short token. Same or another domain.
- Signing out there ends the sessions here that came through there.
- A guide with examples for five platforms and a prompt for others.

**Non-goals (explicit)**

- More than one other website, SAML, roles or tenants from there.
- Signing people out there when they sign out here.
- Turning passwords off.

## Users & scenarios

| Actor | Scenario |
|-------|----------|
| Member | Clicks "Open the app" there, and is on the page here |
| Member | Opens a page here while signed out, uses the button, and comes back to that page |
| New person | Comes from there, and accepts the invitation that waits here |
| Owner of both | Sets four settings, or adds one page, and tests it |

## Functional requirements

| ID | Requirement |
|----|-------------|
| FR-1 | `/sso?to=` opens a dashboard page for someone who is signed in there, without a form |
| FR-2 | Both ways use the same steps, address and rules here |
| FR-3 | An account is found by the ID there, and the first time by a confirmed email |
| FR-4 | New people follow the rules of signing up here |
| FR-5 | Super admins cannot come in this way |
| FR-6 | A signed message from there ends the sessions of that browser, or of that person |
| FR-7 | Wrong settings stop the build with a sentence that says what to do |

## Acceptance criteria

| ID | Criterion |
|----|-----------|
| AC-1 | From there to here and out again works in a real browser, in both ways |
| AC-2 | A token that is old, stolen, changed, for another website, or signed by someone else opens nothing |
| AC-3 | Nobody can be signed in to the account of someone else by a link |
| AC-4 | An address that is not confirmed there, or an account not confirmed here, is not connected |
| AC-5 | Signing out there leaves sessions with a password here alone |

## Technical approach (this repo)

- **Data:** `Session.ssoSession`, and an index to find accounts by provider.
- **Sign-in:** the generic OAuth plugin of Better Auth. In the way with a token, the signed token stands where OAuth has a code, and `code_challenge` (PKCE) is in it as `nonce`.
- **Sign-out:** OpenID Connect Back-Channel Logout at `src/app/api/sso/logout`, for both ways.
- **Settings:** `src/config/sso.ts`. **Rules:** `sso.service.ts`. **Tokens:** `sso-tokens.ts`, with `jose`.

## Security & access

- **Keys:** only pairs of a private and a public key. This app can check, never sign.
- **Tokens:** for this app only (`aud`), at most 5 minutes, bound to the browser that started.
- **Redirects:** `to` can only be a page of the dashboard.

## Observability / errors

- **User-visible errors:** one sentence on the sign-in page, from a fixed list.
- **Logging:** the reason under Errors with the kind `sso`, never a token.

## Definition of done

- [x] `npm run check` passes.
- [x] Acceptance criteria satisfied, with `tests/unit/sso.test.ts` and `tests/e2e/sso.spec.ts`.
