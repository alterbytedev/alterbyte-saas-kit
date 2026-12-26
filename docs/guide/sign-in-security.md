# Second step, passkeys and looking as someone else

Two stricter ways to sign in, and one tool to help people. Accounts, passwords and verification
need no setting; for [single sign-on](./single-sign-on.md) see its own guide.

## Turn them on

The second step and passkeys are **off** at first. A super admin switches each one under **Site settings**.
People then find it in **Account settings** and decide for themselves.

| | Second step | Passkeys |
| --- | --- | --- |
| Is | A code from an app on the phone, after the password | A fingerprint, a face, the screen lock or a security key instead of a password |
| Set up | Enter the password, scan the QR code, enter one code | Follow the browser; a name is optional |
| Phone or key lost | Use one of the backup codes shown when it was set up | Sign in with the password, and remove the passkey |
| Switched off again | People who use it keep needing it, and can turn it off themselves. Nobody new can turn it on | No new passkeys can be added |

**The second step is asked after a password only.** Signing in with a passkey or through single sign-on does
not ask for it: the passkey already proves the device, and the other website checks its own people. Does every
sign-in need a second step? Then ask for it there, or leave passkeys off.

Passkeys belong to the address of the site (`APP_URL`, or `BETTER_AUTH_URL` when set). Move to another
domain and people have to add them again.

Lost both the phone and the backup codes? There is no button for it. Someone with access to the database sets
`two_factor_enabled` of that user to false and deletes their row in `TwoFactor`.

## Look as someone else

To see what a person sees, a super admin opens them on the **Users** page and chooses **Look as** and their name.

- A bar at the top of every dashboard page says whose account you are looking at, with a button to go back.
- It ends by itself after an hour. Signing out ends both.
- Not possible for another super admin.
- Every time is written in the [activity log](./tenants.md#activity) of their tenant.

**What you do there is real**: it is saved as if the person did it. You cannot change their password,
passkeys or second step this way without their password.
