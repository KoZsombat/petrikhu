import { Check, Eye, EyeOff, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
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
} from "@petrikhu/ui";
import { useFieldErrors } from "../components/auth-ui";
import { ImageField } from "../components/ImageField";
import {
  createTeacher,
  deleteTeacher,
  errorMessage,
  listTeachers,
  updateTeacher,
} from "../lib/api";
import { usePermissions } from "../lib/permissions";
import { safeMediaReference } from "@petrikhu/contracts";
import { teacherInputSchema, type Teacher, type TeacherInput } from "../lib/schemas";
import {
  actions,
  checkbox,
  code,
  empty,
  form,
  formRow,
  page,
  panelTitle,
  table,
  tableWrap,
  td,
  th,
} from "../lib/ui";

const emptyDraft: TeacherInput = {
  name: "",
  role: "",
  email: null,
  room: null,
  photo: null,
  sortOrder: 0,
  published: true,
};

export function TeachersPage() {
  const permissions = usePermissions();
  const canManage = permissions.has("teachers.manage");

  const [teachers, setTeachers] = useState<Teacher[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<TeacherInput>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const { errors: fieldErrors, apply, clear } = useFieldErrors();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const refresh = async () => {
    try {
      setError(null);
      setTeachers(await listTeachers());
    } catch (cause) {
      setTeachers((current) => current ?? []);
      setError(errorMessage(cause, "Betöltési hiba"));
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const close = () => {
    setFormOpen(false);
    setDraft(emptyDraft);
    setEditingId(null);
    clear();
    setSubmitError(null);
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    clear();

    const parsed = teacherInputSchema.safeParse(draft);
    if (!parsed.success) {
      apply(parsed.error);
      return;
    }

    setSaving(true);
    try {
      if (editingId) await updateTeacher(editingId, parsed.data);
      else await createTeacher(parsed.data);
      close();
      await refresh();
    } catch (cause) {
      setSubmitError(errorMessage(cause, "Mentési hiba"));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (teacher: Teacher) => {
    setEditingId(teacher.id);
    setDraft({
      name: teacher.name,
      role: teacher.role,
      email: teacher.email,
      room: teacher.room,
      photo: teacher.photo,
      sortOrder: teacher.sortOrder,
      published: teacher.published,
    });
    clear();
    setSubmitError(null);
    setFormOpen(true);
  };

  const togglePublished = async (teacher: Teacher) => {
    try {
      await updateTeacher(teacher.id, { published: !teacher.published });
      await refresh();
    } catch (cause) {
      setError(errorMessage(cause, "Hiba"));
    }
  };

  const remove = async (teacher: Teacher) => {
    if (!window.confirm(`Törlöd: „${teacher.name}”?`)) return;
    try {
      await deleteTeacher(teacher.id);
      await refresh();
    } catch (cause) {
      setError(errorMessage(cause, "Hiba"));
    }
  };

  return (
    <div className={page}>
      <PageHeader
        eyebrow="Intézmény"
        title="Tanárok"
        subtitle={teachers ? `${teachers.length} tanár` : "Betöltés…"}
      >
        {canManage ? (
          <Button variant="primary" type="button" onClick={() => { setDraft(emptyDraft); setEditingId(null); setFormOpen(true); }}>
            <Plus className="size-4" aria-hidden /> Új tanár
          </Button>
        ) : null}
      </PageHeader>

      <FormError>{error}</FormError>

      <Panel>
        <h2 className={panelTitle}>Tanári kar</h2>
        {teachers === null ? (
          <p className={empty}><Loader2 className="mx-auto mb-1 size-4 animate-spin" /> Betöltés…</p>
        ) : teachers.length === 0 ? (
          <p className={empty}>Még nincs tanár.</p>
        ) : (
          <div className={tableWrap}>
            <table className={table}>
              <thead>
                <tr>
                  <th className={th}>Név</th>
                  <th className={th}>Munkakör</th>
                  <th className={th}>Elérhetőség</th>
                  <th className={th}>Állapot</th>
                  <th className={th} aria-label="Műveletek" />
                </tr>
              </thead>
              <tbody>
                {teachers.map((teacher) => (
                  <tr key={teacher.id}>
                    <td className={td}>
                      <div className="flex items-center gap-2.5">
                        <img
                          className="size-9 rounded-xl bg-petriktint object-cover"
                          src={safeMediaReference(teacher.photo) ?? "/img/teacher-placeholder.png"}
                          alt=""
                          loading="lazy"
                          decoding="async"
                        />
                        <strong data-no-translate>{teacher.name}</strong>
                      </div>
                    </td>
                    <td className={td}><span data-no-translate>{teacher.role}</span></td>
                    <td className={td}>
                      <div data-no-translate>{teacher.email}</div>
                      <div className={code} data-no-translate>{teacher.room}</div>
                    </td>
                    <td className={td}>
                      <Badge variant={teacher.published ? "live" : "neutral"}>
                        {teacher.published ? "Publikált" : "Rejtett"}
                      </Badge>
                    </td>
                    <td className={td}>
                      <div className={actions}>
                        {canManage ? (
                          <>
                            <Button variant="icon" type="button" title="Szerkesztés" aria-label="Szerkesztés" onClick={() => startEdit(teacher)}>
                              <Pencil className="size-3.5" aria-hidden />
                            </Button>
                            <Button variant="icon" type="button" title={teacher.published ? "Elrejtés" : "Publikálás"} aria-label={teacher.published ? "Elrejtés" : "Publikálás"} onClick={() => void togglePublished(teacher)}>
                              {teacher.published ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
                            </Button>
                            <Button variant="iconDanger" type="button" title="Törlés" aria-label="Törlés" onClick={() => void remove(teacher)}>
                              <Trash2 className="size-3.5" aria-hidden />
                            </Button>
                          </>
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

      <Dialog open={formOpen} title={editingId ? "Tanár szerkesztése" : "Új tanár"} onClose={close}>
        <form className={form} onSubmit={handleSubmit} noValidate>
          <FormError>{submitError}</FormError>

          <div className={formRow}>
            <Field label="Név" error={fieldErrors.name} errorId="teacher-name-error">
              <Input
                value={draft.name}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "teacher-name-error" : undefined}
                onChange={(event) => setDraft((c) => ({ ...c, name: event.target.value }))}
              />
            </Field>
            <Field label="Munkakör / tantárgy" error={fieldErrors.role} errorId="teacher-role-error">
              <Input
                value={draft.role}
                aria-invalid={Boolean(fieldErrors.role)}
                aria-describedby={fieldErrors.role ? "teacher-role-error" : undefined}
                onChange={(event) => setDraft((c) => ({ ...c, role: event.target.value }))}
              />
            </Field>
          </div>

          <div className={formRow}>
            <Field label="E-mail" error={fieldErrors.email} errorId="teacher-email-error">
              <Input
                value={draft.email ?? ""}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "teacher-email-error" : undefined}
                onChange={(event) => setDraft((c) => ({ ...c, email: event.target.value || null }))}
              />
            </Field>
            <Field label="Terem" error={fieldErrors.room} errorId="teacher-room-error">
              <Input
                value={draft.room ?? ""}
                aria-invalid={Boolean(fieldErrors.room)}
                aria-describedby={fieldErrors.room ? "teacher-room-error" : undefined}
                onChange={(event) => setDraft((c) => ({ ...c, room: event.target.value || null }))}
              />
            </Field>
          </div>

          <Field as="div" label="Fotó" error={fieldErrors.photo} errorId="teacher-photo-error">
            <ImageField value={draft.photo} onChange={(photo) => setDraft((c) => ({ ...c, photo }))} />
          </Field>

          <div className={formRow}>
            <Field label="Sorrend" error={fieldErrors.sortOrder} errorId="teacher-sort-error">
              <Input
                type="number"
                min={0}
                value={draft.sortOrder}
                aria-invalid={Boolean(fieldErrors.sortOrder)}
                aria-describedby={fieldErrors.sortOrder ? "teacher-sort-error" : undefined}
                onChange={(event) => setDraft((c) => ({ ...c, sortOrder: Number(event.target.value) || 0 }))}
              />
            </Field>
            <label className={`${checkbox} self-end`}>
              <input type="checkbox" checked={draft.published} onChange={(event) => setDraft((c) => ({ ...c, published: event.target.checked }))} />
              Publikált
            </label>
          </div>

          <Button variant="primary" type="submit" disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
            {editingId ? "Mentés" : "Tanár létrehozása"}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
