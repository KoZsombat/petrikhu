import { BookOpen, Check, FileText, GraduationCap, RotateCcw, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  Badge,
  Button,
  buttonClass,
  FormError,
  PageHeader,
  Panel,
} from "@petrikhu/ui";
import { usePermissions } from "../lib/permissions";
import { errorMessage, listPosts, listUsers, publicCounts, reviewPost } from "../lib/api";
import { STATUS_LABEL, type Post } from "../lib/schemas";
import {
  actions,
  code,
  muted,
  page,
  panelTitle,
  table,
  tableWrap,
  td,
  th,
} from "../lib/ui";

export function DashboardPage() {
  const permissions = usePermissions();
  const canReview = permissions.has("posts.review");
  const canPublish = permissions.has("posts.publish");
  const canWritePosts = permissions.has("posts.view");
  const canCreatePosts = permissions.has("posts.create");
  const canViewTeachers = permissions.has("teachers.view");
  const canViewDocuments = permissions.has("documents.view");
  const canViewUsers = permissions.has("users.view");
  const canManageUsers = permissions.has("users.manage");
  const canManageTeachers = permissions.has("teachers.manage");
  const canManageDocuments = permissions.has("documents.manage");

  const [counts, setCounts] = useState<{
    posts: number;
    teachers: number;
    documents: number;
    users: number | null;
  } | null>(null);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setError(null);
      const [content, users, allPosts] = await Promise.all([
        publicCounts(),
        canViewUsers ? listUsers() : Promise.resolve(null),
        canWritePosts ? listPosts() : Promise.resolve(null),
      ]);
      setCounts({ ...content, users: users?.length ?? null });
      setPosts(allPosts);
    } catch (cause) {
      setError(errorMessage(cause, "Betöltési hiba"));
    }
  };

  useEffect(() => {
    void load();
  }, [canWritePosts, canViewUsers]);

  const decide = async (post: Post, decision: "approve" | "reject") => {
    const note =
      decision === "reject"
        ? (window.prompt("Miért küldöd vissza? (kötelező)") ?? "")
        : undefined;

    if (decision === "reject" && !note?.trim()) {
      setError("A visszaküldéshez indoklás kötelező.");
      return;
    }

    try {
      await reviewPost(post.id, decision, note?.trim() || undefined);
      await load();
    } catch (cause) {
      setError(errorMessage(cause, "Hiba"));
    }
  };

  const pending = posts?.filter((post) => post.status === "pending") ?? [];

  return (
    <div className={page}>
      <PageHeader
        eyebrow="Petrik Lajos"
        title="Áttekintés"
        subtitle="Hírek, tanárok, dokumentumok és fiókok egy helyen."
      />

      <FormError>{error}</FormError>

      <section className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
        {[
          ...(canWritePosts
            ? [{ to: "/posts", value: counts?.posts, label: "Hírek", icon: FileText }]
            : []),
          ...(canViewTeachers
            ? [{ to: "/teachers", value: counts?.teachers, label: "Tanárok", icon: GraduationCap }]
            : []),
          ...(canViewDocuments
            ? [{ to: "/documents", value: counts?.documents, label: "Dokumentumok", icon: BookOpen }]
            : []),
          ...(canViewUsers
            ? [{ to: "/users", value: counts?.users, label: "Felhasználók", icon: Users }]
            : []),
        ].map((stat) => (
          <Link
            key={stat.to}
            className="rounded-3xl bg-surface px-5 py-4 transition-colors hover:bg-petrikbg"
            to={stat.to}
          >
            <p className="font-display text-[38px] font-semibold leading-none tabular-nums text-accent-dark">
              {stat.value ?? "—"}
            </p>
            <p className="mt-2 flex items-center gap-1 text-xs font-medium text-faint">
              <stat.icon className="size-3.5" aria-hidden /> {stat.label}
            </p>
          </Link>
        ))}
      </section>

      {canWritePosts ? (
        <Panel>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className={`${panelTitle} mb-0`}>
              Jóváhagyásra váró hírek <span className={muted}>({pending.length})</span>
            </h2>
            <Link className={buttonClass()} to="/posts">
              Összes hír
            </Link>
          </div>

          {posts === null ? (
            <p className={muted}>Betöltés…</p>
          ) : pending.length === 0 ? (
            <p className={muted}>Nincs jóváhagyásra váró hír.</p>
          ) : (
            <div className={tableWrap}>
              <table className={table}>
                <thead>
                  <tr>
                    <th className={th}>Cím</th>
                    <th className={th}>Kategória</th>
                    <th className={th}>Állapot</th>
                    {canReview ? <th className={th} aria-label="Műveletek" /> : null}
                  </tr>
                </thead>
                <tbody>
                  {pending.map((post) => (
                    <tr key={post.id}>
                      <td className={td}>
                        <strong data-no-translate>{post.title}</strong>
                        <div className={code} data-no-translate>/{post.slug}</div>
                      </td>
                      <td className={td}><span data-no-translate>{post.category}</span></td>
                      <td className={td}>
                        <Badge variant="pending">{STATUS_LABEL.pending}</Badge>
                      </td>
                      {canReview ? (
                        <td className={td}>
                          <div className={actions}>
                            {canPublish ? (
                              <Button
                                variant="icon"
                                type="button"
                                title="Jóváhagyás"
                                aria-label="Jóváhagyás"
                                onClick={() => void decide(post, "approve")}
                              >
                                <Check className="size-3.5" aria-hidden />
                              </Button>
                            ) : null}
                            {canReview ? (
                              <Button
                                variant="icon"
                                type="button"
                                title="Visszaküldés"
                                aria-label="Visszaküldés"
                                onClick={() => void decide(post, "reject")}
                              >
                                <RotateCcw className="size-3.5" aria-hidden />
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      ) : null}

      <Panel>
        <h2 className={panelTitle}>Gyors műveletek</h2>
        <div className="flex flex-wrap gap-2.5">
          {canCreatePosts ? (
            <Link className={buttonClass({ variant: "primary" })} to="/posts">
              Új hír
            </Link>
          ) : null}
          {canManageTeachers ? (
            <Link className={buttonClass()} to="/teachers">
              Tanár hozzáadása
            </Link>
          ) : null}
          {canManageDocuments ? (
            <Link className={buttonClass()} to="/documents">
              Dokumentum feltöltése
            </Link>
          ) : null}
          {canManageUsers ? (
            <Link className={buttonClass()} to="/users">
              Felhasználó létrehozása
            </Link>
          ) : null}
          {permissions.size <= 1 ? (
            <p className={muted}>
              A fiókodhoz még nincs hozzáférés rendelve. Kérj szerepkört egy adminisztrátortól.
            </p>
          ) : null}
        </div>
      </Panel>
    </div>
  );
}
