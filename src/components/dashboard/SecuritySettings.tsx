"use client";

import { useState } from "react";
import { SettingsBody, SettingsSection } from "@/components/layout/SettingsSection";
import { Button, Callout, CopyButton, Form, FormField, InlineCode, Input, QrCode, SubmitButton } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { passkeyNameSchema, passwordConfirmSchema, twoFactorCodeSchema } from "@/lib/validation/user";
import { parseForm, type ActionResult } from "@/lib/forms";

interface SecuritySettingsProps {
  /** Allowed by an admin in the site settings. */
  twoFactorAllowed: boolean;
  passkeyAllowed: boolean;
  /** Whether this person has a second step now. */
  hasTwoFactor: boolean;
}

/** Second step and passkeys. Each one shows only when the site allows it, or when this person already uses it. */
export function SecuritySettings({ twoFactorAllowed, passkeyAllowed, hasTwoFactor }: SecuritySettingsProps) {
  const { data: session, refetch } = authClient.useSession();
  // Until the browser has asked, what the server knew.
  const twoFactorOn = session ? session.user.twoFactorEnabled === true : hasTwoFactor;

  return (
    <>
      {(twoFactorAllowed || twoFactorOn) && (
        <SettingsSection title="Second step at sign-in" description="An app code after your password. Keep the backup codes somewhere safe.">
          <SettingsBody>
            {twoFactorOn ? (
              <DisableTwoFactor onChanged={() => refetch()} />
            ) : (
              <EnableTwoFactor onChanged={() => refetch()} />
            )}
          </SettingsBody>
        </SettingsSection>
      )}
      {passkeyAllowed && (
        <SettingsSection title="Passkeys" description="Sign in with this device, your fingerprint or a security key. No password needed.">
          <SettingsBody>
            <Passkeys />
          </SettingsBody>
        </SettingsSection>
      )}
    </>
  );
}

function DisableTwoFactor({ onChanged }: { onChanged: () => void }) {
  return (
    <Form
      schema={passwordConfirmSchema}
      action={async (formData): Promise<ActionResult> => {
        const parsed = parseForm(passwordConfirmSchema, formData);
        if (!parsed.success) return parsed;
        const { error } = await authClient.twoFactor.disable({ password: parsed.data.password });
        if (error) return { error: error.message || "Could not turn it off" };
        onChanged();
        return { success: true };
      }}
      className="grid gap-4"
    >
      <p className="text-muted-foreground">The second step is on. Enter your password to turn it off.</p>
      <FormField name="password" label="Password">
        <Input type="password" autoComplete="current-password" />
      </FormField>
      <div className="flex justify-end">
        <SubmitButton variant="outline">Turn off second step</SubmitButton>
      </div>
    </Form>
  );
}

/** Three steps: password, then the app code from the QR, then the backup codes to keep. */
function EnableTwoFactor({ onChanged }: { onChanged: () => void }) {
  const [setup, setSetup] = useState<{ totpURI: string; backupCodes: string[] } | null>(null);

  if (!setup) {
    return (
      <Form
        schema={passwordConfirmSchema}
        action={async (formData): Promise<ActionResult> => {
          const parsed = parseForm(passwordConfirmSchema, formData);
          if (!parsed.success) return parsed;
          const { data: result, error } = await authClient.twoFactor.enable({ password: parsed.data.password });
          if (error || !result || !("totpURI" in result)) return { error: error?.message || "Could not start. Check your password." };
          setSetup({ totpURI: result.totpURI, backupCodes: result.backupCodes });
          return { success: true };
        }}
        className="grid gap-4"
      >
        <p className="text-muted-foreground">Enter your password to start. Then scan a code with your authenticator app.</p>
        <FormField name="password" label="Password">
          <Input type="password" autoComplete="current-password" />
        </FormField>
        <div className="flex justify-end">
          <SubmitButton>Start</SubmitButton>
        </div>
      </Form>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <QrCode value={setup.totpURI} label="Code for your authenticator app" />
        <Form
          schema={twoFactorCodeSchema.pick({ code: true })}
          action={async (formData): Promise<ActionResult> => {
            const parsed = parseForm(twoFactorCodeSchema.pick({ code: true }), formData);
            if (!parsed.success) return parsed;
            const { error } = await authClient.twoFactor.verifyTotp({ code: parsed.data.code });
            if (error) return { error: error.message || "That code is not right" };
            onChanged();
            return { success: true };
          }}
          className="grid flex-1 gap-4"
        >
          <p className="text-muted-foreground">
            Scan the code, then enter the 6 digits your app shows. On this phone? Type this key in the app instead:{" "}
            <InlineCode>{new URL(setup.totpURI).searchParams.get("secret")}</InlineCode>
          </p>
          <FormField name="code" label="Code from the app">
            <Input inputMode="numeric" autoComplete="one-time-code" />
          </FormField>
          <div className="flex justify-end">
            <SubmitButton>Turn on</SubmitButton>
          </div>
        </Form>
      </div>
      <section aria-labelledby="backup-codes">
        <div className="flex items-center justify-between gap-4">
          <h3 id="backup-codes" className="font-medium">Backup codes</h3>
          <CopyButton text={setup.backupCodes.join("\n")} type="button" variant="outline" size="sm">Copy</CopyButton>
        </div>
        <p className="text-muted-foreground">Each works once if you lose the app. They are shown only now, so copy them before you turn it on.</p>
        <ul className="mt-2 grid grid-cols-2 gap-1 font-mono text-sm sm:grid-cols-3">
          {setup.backupCodes.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Passkeys() {
  const { data: passkeys, refetch, isPending } = authClient.useListPasskeys();
  const [error, setError] = useState<string | null>(null);

  async function remove(id: string) {
    setError(null);
    const { error: failure } = await authClient.passkey.deletePasskey({ id });
    if (failure) setError(failure.message || "Could not remove the passkey");
    refetch();
  }

  return (
    <div className="grid gap-4">
      {error && <Callout variant="destructive">{error}</Callout>}
      {!isPending && (!passkeys || passkeys.length === 0) && <p className="text-muted-foreground">No passkey yet.</p>}
      {passkeys && passkeys.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {passkeys.map((passkey) => (
            <li key={passkey.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <span>{passkey.name || "Passkey"}</span>
              <Button variant="ghost" size="sm" onClick={() => remove(passkey.id)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Form
        schema={passkeyNameSchema}
        action={async (formData): Promise<ActionResult> => {
          const parsed = parseForm(passkeyNameSchema, formData);
          if (!parsed.success) return parsed;
          const name = parsed.data.name;
          const { error: failure } = await authClient.passkey.addPasskey({ name: name || undefined });
          if (failure) return { error: failure.message || "Could not add a passkey on this device" };
          refetch();
          return { success: true };
        }}
        className="grid gap-4"
      >
        <FormField name="name" label="Name (optional)" hint="For example: my laptop">
          <Input />
        </FormField>
        <div className="flex justify-end">
          <SubmitButton>Add a passkey</SubmitButton>
        </div>
      </Form>
    </div>
  );
}
