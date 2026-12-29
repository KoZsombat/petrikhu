import {
  Check,
  History,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import type { SubmitEvent } from "react";
import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Dialog,
  Field,
  FieldError,
  FormError,
  Input,
  PageHeader,
  Panel,
  Select,
  Textarea,
} from "@petrikhu/ui";
import type { BadgeVariant } from "@petrikhu/ui";
import { useFieldErrors } from "../components/auth-ui";
import { ImageField } from "../components/ImageField";
import { RichTextEditor } from "../components/RichTextEditor";
import { usePermissions } from "../lib/permissions";
import { POST_TEMPLATES } from "../lib/postTemplates";
import {
  createPost,
  createPostCategory,
  deletePost,
  errorMessage,
  getAdminPost,
  listPostCategories,
  listPosts,
  reviewPost,
  submitPost,
  updatePost,
} from "../lib/api";
import {
  postCategoryInputSchema,
  postInputSchema,
  STATUS_LABEL,
  slugify,
  type Post,
  type PostCategory,
  type PostCategoryInput,
} from "../lib/schemas";
import {
  actions,
  code,
  empty,
  field,
  form,
  formRow,
  muted,
  page as pageClass,
  panelTitle,
  table,
  tableWrap,
  td,
  th,
} from "../lib/ui";

type Draft = {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  image: string | null;
  gallery: string[];
};

const emptyDraft: Draft = { title: "", slug: "", excerpt: "", category: "Hírek", image: null, gallery: [] };
type ReviewDecision = "approve" | "reject";

const AUDIT_LABEL: Record<string, string> = {
  created: "Létrehozva",
  updated: "Módosítva",
  submitted: "Beküldve jóváhagyásra",
  reviewer_edited: "Jóváhagyó szerkesztette",
  rejected: "Visszaküldve javításra",
  approved: "Jóváhagyva és publikálva",
  deleted: "Törölve",
};

const STATUS_BADGE: Record<Post["status"], BadgeVariant> = {
  draft: "neutral",
  pending: "pending",
  revision: "revision",
  published: "live",
};

const formatDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("hu-HU", { dateStyle: "medium" }).format(new Date(value))
    : "—";

const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat("hu-HU", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(value),
  );

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const contentToHtml = (post: Post) => {
  if (post.contentHtml) return post.contentHtml;
  const paragraphs = (post.content ?? "")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  return paragraphs.length
    ? paragraphs
        .map((paragraph) => `<p>${escapeHtml(paragraph).replaceAll("\n", "<br>")}</p>`)
        .join("")
    : "<p></p>";
};

export function PostsPage() {
  const permissions = usePermissions();
  const canCreate = permissions.has("posts.create");
  const canReview = permissions.has("posts.review");
  const canPublish = permissions.has("posts.publish");

  const [posts, setPosts] = useState<Post[] | null>(null);
  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState<PostCategoryInput>({ title: "", slug: "", sortOrder: 0 });
  const [categorySlugEdited, setCategorySlugEdited] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categorySaving, setCategorySaving] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [contentHtml, setContentHtml] = useState("<p></p>");
  const [plainText, setPlainText] = useState("");
  const [editorKey, setEditorKey] = useState(0);
  const [templateId, setTemplateId] = useState("blank");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Post | null>(null);
  const [history, setHistory] = useState<Post["history"]>([]);
  const [slugEdited, setSlugEdited] = useState(false);
  const { errors: fieldErrors, apply: applyFieldErrors, clear: clearFieldErrors } = useFieldErrors();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [review, setReview] = useState<{ post: Post; decision: ReviewDecision } | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const pageSize = 25;

  const refresh = async () => {
    try {
      setLoadError(null);
      const [postList, categoryList] = await Promise.all([
        listPosts(),
        listPostCategories().catch(() => [] as PostCategory[]),
      ]);
      setPosts(postList);
      setCategories(categoryList);
    } catch (cause) {
      setPosts((current) => current ?? []);
      setLoadError(errorMessage(cause, "Betöltési hiba"));
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const resetForm = () => {
    setDraft(emptyDraft);
    setContentHtml("<p></p>");
    setPlainText("");
    setEditing(null);
    setHistory([]);
    setTemplateId("blank");
    setSlugEdited(false);
    clearFieldErrors();
    setSubmitError(null);
    setEditorKey((value) => value + 1);
  };

  const openCreate = () => {
    resetForm();
    if (categories.length > 0) {
      setDraft((current) => ({ ...current, category: categories[0].title }));
    }
    setFormOpen(true);
  };

  const applyTemplate = (id: string) => {
    setTemplateId(id);
    const template = POST_TEMPLATES.find((entry) => entry.id === id);
    if (!template || id === "blank") return;

    setDraft((current) => ({
      ...current,
      category: categories.some((entry) => entry.title === template.category)
        ? template.category
        : current.category,
      excerpt: template.excerpt,
    }));
    setContentHtml(template.html);
    setPlainText(template.text);
    setEditorKey((value) => value + 1);
  };

  const openCategoryDialog = () => {
    setCategoryDraft({ title: "", slug: "", sortOrder: categories.length });
    setCategorySlugEdited(false);
    setCategoryError(null);
    setCategoryOpen(true);
  };

  const submitCategory = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCategoryError(null);

    const parsed = postCategoryInputSchema.safeParse(categoryDraft);
    if (!parsed.success) {
      setCategoryError(parsed.error.issues[0]?.message ?? "Érvénytelen kategória");
      return;
    }

    setCategorySaving(true);
    try {
      const created = await createPostCategory(parsed.data);
      setCategories((current) =>
        [...current, created].sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, "hu")),
      );
      setDraft((current) => ({ ...current, category: created.title }));
      setCategoryOpen(false);
    } catch (cause) {
      setCategoryError(errorMessage(cause, "Mentési hiba"));
    } finally {
      setCategorySaving(false);
    }
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    clearFieldErrors();

    const content = plainText.trim();
    const parsed = postInputSchema.safeParse({ ...draft, content, contentHtml });

    if (!parsed.success) {
      applyFieldErrors(parsed.error);
      return;
    }

    setSaving(true);
    try {
      if (editing) await updatePost(editing.id, parsed.data);
      else await createPost(parsed.data);
      resetForm();
      setFormOpen(false);
      await refresh();
    } catch (cause) {
      setSubmitError(errorMessage(cause, "Mentési hiba"));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = async (post: Post) => {
    setBusyId(post.id);
    try {
      const full = await getAdminPost(post.id);
      setEditing(full);
      setHistory(full.history ?? []);
      setSlugEdited(true);
      setDraft({
        title: full.title,
        slug: full.slug,
        excerpt: full.excerpt,
        category: full.category,
        image: full.image,
        gallery: full.gallery ?? [],
      });
      setContentHtml(contentToHtml(full));
      setPlainText(full.content ?? "");
      clearFieldErrors();
      setSubmitError(null);
      setEditorKey((value) => value + 1);
      setFormOpen(true);
    } catch (cause) {
      setLoadError(errorMessage(cause, "Hiba a hír betöltésekor"));
    } finally {
      setBusyId(null);
    }
  };

  const submitForReview = async (post: Post) => {
    setBusyId(post.id);
    try {
      await submitPost(post.id);
      await refresh();
    } catch (cause) {
      setLoadError(errorMessage(cause, "Hiba"));
    } finally {
      setBusyId(null);
    }
  };

  const openReview = (post: Post, decision: ReviewDecision) => {
    setReview({ post, decision });
    setReviewNote("");
    setReviewError(null);
  };

  const submitReview = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!review) return;

    const note = reviewNote.trim();
    if (review.decision === "reject" && !note) {
      setReviewError("A visszaküldéshez indoklás kötelező.");
      return;
    }

    setReviewError(null);
    setReviewSaving(true);
    try {
      await reviewPost(review.post.id, review.decision, note || undefined);
      setReview(null);
      await refresh();
    } catch (cause) {
      setReviewError(errorMessage(cause, "Hiba"));
    } finally {
      setReviewSaving(false);
    }
  };

  const remove = async (post: Post) => {
    if (!window.confirm(`Törlöd: „${post.title}”?`)) return;
    setBusyId(post.id);
    try {
      await deletePost(post.id);
      await refresh();
    } catch (cause) {
      setLoadError(errorMessage(cause, "Hiba"));
    } finally {
      setBusyId(null);
    }
  };

  const needle = query.trim().toLowerCase();
  const matches = (post: Post) =>
    !needle ||
    post.title.toLowerCase().includes(needle) ||
    post.slug.toLowerCase().includes(needle) ||
    post.category.toLowerCase().includes(needle) ||
    (post.authorName ?? "").toLowerCase().includes(needle);

  const queue = (posts ?? []).filter((post) => post.status === "pending").filter(matches);
  const tablePosts = (posts ?? []).filter(
    (post) => (canReview ? post.status !== "pending" : true) && matches(post),
  );
  const totalPages = Math.max(1, Math.ceil(tablePosts.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const shown = tablePosts.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const renderActions = (post: Post) => (
    <div className={actions}>
      {post.actions.edit ? (
        <Button
          variant="icon"
          type="button"
          title="Szerkesztés"
          aria-label="Szerkesztés"
          disabled={busyId === post.id}
          onClick={() => void startEdit(post)}
        >
          <Pencil className="size-3.5" aria-hidden />
        </Button>
      ) : null}
      {post.actions.submit ? (
        <Button
          variant="icon"
          type="button"
          title="Beküldés jóváhagyásra"
          aria-label="Beküldés jóváhagyásra"
          disabled={busyId === post.id}
          onClick={() => void submitForReview(post)}
        >
          <Send className="size-3.5" aria-hidden />
        </Button>
      ) : null}
      {post.actions.review ? (
        <>
          {canPublish ? (
            <Button
              variant="icon"
              type="button"
              title="Jóváhagyás és publikálás"
              aria-label="Jóváhagyás és publikálás"
              disabled={busyId === post.id}
              onClick={() => openReview(post, "approve")}
            >
              <Check className="size-3.5" aria-hidden />
            </Button>
          ) : null}
          <Button
            variant="icon"
            type="button"
            title="Visszaküldés javításra"
            aria-label="Visszaküldés javításra"
            disabled={busyId === post.id}
            onClick={() => openReview(post, "reject")}
          >
            <RotateCcw className="size-3.5" aria-hidden />
          </Button>
        </>
      ) : null}
      {post.actions.delete ? (
        <Button
          variant="iconDanger"
          type="button"
          title="Törlés"
          aria-label="Törlés"
          disabled={busyId === post.id}
          onClick={() => void remove(post)}
        >
          <Trash2 className="size-3.5" aria-hidden />
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className={pageClass}>
      <PageHeader
        eyebrow="Tartalom"
        title="Hírek"
        subtitle={
          posts
            ? `${posts.length} hír · ${posts.filter((entry) => entry.status === "pending").length} jóváhagyásra vár`
            : "Betöltés…"
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => void refresh()}>
            <RefreshCw className="size-4" aria-hidden /> Frissítés
          </Button>
          {canCreate ? (
            <Button variant="primary" type="button" onClick={openCreate}>
              <Plus className="size-4" aria-hidden /> Új hír
            </Button>
          ) : null}
        </div>
      </PageHeader>

      <FormError>{loadError}</FormError>

      {!canReview && canCreate ? (
        <p className={muted}>
          Új hírt piszkozatként hozhatsz létre, majd beküldheted jóváhagyásra. Beküldés után a hír
          zárolt; visszaküldés esetén a vezetői indoklás mellett szerkesztheted újra.
        </p>
      ) : null}

      <label className="flex max-w-sm flex-col gap-1 text-[12.5px] font-semibold text-soft">
        <span className={muted}>Keresés</span>
        <span className="flex items-center gap-2">
          <Search className="size-3.5 text-faint" aria-hidden />
          <Input
            className="bg-surface"
            type="search"
            value={query}
            placeholder="Cím / slug / kategória / szerző"
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
        </span>
      </label>

      {canReview ? (
        <Panel>
          <h2 className={panelTitle}>Jóváhagyási sor</h2>
          {queue.length === 0 ? (
            <p className={empty}>Nincs jóváhagyásra váró hír.</p>
          ) : (
            <div className={tableWrap}>
              <table className={table}>
                <thead>
                  <tr>
                    <th className={th}>Cím</th>
                    <th className={th}>Szerző</th>
                    <th className={th}>Kategória</th>
                    <th className={th}>Beküldve</th>
                    <th className={th} aria-label="Műveletek" />
                  </tr>
                </thead>
                <tbody>
                  {queue.map((post) => (
                    <tr key={post.id}>
                      <td className={td}>
                        <strong data-no-translate>{post.title}</strong>
                        <div className={code} data-no-translate>/{post.slug}</div>
                      </td>
                      <td className={td}><span data-no-translate>{post.authorName ?? "—"}</span></td>
                      <td className={td}><span data-no-translate>{post.category}</span></td>
                      <td className={td}>{formatDate(post.submittedAt)}</td>
                      <td className={td}>{renderActions(post)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      ) : null}

      <Panel>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className={`${panelTitle} mb-0`}>{canReview ? "Összes hír" : "Saját hírek"}</h2>
        </div>

        {posts === null ? (
          <p className={empty}>
            <Loader2 className="mx-auto mb-1 size-4 animate-spin" /> Betöltés…
          </p>
        ) : tablePosts.length === 0 ? (
          <p className={empty}>Még nincs hír.</p>
        ) : (
          <div className={tableWrap}>
            <table className={table}>
              <thead>
                <tr>
                  <th className={th}>Cím</th>
                  <th className={th}>Szerző</th>
                  <th className={th}>Kategória</th>
                  <th className={th}>Állapot</th>
                  <th className={th}>Dátum</th>
                  <th className={th} aria-label="Műveletek" />
                </tr>
              </thead>
              <tbody>
                {shown.map((post) => (
                  <tr key={post.id}>
                    <td className={td}>
                      <strong data-no-translate>{post.title}</strong>
                      <div className={code} data-no-translate>/{post.slug}</div>
                      {post.status === "revision" && post.reviewNote ? (
                        <div className={code}>Visszaküldve: <span data-no-translate>{post.reviewNote}</span></div>
                      ) : null}
                    </td>
                    <td className={td}><span data-no-translate>{post.authorName ?? "—"}</span></td>
                    <td className={td}><span data-no-translate>{post.category}</span></td>
                    <td className={td}>
                      <Badge variant={STATUS_BADGE[post.status]}>{STATUS_LABEL[post.status]}</Badge>
                    </td>
                    <td className={td}>{formatDate(post.publishedAt ?? post.createdAt)}</td>
                    <td className={td}>{renderActions(post)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tablePosts.length > pageSize ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className={muted}>
              {tablePosts.length} találat · {currentPage}/{totalPages}. oldal
            </span>
            <div className="flex items-center gap-2">
              <Button type="button" disabled={currentPage <= 1} onClick={() => setPage((v) => Math.max(1, v - 1))}>
                Előző
              </Button>
              <Button type="button" disabled={currentPage >= totalPages} onClick={() => setPage((v) => Math.min(totalPages, v + 1))}>
                Következő
              </Button>
            </div>
          </div>
        ) : null}
      </Panel>

      <Dialog
        open={formOpen}
        title={editing ? "Hír szerkesztése" : "Új hír"}
        onClose={() => {
          setFormOpen(false);
          resetForm();
        }}
      >
        <form className={form} onSubmit={handleSubmit} noValidate>
          <FormError>{submitError}</FormError>

          {editing?.status === "revision" ? (
            <FormError>
              <strong>Javításra visszaküldve.</strong>
              {editing.reviewNote ? <> Indoklás: {editing.reviewNote}</> : null} Javítás után a lista
              nézetben küldheted be újra.
            </FormError>
          ) : null}

          {!editing ? (
            <Field label="Sablon">
              <Select value={templateId} onChange={(event) => applyTemplate(event.target.value)}>
                {POST_TEMPLATES.map((template) => (
                  <option key={template.id} value={template.id}>{template.label}</option>
                ))}
              </Select>
            </Field>
          ) : null}

          <Field label="Cím" error={fieldErrors.title}>
            <Input
              value={draft.title}
              onChange={(event) => {
                const title = event.target.value;
                setDraft((current) => ({
                  ...current,
                  title,
                  slug: slugEdited ? current.slug : slugify(title),
                }));
              }}
            />
          </Field>

          <div className={formRow}>
            <Field label="Slug" error={fieldErrors.slug}>
              <Input
                value={draft.slug}
                onChange={(event) => {
                  setSlugEdited(true);
                  setDraft((current) => ({ ...current, slug: event.target.value }));
                }}
              />
            </Field>
            <div className={field}>
              <div className="flex items-center justify-between gap-2">
                <span>Kategória</span>
                {permissions.has("posts.update") ? (
                  <button className="text-xs font-semibold text-accent-dark underline-offset-2 hover:underline" type="button" onClick={openCategoryDialog}>
                    + Új kategória
                  </button>
                ) : null}
              </div>
              <Select
                value={draft.category}
                onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))}
              >
                {!categories.some((entry) => entry.title === draft.category) ? (
                  <option value={draft.category}>{draft.category}</option>
                ) : null}
                {categories.map((entry) => (
                  <option key={entry.id} value={entry.title}>{entry.title}</option>
                ))}
              </Select>
              <FieldError message={fieldErrors.category} />
            </div>
          </div>

          <Field label="Kivonat" error={fieldErrors.excerpt} errorId="post-excerpt-error">
            <Input
              value={draft.excerpt}
              aria-invalid={Boolean(fieldErrors.excerpt)}
              aria-describedby={fieldErrors.excerpt ? "post-excerpt-error" : undefined}
              onChange={(event) => setDraft((current) => ({ ...current, excerpt: event.target.value }))}
            />
          </Field>

          <Field as="div" label="Borítókép">
            <ImageField value={draft.image} onChange={(image) => setDraft((current) => ({ ...current, image }))} />
          </Field>

          <Field as="div" label="Tartalom" error={fieldErrors.content}>
            <RichTextEditor
              key={`${editing?.id ?? "new"}-${editorKey}`}
              initialContent={contentHtml}
              onChange={(html, text) => {
                setContentHtml(html);
                setPlainText(text);
              }}
            />
          </Field>

          {editing && history.length > 0 ? (
            <Field as="div" label="Előzmények">
              <ul className="flex flex-col gap-1.5 text-[12.5px] text-soft">
                {history.map((entry) => (
                  <li key={entry.id}>
                    {formatDateTime(entry.createdAt)} · {AUDIT_LABEL[entry.action] ?? entry.action}
                    {entry.actorName ? <> · <span data-no-translate>{entry.actorName}</span></> : ""}
                    {entry.note ? <> · <span data-no-translate>{entry.note}</span></> : ""}
                  </li>
                ))}
              </ul>
            </Field>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className={muted}>
              {editing
                ? "A mentés nem változtatja meg a hír állapotát."
                : "Az új hír piszkozatként jön létre; beküldés után jóváhagyásra vár."}
            </p>
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
              {editing ? "Mentés" : "Piszkozat létrehozása"}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={review !== null}
        title={review?.decision === "approve" ? "Hír jóváhagyása" : "Visszaküldés javításra"}
        onClose={() => setReview(null)}
      >
        <form className={form} onSubmit={submitReview} noValidate>
          <FormError>{reviewError}</FormError>

          <p className="text-[13.5px] text-soft">
            <span data-no-translate>{review?.post.title}</span>
            <span className={code}> · <span data-no-translate>{review?.post.authorName ?? "ismeretlen szerző"}</span></span>
          </p>

          <Field label={review?.decision === "approve" ? "Megjegyzés (nem kötelező)" : "Indoklás (kötelező)"}>
            <Textarea
              rows={4}
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
            />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className={muted}>
              {review?.decision === "approve"
                ? "Jóváhagyás után a hír azonnal publikálásra kerül."
                : "A szerző az indoklást látja, javíthat és újraküldheti a hírt."}
            </p>
            <Button variant="primary" type="submit" disabled={reviewSaving}>
              {reviewSaving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : review?.decision === "approve" ? (
                <Check className="size-4" aria-hidden />
              ) : (
                <History className="size-4" aria-hidden />
              )}
              {review?.decision === "approve" ? "Jóváhagyás" : "Visszaküldés"}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={categoryOpen}
        title="Új kategória"
        onClose={() => setCategoryOpen(false)}
      >
        <form className={form} onSubmit={submitCategory} noValidate>
          <FormError>{categoryError}</FormError>

          <Field label="Név">
            <Input
              value={categoryDraft.title}
              onChange={(event) => {
                const title = event.target.value;
                setCategoryDraft((current) => ({
                  ...current,
                  title,
                  slug: categorySlugEdited ? current.slug : slugify(title),
                }));
              }}
            />
          </Field>

          <div className={formRow}>
            <Field label="Slug">
              <Input
                value={categoryDraft.slug}
                onChange={(event) => {
                  setCategorySlugEdited(true);
                  setCategoryDraft((current) => ({ ...current, slug: event.target.value }));
                }}
              />
            </Field>
            <Field label="Sorrend">
              <Input
                type="number"
                min={0}
                value={categoryDraft.sortOrder}
                onChange={(event) => setCategoryDraft((current) => ({ ...current, sortOrder: Number(event.target.value) || 0 }))}
              />
            </Field>
          </div>

          <Button variant="primary" type="submit" disabled={categorySaving}>
            {categorySaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
            Kategória létrehozása
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
