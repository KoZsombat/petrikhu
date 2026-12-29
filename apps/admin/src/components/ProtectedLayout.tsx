import { Loader2, LogOut, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Navigate, Outlet, useNavigate } from "react-router";
import { authClient } from "../lib/auth-client";
import { getMyPermissions } from "../lib/api";
import { PermissionsContext } from "../lib/permissions";
import { Button, FormError } from "@petrikhu/ui";
import { LanguageSwitch } from "./LanguageSwitch";

export const ADMIN_NAV = [
  { to: "/", label: "Áttekintés", end: true, permission: "dashboard.view" },
  { to: "/posts", label: "Hírek", permission: "posts.view" },
  { to: "/teachers", label: "Tanárok", permission: "teachers.view" },
  { to: "/documents", label: "Dokumentumok", permission: "documents.view" },
  { to: "/settings", label: "Beállítások", permission: "settings.manage" },
  { to: "/users", label: "Felhasználók", permission: "users.view" },
];

const Loading = ({ text }: { text: string }) => (
  <div className="grid min-h-screen place-items-center text-[13.5px] text-soft">
    <span className="flex items-center gap-2">
      <Loader2 className="size-4 animate-spin" /> {text}
    </span>
  </div>
);

const LoadError = ({ onRetry }: { onRetry: () => void }) => (
  <div className="grid min-h-screen place-items-center px-6">
    <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl bg-surface p-8 text-center">
      <FormError className="w-full">Betöltési hiba</FormError>
      <Button type="button" onClick={onRetry}>
        <RefreshCw className="size-4" aria-hidden /> Frissítés
      </Button>
    </div>
  </div>
);

export function ProtectedLayout() {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [ready, setReady] = useState(false);
  const [permissions, setPermissions] = useState<ReadonlySet<string> | null>(null);
  const [permissionsError, setPermissionsError] = useState(false);
  const [permissionsAttempt, setPermissionsAttempt] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    void refetch().finally(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, [refetch]);

  useEffect(() => {
    if (!session?.user.id) {
      setPermissions(null);
      setPermissionsError(false);
      return;
    }

    let active = true;
    setPermissions(null);
    setPermissionsError(false);
    void getMyPermissions()
      .then((result) => {
        if (active) setPermissions(new Set(result.permissions));
      })
      .catch(() => {
        if (active) setPermissionsError(true);
      });

    return () => {
      active = false;
    };
  }, [session?.user.id, permissionsAttempt]);

  const retryPermissions = () => {
    setPermissionsError(false);
    setPermissionsAttempt((value) => value + 1);
  };

  if (isPending || !ready) {
    return <Loading text="Munkamenet ellenőrzése…" />;
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (permissionsError) {
    return <LoadError onRetry={retryPermissions} />;
  }

  if (!permissions) {
    return <Loading text="Jogosultságok betöltése…" />;
  }

  const links = ADMIN_NAV.filter((link) => permissions.has(link.permission));

  return (
    <PermissionsContext.Provider value={permissions}>
      <div className="flex min-h-screen flex-col">
        <a
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[70] focus:rounded-full focus:bg-petrikink focus:px-4 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-petrikcard"
          href="#main"
        >
          Ugrás a tartalomra
        </a>
        <header className="sticky top-0 z-50 bg-surface">
          <div className="mx-auto flex w-full max-w-[1240px] items-center gap-6 px-6 py-3">
            <a className="flex items-center gap-2.5" href="/">
              <img className="h-auto w-[150px]" src="/img/logo-208.png" alt="Petrik Lajos" />
              <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-semibold text-soft">
                Admin
              </span>
            </a>

            <div className="ml-auto flex items-center gap-3">
              <LanguageSwitch />
              <span className="text-xs text-faint" data-no-translate>{session.user.email}</span>
              <Button
                type="button"
                onClick={async () => {
                  await authClient.signOut();
                  navigate("/login", { replace: true });
                }}
              >
                <LogOut className="size-4" aria-hidden /> Kilépés
              </Button>
            </div>
          </div>

          <div className="bg-cream">
            <nav className="mx-auto flex w-full max-w-[1240px] flex-wrap items-center gap-2 px-6 py-2.5" aria-label="Admin menü">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `inline-flex items-center rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-petrikink font-semibold text-petrikcard hover:bg-petrikaccentdark"
                        : "text-soft hover:bg-tint hover:text-ink"
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1240px] flex-1 px-6 py-8 pb-16 focus:outline-none"
        >
          <Outlet />
        </main>
      </div>
    </PermissionsContext.Provider>
  );
}
