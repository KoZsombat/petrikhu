import { Check, KeyRound, Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import type { SubmitEvent } from "react";
import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Dialog,
  Field,
  FormError,
  Input,
  PageHeader,
  Panel,
  Select,
} from "@petrikhu/ui";
import { useFieldErrors } from "../components/auth-ui";
import { PermissionPicker } from "../components/PermissionPicker";
import { authClient } from "../lib/auth-client";
import {
  createUser,
  deleteUser,
  errorMessage,
  getPermissionCatalog,
  listUsers,
  updateUser,
} from "../lib/api";
import { usePermissions } from "../lib/permissions";
import {
  createUserSchema,
  ROLE_LABELS,
  ROLE_VALUES,
  type AdminUser,
  type CreateUserInput,
  type PermissionCatalog,
  type Role,
} from "../lib/schemas";
import {
  actions,
  code,
  empty,
  form,
  muted,
  page,
  panelTitle,
  table,
  tableWrap,
  td,
  th,
} from "../lib/ui";

const emptyDraft: CreateUserInput = {
  name: "",
  email: "",
  password: "",
  role: "author",
  permissions: [],
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("hu-HU", { dateStyle: "medium" }).format(new Date(value));

export function UsersPage() {
  const { data: session } = authClient.useSession();
  const permissions = usePermissions();
  const currentId = session?.user.id;

  const canView = permissions.has("users.view");
  const canManage = permissions.has("users.manage");
  const canGrant = permissions.has("users.permissions");

  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [catalog, setCatalog] = useState<PermissionCatalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<CreateUserInput>(emptyDraft);
  const [formOpen, setFormOpen] = useState(false);
  const { errors: fieldErrors, apply, clear } = useFieldErrors();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [grantUser, setGrantUser] = useState<AdminUser | null>(null);
  const [grantSelection, setGrantSelection] = useState<Set<string>>(new Set());
  const [grantError, setGrantError] = useState<string | null>(null);
  const [grantSaving, setGrantSaving] = useState(false);

  const refresh = async () => {
    try {
      setError(null);
      setUsers(await listUsers());
    } catch (cause) {
      setUsers((current) => current ?? []);
      setError(errorMessage(cause, "Betöltési hiba"));
    }
  };

  useEffect(() => {
    if (!canView) return;
    void refresh();
  }, [canView]);

  useEffect(() => {
    if (!canView) return;
    let active = true;
    setCatalog(null);
    setCatalogError(null);
    void getPermissionCatalog()
      .then((result) => {
        if (active) setCatalog(result);
      })
      .catch((cause) => {
        if (active) setCatalogError(errorMessage(cause, "Jogosultságlista hiba"));
      });
    return () => {
      active = false;
    };
  }, [canView, catalogAttempt]);

  const retryCatalog = () => {
    setCatalog(null);
    setCatalogError(null);
    setCatalogAttempt((value) => value + 1);
  };

  if (!canView) {
    return (
      <div className={page}>
        <Panel>
          <h2 className={panelTitle}>Nincs jogosultság</h2>
          <p className={muted}>A felhasználók kezeléséhez `users.view` jogosultság szükséges.</p>
        </Panel>
      </div>
    );
  }

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    clear();

    const parsed = createUserSchema.safeParse(draft);
    if (!parsed.success) {
      apply(parsed.error);
      return;
    }

    setSaving(true);
    try {
      await createUser(parsed.data);
      setDraft(emptyDraft);
      setFormOpen(false);
      await refresh();
    } catch (cause) {
      setSubmitError(errorMessage(cause, "Mentési hiba"));
    } finally {
      setSaving(false);
    }
  };

  const changeRole = async (entry: AdminUser, role: Role) => {
    try {
      const updated = await updateUser(entry.id, { role });
      setUsers(
        (current) =>
          current?.map((item) => (item.id === updated.id ? updated : item)) ??
          null,
      );
      setError(null);
    } catch (cause) {
      setError(errorMessage(cause, "Hiba"));
    }
  };

  const resetPassword = async (entry: AdminUser) => {
    const password = window.prompt(`Új jelszó — ${entry.email} (min. 8 karakter)`);
    if (!password) return;
    if (password.length < 8) {
      setError("A jelszó legalább 8 karakter legyen.");
      return;
    }
    try {
      await updateUser(entry.id, { password });
      setError(null);
    } catch (cause) {
      setError(errorMessage(cause, "Hiba"));
    }
  };

  const remove = async (entry: AdminUser) => {
    if (!window.confirm(`Törlöd: ${entry.email}?`)) return;
    try {
      await deleteUser(entry.id);
      await refresh();
    } catch (cause) {
      setError(errorMessage(cause, "Hiba"));
    }
  };

  const openGrants = (entry: AdminUser) => {
    setGrantUser(entry);
    setGrantSelection(new Set(entry.permissions));
    setGrantError(null);
  };

  const saveGrants = async () => {
    if (!grantUser) return;
    setGrantSaving(true);
    setGrantError(null);
    try {
      const updated = await updateUser(grantUser.id, {
        permissions: [...grantSelection],
      });
      setUsers((current) => current?.map((item) => (item.id === updated.id ? updated : item)) ?? null);
      setGrantUser(null);
    } catch (cause) {
      setGrantError(errorMessage(cause, "Mentési hiba"));
    } finally {
      setGrantSaving(false);
    }
  };

  return (
    <div className={page}>
      <PageHeader
        eyebrow="Hozzáférés"
        title="Felhasználók"
        subtitle="Fiókok és jogosultságok kezelése."
      >
        {canManage ? (
          <Button variant="primary" type="button" onClick={() => setFormOpen(true)}>
            <Plus className="size-4" aria-hidden /> Új felhasználó
          </Button>
        ) : null}
      </PageHeader>

      <FormError>{error}</FormError>

      <Panel>
        <h2 className={panelTitle}>Fiókok</h2>

        {users === null ? (
          <p className={empty}><Loader2 className="mx-auto mb-1 size-4 animate-spin" /> Betöltés…</p>
        ) : (
          <div className={tableWrap}>
            <table className={table}>
              <thead>
                <tr>
                  <th className={th}>Név</th>
                  <th className={th}>E-mail</th>
                  <th className={th}>Szerepkör</th>
                  <th className={th}>További jogosultságok</th>
                  <th className={th}>Létrehozva</th>
                  <th className={th} aria-label="Műveletek" />
                </tr>
              </thead>
              <tbody>
                {users.map((entry) => (
                  <tr key={entry.id}>
                    <td className={td}>
                      <strong data-no-translate>{entry.name}</strong>
                      {entry.isSeededAdmin ? (
                        <div><Badge variant="pending">Rendszer-admin</Badge></div>
                      ) : null}
                    </td>
                    <td className={td}><span data-no-translate>{entry.email}</span></td>
                    <td className={td}>
                      {canManage && canGrant && !entry.isSeededAdmin && entry.id !== currentId ? (
                        <Select
                          value={entry.role}
                          aria-label={`Szerepkör — ${entry.email}`}
                          onChange={(event) => void changeRole(entry, event.target.value as Role)}
                        >
                          {ROLE_VALUES.map((role) => (
                            <option key={role} value={role}>
                              {ROLE_LABELS[role]}
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <span className={code}>{ROLE_LABELS[entry.role]}</span>
                      )}
                    </td>
                    <td className={td}>
                      <span className={code}>{entry.permissions.length} további</span>
                    </td>
                    <td className={td}>{formatDate(entry.createdAt)}</td>
                    <td className={td}>
                      <div className={actions}>
                        {canGrant ? (
                          <Button variant="icon" type="button" title="Jogosultságok" aria-label="Jogosultságok" onClick={() => openGrants(entry)}>
                            <ShieldCheck className="size-3.5" aria-hidden />
                          </Button>
                        ) : null}
                        {canManage && (!entry.isSeededAdmin || entry.id === currentId) ? (
                          <Button variant="icon" type="button" title="Jelszó visszaállítása" aria-label="Jelszó visszaállítása" onClick={() => void resetPassword(entry)}>
                            <KeyRound className="size-3.5" aria-hidden />
                          </Button>
                        ) : null}
                        {canManage ? (
                          <Button
                            variant="iconDanger"
                            type="button"
                            title="Törlés"
                            aria-label="Törlés"
                            disabled={entry.isSeededAdmin || entry.id === currentId}
                            onClick={() => void remove(entry)}
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Dialog
        open={formOpen}
        title="Új felhasználó"
        onClose={() => {
          setFormOpen(false);
          setDraft(emptyDraft);
          clear();
          setSubmitError(null);
        }}
      >
        <form className={form} onSubmit={submit} noValidate>
          <FormError>{submitError}</FormError>

          <Field label="Név" error={fieldErrors.name} errorId="user-name-error">
            <Input
              value={draft.name}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "user-name-error" : undefined}
              onChange={(event) => setDraft((c) => ({ ...c, name: event.target.value }))}
            />
          </Field>

          <Field label="E-mail" error={fieldErrors.email} errorId="user-email-error">
            <Input
              type="email"
              value={draft.email}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "user-email-error" : undefined}
              onChange={(event) => setDraft((c) => ({ ...c, email: event.target.value }))}
            />
          </Field>

          <Field label="Jelszó" error={fieldErrors.password} errorId="user-password-error">
            <Input
              type="password"
              value={draft.password}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "user-password-error" : undefined}
              onChange={(event) => setDraft((c) => ({ ...c, password: event.target.value }))}
            />
          </Field>

          <Field label="Szerepkör">
            <Select
              value={draft.role}
              onChange={(event) => setDraft((c) => ({ ...c, role: event.target.value as Role }))}
            >
              {ROLE_VALUES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </Select>
            <p className={muted}>
              A szerepkör alapértelmezett jogosultságait a lenti lista egészíti ki.
            </p>
          </Field>

          <Field as="div" label="További jogosultságok">
            <PermissionPicker
              catalog={catalog}
              value={draft.permissions}
              error={catalogError}
              onRetry={retryCatalog}
              onChange={(next) => setDraft((c) => ({ ...c, permissions: next }))}
            />
          </Field>

          <Button variant="primary" type="submit" disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
            Felhasználó létrehozása
          </Button>
        </form>
      </Dialog>

      <Dialog
        open={grantUser !== null}
        title={grantUser ? `Jogosultságok — ${grantUser.email}` : "Jogosultságok"}
        onClose={() => setGrantUser(null)}
      >
        <div className="flex flex-col gap-4">
          <p className={muted}>
            A fiók a szerepkör alapértelmezett jogosultságai mellett a kijelölt további jogosultságokkal rendelkezik. A módosítás a következő kérésnél érvényes.
          </p>

          <FormError>{grantError}</FormError>

          <PermissionPicker
            catalog={catalog}
            value={[...grantSelection]}
            error={catalogError}
            onRetry={retryCatalog}
            onChange={(next) => setGrantSelection(new Set(next))}
          />

          <Button variant="primary" type="button" disabled={grantSaving || catalog === null || catalogError !== null} onClick={() => void saveGrants()}>
            {grantSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ShieldCheck className="size-4" aria-hidden />}
            Jogosultságok mentése
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
