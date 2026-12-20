"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { CircleCheck, Loader2 } from "lucide-react";
import { Button, DescriptionList, EmptyState, Stepper } from "@/components/ui";
import { categories, steps, supplierSchema, terms, type Supplier } from "./schema";
import { WizardFields } from "./WizardFields";

const empty: Supplier = {
  company: "",
  email: "",
  country: "",
  taxId: "",
  terms: "30",
  categories: [],
};

export function SupplierWizard() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const form = useForm<Supplier>({
    resolver: zodResolver(supplierSchema),
    defaultValues: empty,
  });
  const { isSubmitting } = form.formState;
  const isReview = step === steps.length - 1;

  async function next() {
    if (await form.trigger(steps[step].fields, { shouldFocus: true })) {
      setStep(step + 1);
    }
  }

  // Replace the wait with your server action. It must check the data again.
  const submit = form.handleSubmit(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    setDone(true);
  });

  if (done) {
    return (
      <div className="space-y-6">
        <Stepper steps={steps} current={steps.length} />
        <EmptyState
          icon={CircleCheck}
          title="Supplier request sent"
          description={`${form.getValues("company")} is now waiting for approval from purchasing.`}
          action={
            <Button
              variant="outline"
              onClick={() => {
                form.reset(empty);
                setStep(0);
                setDone(false);
              }}
            >
              Add another supplier
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(event) => {
        // Enter moves to the next step; only the review sends the form.
        event.preventDefault();
        void (isReview ? submit() : next());
      }}
    >
      <Stepper
        steps={steps}
        current={step}
        status={isSubmitting ? "loading" : "active"}
      />
      <div className="min-h-64 max-w-lg space-y-4">
        <h2 className="text-[0.9375rem] font-semibold max-sm:sr-only">{steps[step].label}</h2>
        {isReview ? (
          <Review values={form.getValues()} />
        ) : (
          <WizardFields step={step} form={form} />
        )}
      </div>
      <div className="flex max-w-lg justify-between border-t border-border pt-4">
        <Button
          variant="outline"
          disabled={step === 0 || isSubmitting}
          onClick={() => setStep(step - 1)}
        >
          Back
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />}
          {isReview ? "Send request" : "Continue"}
        </Button>
      </div>
    </form>
  );
}

function Review({ values }: { values: Supplier }) {
  return (
    <DescriptionList
      items={[
        { label: "Company", value: values.company },
        { label: "Contact email", value: values.email },
        { label: "Country", value: values.country },
        { label: "Tax ID", value: values.taxId },
        {
          label: "Payment terms",
          value: terms.find((term) => term.value === values.terms)?.label,
        },
        {
          label: "Categories",
          value: categories
            .filter((category) => values.categories.includes(category.value))
            .map((category) => category.label)
            .join(", "),
        },
      ]}
    />
  );
}
