import { Loader2, Save } from "lucide-react";
import type { SubmitEvent } from "react";
import { useEffect, useState } from "react";
import { Button, Field, FormError, Input, PageHeader, Panel } from "@petrikhu/ui";
import { errorMessage, getSiteSettings, updateSiteSettings } from "../lib/api";
import { usePermissions } from "../lib/permissions";
import { form, panelTitle, page } from "../lib/ui";

export function SettingsPage() {
  const permissions = usePermissions();
  const canManage = permissions.has("settings.manage");

  const [students, setStudents] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!canManage) {
      setLoading(false);
      return;
    }

    let active = true;

    void getSiteSettings()
      .then((settings) => {
        if (active) setStudents(settings.students);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(errorMessage(cause, "Betöltési hiba"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [canManage]);

  const save = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);

    try {
      const settings = await updateSiteSettings({ students });
      setStudents(settings.students);
      setSaved(true);
    } catch (cause) {
      setError(errorMessage(cause, "Mentési hiba"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={page}>
      <PageHeader
        eyebrow="Intézmény"
        title="Beállítások"
        subtitle="A nyilvános oldal statisztikáiban megjelenő értékek."
      />

      <FormError>{error}</FormError>

      <Panel className="max-w-2xl">
        <h2 className={panelTitle}>Iskola adatai</h2>

        {!canManage ? (
          <p className="text-[13.5px] text-faint">
            A beállítások szerkesztéséhez Beállítások kezelése jogosultság szükséges.
          </p>
        ) : loading ? (
          <p className="text-[13.5px] text-faint">
            <Loader2 className="mr-1 inline size-4 animate-spin" /> Betöltés…
          </p>
        ) : (
          <form className={form} onSubmit={save}>
            <Field label="Diákok száma">
              <Input
                value={students}
                onChange={(event) => {
                  setStudents(event.target.value);
                  setSaved(false);
                }}
                maxLength={32}
                required
              />
            </Field>
            <p className="text-[12.5px] text-faint">
              Ez a szöveg jelenik meg a kezdőlapon és a bemutatkozás oldalon. Számot írj be, ha
              szeretnéd, hogy felszámlálással jelenjen meg.
            </p>

            <div className="flex items-center gap-3">
              <Button variant="primary" type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Save className="size-4" aria-hidden />
                )}
                Beállítások mentése
              </Button>
              {saved ? <span className="text-[13px] text-accent-dark" role="status" aria-live="polite">Mentve.</span> : null}
            </div>
          </form>
        )}
      </Panel>
    </div>
  );
}
