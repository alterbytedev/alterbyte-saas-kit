import type { UseFormReturn } from "react-hook-form";
import {
  Choice,
  FormError,
  FormField,
  Input,
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui";
import { categories, countries, terms, type Supplier } from "./schema";

/** Fields of one step. The form keeps the values of the steps not on screen. */
export function WizardFields({
  step,
  form,
}: {
  step: number;
  form: UseFormReturn<Supplier>;
}) {
  const { register, formState } = form;
  const { errors } = formState;

  if (step === 0) {
    return (
      <>
        <FormField id="company" label="Company name" error={errors.company?.message}>
          <Input id="company" aria-invalid={!!errors.company} {...register("company")} />
        </FormField>
        <FormField id="email" label="Contact email" error={errors.email?.message}>
          <Input id="email" type="email" aria-invalid={!!errors.email} {...register("email")} />
        </FormField>
        <FormField id="country" label="Country" error={errors.country?.message}>
          <NativeSelect
            id="country"
            className="w-full"
            aria-invalid={!!errors.country}
            {...register("country")}
          >
            <NativeSelectOption value="">Choose a country</NativeSelectOption>
            {countries.map((country) => (
              <NativeSelectOption key={country}>{country}</NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
      </>
    );
  }

  if (step === 1) {
    return (
      <>
        <FormField
          id="taxId"
          label="Tax ID"
          hint="As printed on the supplier's invoices"
          error={errors.taxId?.message}
        >
          <Input id="taxId" aria-invalid={!!errors.taxId} {...register("taxId")} />
        </FormField>
        <fieldset className="space-y-2">
          <legend className="mb-2 font-medium">Payment terms</legend>
          {terms.map((term) => (
            <Choice
              key={term.value}
              type="radio"
              value={term.value}
              label={term.label}
              description={term.description}
              {...register("terms")}
            />
          ))}
        </fieldset>
      </>
    );
  }

  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 font-medium">What will you buy from them?</legend>
      {categories.map((category) => (
        <Choice
          key={category.value}
          type="checkbox"
          value={category.value}
          label={category.label}
          {...register("categories")}
        />
      ))}
      <FormError message={errors.categories?.message} />
    </fieldset>
  );
}
