"use client";

import { useState } from "react";
import Image from "next/image";
import { z } from "zod";
import { Callout, Choice, DescriptionList, FileViewer, Form, FormField, Input, SignaturePad, SubmitButton } from "@/components/ui";
import { ContentSection } from "@/components/layout/ContentSection";
import { formatDateTime } from "@/lib/utils";
import { agreement } from "../files/sample-files";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  signature: z.string().startsWith("data:image/png", "Put your signature in the box"),
  agree: z.boolean().refine((value) => value, "Tick this to sign"),
});

interface Signed {
  name: string;
  signature: string;
  at: Date;
}

/** In your feature an action saves the picture, the name, the time and the version of the document. */
export function SignAgreement() {
  const [signed, setSigned] = useState<Signed>();

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <FileViewer className="h-160" name="agreement.pdf" src={agreement} />
      {signed ? (
        <div className="space-y-4">
          <Callout variant="success"><p role="status">You signed this agreement.</p></Callout>
          <Image src={signed.signature} alt={`Signature of ${signed.name}`} width={960} height={320} unoptimized className="w-full max-w-120 rounded-lg border border-border bg-white" />
          <DescriptionList items={[{ label: "Name", value: signed.name }, { label: "Signed", value: formatDateTime(signed.at) }]} />
        </div>
      ) : (
        <ContentSection title="Sign" description="Read all three pages first.">
          <Form schema={schema} onSuccess={({ name, signature }) => setSigned({ name, signature, at: new Date() })} className="space-y-4">
            <FormField name="name" label="Full name"><Input autoComplete="name" /></FormField>
            <FormField name="signature" label="Signature"><SignaturePad /></FormField>
            <FormField name="agree" label="Agreement"><Choice type="checkbox" label="I read the agreement and sign it for Acme Ltd" /></FormField>
            <SubmitButton>Sign the agreement</SubmitButton>
          </Form>
        </ContentSection>
      )}
    </div>
  );
}
