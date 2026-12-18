import type { SubmitEvent } from "react";
import { useState } from "react";
import { z } from "zod";
import { errorMessage } from "../lib/api";

type FieldErrors = Record<string, string | undefined>;

export function useFieldErrors() {
  const [errors, setErrors] = useState<FieldErrors>({});

  const apply = (error: z.ZodError) => {
    const flattened = z.flattenError(error);
    setErrors(flattened.fieldErrors as FieldErrors);
  };

  return { errors, apply, clear: () => setErrors({}) };
}

export function useFormSubmit(handler: (data: FormData) => Promise<void>) {
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const onSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setPending(true);
    try {
      await handler(new FormData(event.currentTarget));
    } catch (error) {
      setFormError(errorMessage(error, "Something went wrong"));
    } finally {
      setPending(false);
    }
  };

  return { pending, formError, onSubmit };
}
