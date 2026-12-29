import { safeMediaReference } from "@petrikhu/contracts";
import { Check, FolderPlus, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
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
import { DocumentField } from "../components/DocumentField";
import {
  createCategory,
  createDocument,
  deleteCategory,
  deleteDocument,
  errorMessage,
  listCategories,
  updateDocument,
} from "../lib/api";
import {
  categoryInputSchema,
  documentInputSchema,
  slugify,
  type Category,
  type Document,
  type DocumentInput,
} from "../lib/schemas";
import { usePermissions } from "../lib/permissions";
import {
  actions,
  checkbox,
  empty,
  form,
  formRow,
  muted,
  page,
  panelTitle,
  table,
  tableWrap,
  td,
  th,
} from "../lib/ui";

const emptyDocument: DocumentInput = {
  categoryId: "",
  slug: "",
  title: "",
  file: null,
  protected: false,
  sortOrder: 0,
};

export function DocumentsPage() {
  const permissions = usePermissions();
  const canManage = permissions.has("documents.manage");

  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [docDraft, setDocDraft] = useState<DocumentInput>(emptyDocument);
  const [docId, setDocId] = useState<string | null>(null);
  const [docOpen, setDocOpen] = useState(false);
  const {
    errors: docErrors,
    apply: applyDocErrors,
    clear: clearDocErrors,
  } = useFieldErrors();
  const [docFormError, setDocFormError] = useState<string | null>(null);
  const [savingDoc, setSavingDoc] = useState(false);

  const [category, setCategory] = useState({ title: "", slug: "", sortOrder: 0 });
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const refresh = async () => {
    try {
      setError(null);
      setCategories(await listCategories());
    } catch (cause) {
      setCategories((current) => current ?? []);
      setError(errorMessage(cause, "Betöltési hiba"));
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const closeDocument = () => {
    setDocOpen(false);
    setDocDraft(emptyDocument);
    setDocId(null);
    clearDocErrors();
    setDocFormError(null);
  };

  const submitDocument = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearDocErrors();
    setDocFormError(null);

    const parsed = documentInputSchema.safeParse(docDraft);
    if (!parsed.success) {
      applyDocErrors(parsed.error);
      return;
    }

    setSavingDoc(true);
    try {
      if (docId) await updateDocument(docId, parsed.data);
      else await createDocument(parsed.data);
      closeDocument();
      await refresh();
    } catch (cause) {
      setDocFormError(errorMessage(cause, "Mentési hiba"));
    } finally {
      setSavingDoc(false);
    }
  };

  const startEdit = (document: Document) => {
    setDocId(document.id);
    setDocDraft({
      categoryId: document.categoryId,
      slug: document.slug,
      title: document.title,
      file: document.file,
      protected: document.protected,
      sortOrder: document.sortOrder,
    });
    clearDocErrors();
    setDocFormError(null);
    setDocOpen(true);
  };

  const removeDocument = async (document: Document) => {
    if (!window.confirm(`Törlöd: „${document.title}”?`)) return;
    try {
      await deleteDocument(document.id);
      await refresh();
    } catch (cause) {
      setError(errorMessage(cause, "Hiba"));
    }
  };

  const closeCategory = () => {
    setCategoryOpen(false);
    setCategory({ title: "", slug: "", sortOrder: 0 });
    setCategoryError(null);
  };

  const submitCategory = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCategoryError(null);

    const parsed = categoryInputSchema.safeParse(category);
    if (!parsed.success) {
      setCategoryError(parsed.error.issues[0]?.message ?? "Érvénytelen kategória");
      return;
    }

    try {
      await createCategory(parsed.data);
      closeCategory();
      await refresh();
    } catch (cause) {
      setCategoryError(errorMessage(cause, "Mentési hiba"));
    }
  };

  const removeCategory = async (entry: Category) => {
    if (!window.confirm(`Törlöd a(z) „${entry.title}” kategóriát és a benne lévő ${entry.docs.length} dokumentumot?`)) return;
    try {
      await deleteCategory(entry.id);
      await refresh();
    } catch (cause) {
      setError(errorMessage(cause, "Hiba"));
    }
  };

  const allDocuments = categories?.reduce((sum, item) => sum + item.docs.length, 0) ?? 0;

  return (
    <div className={page}>
      <PageHeader
        eyebrow="Közzététel"
        title="Dokumentumok"
        subtitle={categories ? `${categories.length} kategória · ${allDocuments} dokumentum` : "Betöltés…"}
      >
        {canManage ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={() => setCategoryOpen(true)}>
              <FolderPlus className="size-4" aria-hidden /> Új kategória
            </Button>
            <Button variant="primary" type="button" onClick={() => { setDocDraft(emptyDocument); setDocId(null); setDocOpen(true); }}>
              <Plus className="size-4" aria-hidden /> Új dokumentum
            </Button>
          </div>
        ) : null}
      </PageHeader>

      <FormError>{error}</FormError>

      <Panel>
        <h2 className={panelTitle}>Dokumentumtár</h2>

        {categories === null ? (
          <p className={empty}><Loader2 className="mx-auto mb-1 size-4 animate-spin" /> Betöltés…</p>
        ) : categories.length === 0 ? (
          <p className={empty}>Még nincs kategória.</p>
        ) : (
          <div className="flex flex-col gap-6">
            {categories.map((entry) => (
              <div key={entry.id}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold">
                    <span data-no-translate>{entry.title}</span> <span className={muted}>({entry.docs.length})</span>
                  </h3>
                  {canManage ? (
                    <Button variant="iconDanger" type="button" title="Kategória törlése" aria-label="Kategória törlése" onClick={() => void removeCategory(entry)}>
                      <Trash2 className="size-3.5" aria-hidden />
                    </Button>
                  ) : null}
                </div>

                {entry.docs.length === 0 ? (
                  <p className={muted}>Nincs dokumentum ebben a kategóriában.</p>
                ) : (
                  <div className={tableWrap}>
                    <table className={table}>
                      <thead>
                        <tr>
                          <th className={th}>Cím</th>
                          <th className={th}>Fájl</th>
                          <th className={th} aria-label="Műveletek" />
                        </tr>
                      </thead>
                      <tbody>
                        {entry.docs.map((document) => (
                          <tr key={document.id}>
                            <td className={td}><span data-no-translate>{document.title}</span></td>
                            <td className={td}>
                              {document.file ? (
                                <a className="underline underline-offset-2" href={safeMediaReference(document.file) ?? undefined} target="_blank" rel="noreferrer">
                                  <span data-no-translate>{document.file}</span>
                                </a>
                              ) : (
                                <Badge>Védett</Badge>
                              )}
                            </td>
                            <td className={td}>
                              {canManage ? (
                                <div className={actions}>
                                  <Button variant="icon" type="button" title="Szerkesztés" aria-label="Szerkesztés" onClick={() => startEdit(document)}>
                                    <Pencil className="size-3.5" aria-hidden />
                                  </Button>
                                  <Button variant="iconDanger" type="button" title="Törlés" aria-label="Törlés" onClick={() => void removeDocument(document)}>
                                    <Trash2 className="size-3.5" aria-hidden />
                                  </Button>
                                </div>
                              ) : null}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Dialog open={docOpen} title={docId ? "Dokumentum szerkesztése" : "Új dokumentum"} onClose={closeDocument}>
        <form className={form} onSubmit={submitDocument} noValidate>
          <FormError>{docFormError}</FormError>

          <Field label="Kategória" error={docErrors.categoryId} errorId="document-category-error">
            <Select
              value={docDraft.categoryId}
              aria-invalid={Boolean(docErrors.categoryId)}
              aria-describedby={docErrors.categoryId ? "document-category-error" : undefined}
              onChange={(event) => setDocDraft((current) => ({ ...current, categoryId: event.target.value }))}
            >
              <option value="">Válassz kategóriát…</option>
              {categories?.map((entry) => (
                <option key={entry.id} value={entry.id}>{entry.title}</option>
              ))}
            </Select>
          </Field>

          <div className={formRow}>
            <Field label="Cím" error={docErrors.title} errorId="document-title-error">
              <Input
                value={docDraft.title}
                aria-invalid={Boolean(docErrors.title)}
                aria-describedby={docErrors.title ? "document-title-error" : undefined}
                onChange={(event) => {
                  const title = event.target.value;
                  setDocDraft((current) => ({ ...current, title, slug: current.slug === "" ? slugify(title) : current.slug }));
                }}
              />
            </Field>
            <Field label="Slug" error={docErrors.slug} errorId="document-slug-error">
              <Input
                value={docDraft.slug}
                aria-invalid={Boolean(docErrors.slug)}
                aria-describedby={docErrors.slug ? "document-slug-error" : undefined}
                onChange={(event) => setDocDraft((current) => ({ ...current, slug: event.target.value }))}
              />
            </Field>
          </div>

          <Field as="div" label="Dokumentum" error={docErrors.file} errorId="document-file-error">
            <DocumentField
              value={docDraft.file}
              onChange={(file) => setDocDraft((current) => ({ ...current, file, protected: file ? false : true }))}
            />
          </Field>

          <div className={formRow}>
            <Field label="Sorrend" error={docErrors.sortOrder} errorId="document-sort-error">
              <Input
                type="number"
                min={0}
                value={docDraft.sortOrder}
                aria-invalid={Boolean(docErrors.sortOrder)}
                aria-describedby={docErrors.sortOrder ? "document-sort-error" : undefined}
                onChange={(event) => setDocDraft((current) => ({ ...current, sortOrder: Number(event.target.value) || 0 }))}
              />
            </Field>
            <label className={`${checkbox} self-end`}>
              <input type="checkbox" checked={docDraft.protected} onChange={(event) => setDocDraft((current) => ({ ...current, protected: event.target.checked, file: event.target.checked ? null : current.file }))} />
              Védett
            </label>
          </div>

          <Button variant="primary" type="submit" disabled={savingDoc}>
            {savingDoc ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
            {docId ? "Mentés" : "Dokumentum létrehozása"}
          </Button>
        </form>
      </Dialog>

      <Dialog open={categoryOpen} title="Új kategória" onClose={closeCategory}>
        <form className={form} onSubmit={submitCategory} noValidate>
          <FormError>{categoryError}</FormError>

          <Field label="Cím">
            <Input
              value={category.title}
              onChange={(event) => {
                const title = event.target.value;
                setCategory((current) => ({ ...current, title, slug: current.slug === "" ? slugify(title) : current.slug }));
              }}
            />
          </Field>
          <Field label="Slug">
            <Input value={category.slug} onChange={(event) => setCategory((current) => ({ ...current, slug: event.target.value }))} />
          </Field>
          <Button variant="primary" type="submit">
            <FolderPlus className="size-4" aria-hidden /> Kategória létrehozása
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
