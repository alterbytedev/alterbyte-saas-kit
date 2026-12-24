# Single sign-on: examples

The code for the **other** website, so people there open this app without signing in again. Read
[Single sign-on](./single-sign-on.md) first: it says which way to use and what to set here.

In every example replace `https://your-app.com` by the `APP_URL` of this app.

## What the page has to do

This is all of way B. The examples below are the same thing in other languages.

1. Someone comes to `/sso/app?state=…&code_challenge=…`. Not signed in? Show the usual sign-in, and come back.
2. Make a JWT, signed with `RS256` and the private key:

   | Claim | Value |
   | --- | --- |
   | `aud` | `https://your-app.com`, without a slash at the end |
   | `iat`, `exp` | Now, and 60 seconds later |
   | `sub` | The ID of the person. It must never change or be given to someone else |
   | `email`, `name` | Of the person |
   | `email_verified` | `true`, and only when that is really so |
   | `nonce` | `code_challenge` from the address |

3. Send the browser to `https://your-app.com/api/auth/callback/sso?code=<the JWT>&state=<state>`.
4. When someone signs out, send a JWT with `aud`, `iat`, `exp`, `sub` and
   `"events": {"http://schemas.openid.net/event/backchannel-logout": {}}`, from the server, as the form field `logout_token` to
   `https://your-app.com/api/sso/logout`.

**Never** take the address of step 3 from `redirect_uri` in the request: a stranger could have the token sent
to themselves. **Never** put the private key in the browser or in Git.

## Prompt for your AI agent

Copy this into the other website, for any language:

```text
Add single sign-on to another app of ours, at https://your-app.com. This website is the one where people
are signed in; the other app checks what we sign.

1. A route GET /sso/app that needs a signed-in user. If nobody is signed in, use the existing sign-in and come back
   to the same address with its query.
   It reads `state` and `code_challenge` from the query, answers 400 if one is missing, and makes a JWT, RS256, with the private
   key from the setting SSO_PRIVATE_KEY:
   aud "https://your-app.com", iat now, exp now + 60 seconds, sub the ID of the user as text, email, name,
   email_verified (true only if we confirmed the address), nonce = code_challenge.
   Then redirect (302, Cache-Control: no-store) to https://your-app.com/api/auth/callback/sso with the query `code` = the JWT
   and `state` = state, both URL-encoded. Keep that address fixed; ignore redirect_uri from the request.
2. On every sign-out, before or after the session ends, POST from the server to https://your-app.com/api/sso/logout,
   form-encoded, with `logout_token` = a JWT signed the same way: aud, iat, exp as above, sub, and
   events = {"http://schemas.openid.net/event/backchannel-logout": {}}. No nonce. Time out after 3 seconds, log a failure, and
   never stop the sign-out because of it.
3. A link "Open the app" to https://your-app.com/sso where users look for it.

Use a maintained JWT library, not your own signing. Do not log tokens or the key. Add SSO_PRIVATE_KEY to the example
settings without a value. Write tests for: not signed in, a missing parameter, the claims, and sign-out while the other app is down.
Tell me how to make the keys, and which public key to give to the other app.
```

## Keycloak

Way A, without code. In your realm, under **Clients**, choose **Create client**:

| Setting | Value |
| --- | --- |
| Client type, ID | OpenID Connect, `alterbyte` |
| Client authentication | On |
| Valid redirect URIs | `https://your-app.com/api/auth/callback/sso` |
| Backchannel logout URL | `https://your-app.com/api/sso/logout` |
| Backchannel logout session required | On |

The secret is under **Credentials**. `SSO_ISSUER` is `https://<keycloak>/realms/<realm>`. Turn on **Verify email** in the realm: who did not
confirm the address is refused.

## Laravel

`composer require firebase/php-jwt`, and `SSO_PRIVATE_KEY` in `.env`, read in `config/services.php` as `sso.key`.

```php
// app/Services/AppSso.php
namespace App\Services;

use Firebase\JWT\JWT;
use Illuminate\Support\Facades\Http;

class AppSso
{
    const APP = 'https://your-app.com';

    private function sign(array $claims): string
    {
        $key = str_replace('\n', "\n", config('services.sso.key'));
        return JWT::encode($claims + ['aud' => self::APP, 'iat' => time(), 'exp' => time() + 60], $key, 'RS256');
    }

    public function address($user, string $state, string $challenge): string
    {
        $token = $this->sign([
            'sub' => (string) $user->id, 'email' => $user->email, 'name' => $user->name,
            'email_verified' => $user->hasVerifiedEmail(), 'nonce' => $challenge,
        ]);
        return self::APP . '/api/auth/callback/sso?' . http_build_query(['code' => $token, 'state' => $state]);
    }

    public function signOut($user): void
    {
        $events = ['http://schemas.openid.net/event/backchannel-logout' => new \stdClass()];
        rescue(fn () => Http::asForm()->timeout(3)->post(self::APP . '/api/sso/logout', [
            'logout_token' => $this->sign(['sub' => (string) $user->id, 'events' => $events]),
        ]));
    }
}

// routes/web.php
Route::get('/sso/app', function (Request $request, AppSso $sso) {
    $data = $request->validate(['state' => 'required|string', 'code_challenge' => 'required|string']);
    return redirect()->away($sso->address($request->user(), $data['state'], $data['code_challenge']));
})->middleware('auth');

// app/Providers/AppServiceProvider.php, in boot()
Event::listen(fn (\Illuminate\Auth\Events\Logout $event) => $event->user && app(AppSso::class)->signOut($event->user));
```

## WordPress

A small plugin, with `firebase/php-jwt` from Composer. Put the key in `wp-config.php`: `define('SSO_PRIVATE_KEY', '…');`

```php
<?php
/* Plugin Name: Sign in to the app */
require __DIR__ . '/vendor/autoload.php';
const SSO_APP = 'https://your-app.com';

function sso_sign(array $claims): string {
    return Firebase\JWT\JWT::encode($claims + ['aud' => SSO_APP, 'iat' => time(), 'exp' => time() + 60], str_replace('\n', "\n", SSO_PRIVATE_KEY), 'RS256');
}

// SSO_LOGIN_URL of the app: https://company.com/wp-json/sso/app is not possible, because it does not know who is signed in.
// Use https://company.com/?sso-app=1
add_action('template_redirect', function () {
    if (!isset($_GET['sso-app'])) return;
    if (!is_user_logged_in()) auth_redirect();
    if (empty($_GET['state']) || empty($_GET['code_challenge'])) wp_die('Open the app again.', '', 400);
    $user = wp_get_current_user();
    $token = sso_sign([
        'sub' => (string) $user->ID, 'email' => $user->user_email, 'name' => $user->display_name,
        // WordPress does not confirm addresses by itself. Keep true only if you make the accounts, or a plugin confirms them.
        'email_verified' => true, 'nonce' => wp_unslash($_GET['code_challenge']),
    ]);
    nocache_headers();
    wp_redirect(SSO_APP . '/api/auth/callback/sso?' . http_build_query(['code' => $token, 'state' => wp_unslash($_GET['state'])]));
    exit;
});

add_action('wp_logout', function ($user_id) {
    $events = ['http://schemas.openid.net/event/backchannel-logout' => new stdClass()];
    wp_remote_post(SSO_APP . '/api/sso/logout', ['timeout' => 3, 'body' => ['logout_token' => sso_sign(['sub' => (string) $user_id, 'events' => $events])]]);
});
```

## Next.js

`npm install jose`. `getUser` is your own way to know who is signed in: Better Auth, Auth.js or another.

```ts
// lib/app-sso.ts
import "server-only";
import { importPKCS8, SignJWT } from "jose";

const APP = "https://your-app.com";

async function sign(claims: Record<string, unknown>) {
  const key = await importPKCS8(process.env.SSO_PRIVATE_KEY!.replaceAll("\\n", "\n"), "RS256");
  return new SignJWT(claims).setProtectedHeader({ alg: "RS256" }).setAudience(APP).setIssuedAt().setExpirationTime("60s").sign(key);
}

export async function getAppAddress(user: { id: string; email: string; name: string; emailVerified: boolean }, state: string, challenge: string) {
  const code = await sign({ sub: user.id, email: user.email, name: user.name, email_verified: user.emailVerified, nonce: challenge });
  return `${APP}/api/auth/callback/sso?${new URLSearchParams({ code, state })}`;
}

/** Call it where you sign people out. */
export async function signOutOfApp(userId: string) {
  const token = await sign({ sub: userId, events: { "http://schemas.openid.net/event/backchannel-logout": {} } });
  await fetch(`${APP}/api/sso/logout`, { method: "POST", body: new URLSearchParams({ logout_token: token }), signal: AbortSignal.timeout(3000) }).catch(console.error);
}

// app/sso/app/route.ts
export async function GET(request: NextRequest) {
  const { searchParams, pathname, search } = request.nextUrl;
  const [state, challenge] = [searchParams.get("state"), searchParams.get("code_challenge")];
  if (!state || !challenge) return new Response("Open the app again.", { status: 400 });
  const user = await getUser();
  if (!user) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname + search)}`, request.url));
  return NextResponse.redirect(await getAppAddress(user, state, challenge));
}
```

## Firebase

Firebase only knows in the browser who is signed in. So a page asks for the proof, and a function checks
and signs. `SSO_LOGIN_URL` is the page: `https://company.com/sso-app.html`.

```ts
// functions/src/index.ts, with `npm install jose` and the secret SSO_PRIVATE_KEY
export const appSso = onCall({ secrets: ["SSO_PRIVATE_KEY"] }, async ({ auth, data }) => {
  if (!auth) throw new HttpsError("unauthenticated", "Sign in first");
  const { uid, token } = auth;
  if (data.signOut) return void (await signOutOfApp(uid));
  const user = { id: uid, email: token.email!, name: token.name ?? "", emailVerified: token.email_verified === true };
  return { address: await getAppAddress(user, String(data.state), String(data.challenge)) };
});
```

`getAppAddress` and `signOutOfApp` are those of the Next.js example, without `server-only`.

```ts
// The script of sso-app.html
const appSso = httpsCallable(getFunctions(), "appSso");
const query = new URLSearchParams(location.search);
onAuthStateChanged(getAuth(), async (user) => {
  if (!user) return void (location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}`);
  const { data } = await appSso({ state: query.get("state"), challenge: query.get("code_challenge") });
  location.replace(data.address);
});

// Where people sign out, before signOut(getAuth())
await appSso({ signOut: true }).catch(console.error);
```

After each of these, check it: open the link while signed in, open it while signed out, and sign out there.
