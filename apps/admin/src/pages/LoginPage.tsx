import { LogIn } from "lucide-react";
import { useRef } from "react";
import {
  FieldError,
  SubmitButton,
  useFieldErrors,
  useFormSubmit,
} from "../components/auth-ui";
import { authClient } from "../lib/auth-client";
import { loginSchema } from "../lib/schemas";
import { field, form, formError, input } from "../lib/ui";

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

    // Full navigation, not a client-side redirect: the SPA must bootstrap its session
    // store from the cookie that the sign-in response just set.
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

        <form className={form} onSubmit={onSubmit} noValidate>
          {submitError ? (
            <p className={formError} role="alert">
              {submitError}
            </p>
          ) : null}

          <label className={field}>
            <span>E-mail</span>
            <input
              ref={emailRef}
              className={input}
              name="email"
              type="email"
              autoComplete="username"
              placeholder="admin@petrik.hu"
              autoFocus
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "login-email-error" : undefined}
            />
            <FieldError id="login-email-error" message={errors.email} />
          </label>

          <label className={field}>
            <span>Jelszó</span>
            <input
              ref={passwordRef}
              className={input}
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? "login-password-error" : undefined}
            />
            <FieldError id="login-password-error" message={errors.password} />
          </label>

          <SubmitButton pending={pending}>
            <LogIn className="size-4" aria-hidden /> Belépés
          </SubmitButton>
        </form>

        <p className="mt-4 border-t border-line-soft pt-4 text-[12.5px] leading-relaxed text-faint">
          A kezdeti admin fiókot a szerver hozza létre az ADMIN_EMAIL és ADMIN_PASSWORD környezeti
          változókból; ez a fiók nem törölhető.
        </p>
      </div>
    </div>
  );
}
