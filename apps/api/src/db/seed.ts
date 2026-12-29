import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { count, eq } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { auth } from "../auth";
import { env } from "../env";
import { user } from "./auth-schema";
import { client, db } from "./index";
import {
  documentCategories,
  documents,
  media,
  postCategories,
  posts,
  siteSettings,
  teachers,
} from "./schema";
import { DEFAULT_STUDENT_COUNT } from "@petrikhu/contracts";
import { sanitizePostHtml } from "../lib/sanitize";
import { createCredentialUser } from "../lib/user-account";
import {
  ADMIN_ACCOUNT_SETTING_KEY,
  adminResetSettingKey,
  shouldResetAdminPassword,
} from "../lib/seed-admin";
import { seedMedia, seedTeacherPhotos } from "./seed-media";
import { seedLegacyGalleries } from "./seed-galleries";
import { seedLegacyCategories } from "./seed-legacy-categories";
import { seedPostImages } from "./seed-post-images";

interface SeedTeacher {
  name: string;
  role: string;
  email: string | null;
  room: string | null;
  photo: string | null;
}

interface SeedDocument {
  slug: string;
  title: string;
  file?: string | null;
}

interface SeedDocuments {
  categories: {
    slug: string;
    title: string;
    docs: SeedDocument[];
  }[];
}

interface SeedPost {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  contentHtml: string | null;
  category: string;
  image: string | null;
  publishedAt: string;
  updatedAt: string;
}

const SEED_DIR =
  process.env.SEED_DIR ?? join(import.meta.dir, "../../seed");

const loadSeed = <T>(name: string): T | null => {
  const path = join(SEED_DIR, name);
  if (!existsSync(path)) return null;

  try {
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch (error) {
    console.warn(`Could not read seed file ${path}:`, error);
    return null;
  }
};

const teachersSeed = loadSeed<SeedTeacher[]>("teachers.json");
const documentsSeed = loadSeed<SeedDocuments>("documents.json");
const postsSeed = loadSeed<SeedPost[]>("posts.json");

const seedFilesPresent = Boolean(teachersSeed && documentsSeed && postsSeed);

const CONTENT_SEED_KEY = "content_seed_state";
const CONTENT_SEED_DONE = "done";
const CONTENT_SEED_IN_PROGRESS = "in_progress";

async function hasExistingContent(): Promise<boolean> {
  const counts = await Promise.all([
    db.select({ total: count() }).from(teachers),
    db.select({ total: count() }).from(documents),
    db.select({ total: count() }).from(documentCategories),
    db.select({ total: count() }).from(posts),
    db.select({ total: count() }).from(postCategories),
  ]);
  return counts.some(([row]) => (row?.total ?? 0) > 0);
}

async function getSiteSetting(key: string): Promise<string | null> {
  const [row] = await db
    .select({ value: siteSettings.value })
    .from(siteSettings)
    .where(eq(siteSettings.key, key))
    .limit(1);
  return row?.value ?? null;
}

async function setSiteSetting(key: string, value: string) {
  await db
    .insert(siteSettings)
    .values({ key, value })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: { value },
    });
}

const contentSeedState = () => getSiteSetting(CONTENT_SEED_KEY);

const setContentSeedState = (value: string) =>
  setSiteSetting(CONTENT_SEED_KEY, value);

const chunk = <T>(items: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
};

const slugifyCategory = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "category";

async function seedIfEmpty(table: PgTable, message: string): Promise<boolean> {
  const [{ total }] = await db.select({ total: count() }).from(table);
  if (total > 0) {
    console.log(message);
    return false;
  }
  return true;
}

async function seedPostCategories() {
  if (!postsSeed) return;
  if (!(await seedIfEmpty(postCategories, "Post categories already seeded."))) return;

  const counts = new Map<string, number>();
  for (const post of postsSeed) {
    const title = post.category?.trim() || "Hírek";
    counts.set(title, (counts.get(title) ?? 0) + 1);
  }

  const used = new Set<string>();
  const rows = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "hu"))
    .map(([title], index) => {
      const base = slugifyCategory(title);
      let slug = base;
      let suffix = 2;
      while (used.has(slug)) slug = `${base}-${suffix++}`;
      used.add(slug);
      return {
        id: slug,
        slug,
        title,
        sortOrder: index,
      };
    });

  await db.insert(postCategories).values(rows);
  console.log(`Seeded ${rows.length} post categories.`);
}

async function seedTeachers() {
  if (!teachersSeed) return;
  if (!(await seedIfEmpty(teachers, "Teachers already seeded."))) return;

  await db.insert(teachers).values(
    teachersSeed.map((teacher, index) => ({
      name: teacher.name,
      role: teacher.role,
      email: teacher.email,
      room: teacher.room,
      photo: teacher.photo,
      sortOrder: index,
    })),
  );
  console.log(`Seeded ${teachersSeed.length} teachers.`);
}

async function seedDocuments() {
  if (!documentsSeed) return;

  const [{ total }] = await db
    .select({ total: count() })
    .from(documentCategories);

  if (total === 0) {
    await db.insert(documentCategories).values(
      documentsSeed.categories.map((category, index) => ({
        id: category.slug,
        slug: category.slug,
        title: category.title,
        sortOrder: index,
      })),
    );
  }

  if (!(await seedIfEmpty(documents, "Documents already seeded."))) return;

  const rows = documentsSeed.categories.flatMap((category) =>
    category.docs.map((document, index) => ({
      categoryId: category.slug,
      slug: document.slug,
      title: document.title,
      file: document.file ?? null,
      protected: !document.file,
      sortOrder: index,
    })),
  );

  for (const batch of chunk(rows, 100)) {
    await db.insert(documents).values(batch);
  }
  console.log(`Seeded ${rows.length} documents.`);
}

async function seedPosts() {
  if (!postsSeed) return;
  if (!(await seedIfEmpty(posts, "Posts already seeded."))) return;

  const [owner] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, env.ADMIN_EMAIL.toLowerCase()))
    .limit(1);

  if (!owner) {
    console.log("Posts skipped: seeded admin account is missing.");
    return;
  }

  const rows = postsSeed.map((post) => ({
    authorId: owner.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    content: post.content,
    contentHtml: sanitizePostHtml(post.contentHtml),
    category: post.category,
    image: post.image,
    published: true,
    status: "published" as const,
    publishedAt: new Date(post.publishedAt),
    createdAt: new Date(post.publishedAt),
    updatedAt: new Date(post.updatedAt),
  }));

  for (const batch of chunk(rows, 40)) {
    await db.insert(posts).values(batch);
  }
  console.log(`Seeded ${rows.length} posts.`);
}

async function seedSettings() {
  await db
    .insert(siteSettings)
    .values({ key: "students", value: DEFAULT_STUDENT_COUNT })
    .onConflictDoNothing();
}

async function seedAdmin() {
  const email = env.ADMIN_EMAIL.toLowerCase();
  const existing = await db.query.user.findFirst({
    where: eq(user.email, email),
  });
  const context = await auth.$context;

  if (!existing) {
    const created = await createCredentialUser(
      {
        name: "Adminisztrátor",
        email,
        password: env.ADMIN_PASSWORD,
        role: "admin",
      },
      context,
    );

    await setSiteSetting(ADMIN_ACCOUNT_SETTING_KEY, created.id);
    if (env.ADMIN_RESET_PASSWORD) {
      await setSiteSetting(adminResetSettingKey(email), "done");
    }
    console.log(`Seeded admin account: ${email}`);
    return;
  }

  const seededAdminId = await getSiteSetting(ADMIN_ACCOUNT_SETTING_KEY);
  if (seededAdminId && seededAdminId !== existing.id) {
    console.warn(`Admin account skipped: ${email} is not the seeded admin.`);
    return;
  }
  if (!seededAdminId) {
    if (existing.role !== "admin") {
      console.warn(`Admin account skipped: ${email} is not a seeded admin.`);
      return;
    }
    await setSiteSetting(ADMIN_ACCOUNT_SETTING_KEY, existing.id);
  }

  if (existing.role !== "admin") {
    await context.internalAdapter.updateUser(existing.id, { role: "admin" });
  }

  const resetKey = adminResetSettingKey(email);
  if (shouldResetAdminPassword(env.ADMIN_RESET_PASSWORD, await getSiteSetting(resetKey))) {
    await context.internalAdapter.updatePassword(existing.id, env.ADMIN_PASSWORD);
    await setSiteSetting(resetKey, "done");
    console.log(`Admin password reset: ${email}`);
  } else {
    console.log(`Admin account ready: ${email}`);
  }
}

await seedAdmin();

const state = await contentSeedState();
if (state === CONTENT_SEED_DONE) {
  console.log("Content seed already complete; skipping content and legacy seeding.");
} else if (!seedFilesPresent) {
  console.log(
    `Content seed not found in ${SEED_DIR}; skipping content and legacy seeding.`,
  );
} else {
  const resuming = state === CONTENT_SEED_IN_PROGRESS;
  if (resuming || !(await hasExistingContent())) {
    if (!resuming) await setContentSeedState(CONTENT_SEED_IN_PROGRESS);
    await seedTeachers();
    await seedDocuments();
    await seedPostCategories();
    await seedPosts();
  } else {
    console.log("Existing content found; skipping content inserts.");
  }
  await seedTeacherPhotos();
  await seedMedia();
  await seedPostImages();
  await seedLegacyCategories();
  await seedLegacyGalleries();
  await setContentSeedState(CONTENT_SEED_DONE);
}

await seedSettings();

await client.end();
