# Single sign-on

People who are signed in on another website of yours open this app with one click, without a
password. When they sign out there, they are signed out here too.

```text
Other website                         This app
"Open the app" ─────────────────────► /sso
                                      Signed in here already? Straight to the page.
/sso/app  ◄────────────────────────── "Who is this?" with a secret of this browser
"This is Ana", signed ──────────────► checks it and signs Ana in
```

The person sees none of this: it takes a moment, and the page is there.

## Choose a way

| The other website | Use | Work over there |
| --- | --- | --- |
| Keycloak, Auth0, Okta, Microsoft Entra, or another with **OpenID Connect** | Way A | Settings only |
| Laravel, WordPress, Next.js, Firebase, or anything you built yourself | Way B | One small page |

Both are equally safe. The two websites may be on the same domain or on different ones.

## Way A: OpenID Connect

1. Register this app there as a confidential client, with these two addresses:

   | Setting | Value |
   | --- | --- |
   | Redirect URI | `https://your-app.com/api/auth/callback/sso` |
   | Back-channel logout URL | `https://your-app.com/api/sso/logout` |

2. Set these here, and deploy again:

   ```bash
   SSO_NAME="Company portal"                      # on the button: "Continue with Company portal"
   SSO_ISSUER="https://id.company.com/realms/main"
   SSO_CLIENT_ID="alterbyte"
   SSO_CLIENT_SECRET="…"
   ```

`SSO_ISSUER` is the address in front of `/.well-known/openid-configuration`. Open that in a browser to
check it. The steps for Keycloak are in [the examples](./single-sign-on-examples.md#keycloak).

## Way B: a page that signs a token

1. Make a pair of keys. The private one stays in the other website, the public one comes here.

   ```bash
   openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out private.pem
   openssl pkey -in private.pem -pubout -out public.pem
   ```

2. Add the page to the other website. [The examples](./single-sign-on-examples.md) have it for Laravel, WordPress,
   Next.js and Firebase, and a prompt for your AI agent for all others.
3. Set these here, and deploy again:

   ```bash
   SSO_NAME="Company portal"
   SSO_LOGIN_URL="https://company.com/sso/app"
   SSO_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\nMIIB…\n-----END PUBLIC KEY-----"
   ```

A website that publishes its keys can use `SSO_JWKS_URL` instead of `SSO_PUBLIC_KEY`. Then keys can change without
a deploy here.

## Link to the app

On the other website, link to this address. `to` is optional and can be any page of the dashboard:

```text
https://your-app.com/sso?to=/dashboard/projects
```

The sign-in page here gets a button too, for people who start on this side.

## Who gets in

| Person | What happens |
| --- | --- |
| Has an account here with the same email | Is signed in, and stays the same person with the same role |
| New, and invited | Gets an account, and accepts the invitation |
| New, and sign-up is open or there is a single tenant | Gets an account, by the same rules as signing up here |
| New, and sign-up is closed | Is asked to get an invitation first |
| Email not confirmed on the other website | Is refused |
| Super admin here | Is refused, and signs in with the password |

Roles are given here, never by the other website. Super admins are left out on purpose: a mistake
in the other website would otherwise open everything.

## Signing out

- **There:** the other website tells this app, and the session here ends at the next click. In way A the provider
  does it, in way B your page does.
- **Here:** ends only the session here. People are still signed in on the other website.
- A session that began with a password here goes on: it has nothing to do with the other website.

Did the message not arrive, because one of the two was down? Then the session here ends by itself, seven days
after it was last used.

## Try it on your computer

`npx playwright test sso` starts a small other website and goes through all of it, and
`SSO_WAY=oidc npx playwright test sso` does way A. To look around yourself, run `npx tsx tests/e2e/other-website.mts`, start the
app with the settings `sso` in `playwright.config.ts`, and open `http://localhost:3999/sign-in?email=you@example.com`.

## Problems

The reason is always under **Errors** in the dashboard, with the kind `sso`.

| Problem | Try |
| --- | --- |
| The build stops with "SSO_…" | It says which setting is missing or wrong. Use one way, not both |
| "nonce is not the code_challenge" | The page has to put `code_challenge` from the address in `nonce`, and `state` back in the address |
| "unexpected "aud" claim value" | `aud` is `APP_URL` without a slash at the end, or the client ID in way A |
| ""exp" claim timestamp check failed" | The clocks of the servers differ. More than 30 seconds is too much |
| "signature verification failed" | The public key here does not belong to the private key there |
| "Your email address is not confirmed" | The other website has to send `email_verified: true` |
| Signed out there, still signed in here | Does the other website call `/api/sso/logout`? Did the session begin with a password? |
| It works on the live site and not on a preview | Each address is another website. Give the preview its own settings, or none |
