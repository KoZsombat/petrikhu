import { LogIn } from "lucide-react";
import { useRef } from "react";
import { Button, Field, FormError, Input } from "@petrikhu/ui";
import {
  useFieldErrors,
  useFormSubmit,
} from "../components/auth-ui";
import { authClient } from "../lib/auth-client";
import { loginSchema } from "../lib/schemas";

export function LoginPage() {
  const { errors, apply, clear } = useFieldErrors();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const { pending, formError: submitError, onSubmit } = useFormSubmit(async (data) => {
    clear();
    const parsed = loginSchema.safeParse({
      email: data.get("email"),
      password: data.get("password"),
    });

    if (!parsed.success) {
      apply(parsed.error);
      const invalidField = parsed.error.issues[0]?.path[0];
      if (invalidField === "email") emailRef.current?.focus();
      else if (invalidField === "password") passwordRef.current?.focus();
      return;
    }

    const { error } = await authClient.signIn.email(parsed.data);
    if (error) throw new Error(error.message || "Sikertelen bejelentkezés");

    window.location.assign("/");
  });

  return (
    <div className="grid min-h-screen place-items-center bg-cream p-6">
      <div className="w-full max-w-[400px] rounded-2xl border border-line-soft bg-surface p-8 shadow-2xl">
        <div className="mb-6">
          <img className="w-[168px]" src="/img/logo-208.png" alt="Petrik Lajos Két Tanítási Nyelvű Technikum" />
        </div>

        <h1 className="font-display text-3xl font-semibold tracking-[-0.02em]">Belépés</h1>
        <p className="mb-5 mt-1.5 text-sm text-soft">
          Adminisztrációs felület. Új fiókot csak adminisztrátor hozhat létre.
        </p>

        <form className="flex flex-col gap-3.5" onSubmit={onSubmit} noValidate>
          <FormError>{submitError}</FormError>

          <Field label="E-mail" error={errors.email} errorId="login-email-error">
            <Input
              ref={emailRef}
              name="email"
              type="email"
              autoComplete="username"
              placeholder="admin@petrik.hu"
              autoFocus
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "login-email-error" : undefined}
            />
          </Field>

          <Field label="Jelszó" error={errors.password} errorId="login-password-error">
            <Input
              ref={passwordRef}
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? "login-password-error" : undefined}
            />
          </Field>

          <Button variant="primary" block type="submit" disabled={pending}>
            <LogIn className="size-4" aria-hidden /> Belépés
          </Button>
        </form>

        <p className="mt-4 border-t border-line-soft pt-4 text-[12.5px] leading-relaxed text-faint">
          A kezdeti admin fiókot a szerver hozza létre az ADMIN_EMAIL és ADMIN_PASSWORD környezeti
          változókból; ez a fiók nem törölhető.
        </p>
      </div>
    </div>
  );
}
