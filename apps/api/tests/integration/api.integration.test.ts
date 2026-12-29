import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  ADMIN_ORIGIN,
  adminHeaders,
  apiRequest,
  cookieHeader,
  jsonHeaders,
} from "../helpers/integration";

const DEV_DATABASE_URL = "postgres://app:app@localhost:5432/app";
const configuredDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const databaseUrl =
  process.env.TEST_DATABASE_URL ||
  (process.env.NODE_ENV === "test" &&
  configuredDatabaseUrl &&
  configuredDatabaseUrl !== DEV_DATABASE_URL
    ? configuredDatabaseUrl
    : undefined);
const hasDatabase = Boolean(databaseUrl);

type AccountRole = "admin" | "author" | "reviewer";
type IntegrationAccount = {
  name: string;
  email: string;
  password: string;
  role: AccountRole;
};

type PostResponse = {
  id: string;
  status: string;
  published: boolean;
  publishedAt: string | null;
};

type PermissionResponse = { permissions: string[] };

type MediaResponse = {
  id: string;
  name: string;
  mime: string;
  size: number;
  url: string;
};

type DocumentResponse = {
  id: string;
  categoryId: string;
  slug: string;
  title: string;
  file: string | null;
  protected: boolean;
};

type PublicDocumentsResponse = {
  categories: {
    id: string;
    docs: { id: string; file: string | null; protected: boolean }[];
  }[];
};

const runId = crypto.randomUUID().slice(0, 8);

const accounts: Record<AccountRole, IntegrationAccount> = {
  admin: {
    name: "Integration Admin",
    email: `admin-${runId}@integration.test`,
    password: "IntegrationAdmin123!",
    role: "admin",
  },
  author: {
    name: "Integration Author",
    email: `author-${runId}@integration.test`,
    password: "IntegrationAuthor123!",
    role: "author",
  },
  reviewer: {
    name: "Integration Reviewer",
    email: `reviewer-${runId}@integration.test`,
    password: "IntegrationReviewer123!",
    role: "reviewer",
  },
};

let request: (
  path: string,
  init?: RequestInit,
) => Promise<Response> | Response;
let provisionUser: (account: IntegrationAccount) => Promise<void>;
let closeDatabase: (() => Promise<void>) | undefined;

const login = async (account: IntegrationAccount): Promise<string> => {
  const response = await request("/api/auth/sign-in/email", {
    method: "POST",
    headers: {
      origin: ADMIN_ORIGIN,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      email: account.email,
      password: account.password,
    }),
  });

  expect(response.status).toBe(200);
  const cookie = cookieHeader(response);
  expect(cookie).toContain("petrik.");
  return cookie;
};

const pngBytes = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/l5H2GQAAAABJRU5ErkJggg==",
  "base64",
);

describe.skipIf(!hasDatabase)("API integration", () => {
  beforeAll(async () => {
    if (!databaseUrl) return;

    process.env.DATABASE_URL = databaseUrl;
    process.env.NODE_ENV = "test";
    process.env.BETTER_AUTH_SECRET ??=
      "integration-test-secret-0123456789abcdef";
    process.env.BETTER_AUTH_URL = ADMIN_ORIGIN;
    process.env.ADMIN_ORIGIN = ADMIN_ORIGIN;
    process.env.PUBLIC_SITE_URL ??= "https://petrik.hu";
    process.env.ADMIN_EMAIL ??= "admin@integration.test";
    process.env.ADMIN_PASSWORD ??= "integration-password-123";

    const { app } = await import("../../src/index");
    const { auth } = await import("../../src/auth");
    const { client } = await import("../../src/db");

    request = (path, init) => apiRequest(app, path, init);
    closeDatabase = () => client.end();

    provisionUser = async (account) => {
      const context = await auth.$context;
      const created = await context.internalAdapter.createUser(
        {
          name: account.name,
          email: account.email,
          emailVerified: true,
          role: account.role,
        },
        { method: "email-password" },
      );
      if (!created) throw new Error("Failed to create integration user");

      const password = await context.password.hash(account.password);
      await context.internalAdapter.linkAccount({
        userId: created.id,
        accountId: created.id,
        providerId: "credential",
        password,
      });
    };

    await provisionUser(accounts.admin);
    await provisionUser(accounts.author);
    await provisionUser(accounts.reviewer);
  });

  afterAll(async () => {
    if (closeDatabase) await closeDatabase();
  });

  test("logs in through the admin origin and carries the session cookie", async () => {
    const response = await request("/api/auth/sign-in/email", {
      method: "POST",
      headers: {
        origin: ADMIN_ORIGIN,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: accounts.admin.email,
        password: accounts.admin.password,
      }),
    });

    expect(response.status).toBe(200);
    const cookie = cookieHeader(response);
    expect(cookie).toContain("petrik.");

    const permissionsResponse = await request("/api/me/permissions", {
      headers: adminHeaders(cookie),
    });
    expect(permissionsResponse.status).toBe(200);
    const permissions = (await permissionsResponse.json()) as PermissionResponse;
    expect(permissions.permissions).toContain("users.manage");
    expect(permissions.permissions).toContain("posts.publish");
  });

  test("rejects untrusted or missing origins on admin mutations", async () => {
    const cookie = await login(accounts.admin);
    const body = JSON.stringify({
      title: "Origin test",
      slug: `origin-test-${runId}`,
      content: "Origin test body",
    });

    const untrusted = await request("/api/admin/posts", {
      method: "POST",
      headers: {
        cookie,
        origin: "https://evil.example",
        "content-type": "application/json",
      },
      body,
    });
    expect(untrusted.status).toBe(403);
    expect(await untrusted.json()).toEqual({ error: "Forbidden origin" });

    const missing = await request("/api/admin/posts", {
      method: "POST",
      headers: {
        cookie,
        "content-type": "application/json",
      },
      body,
    });
    expect(missing.status).toBe(403);
    expect(await missing.json()).toEqual({ error: "Forbidden origin" });
  });

  test("requires a JSON content type for JSON admin mutations", async () => {
    const cookie = await login(accounts.admin);

    const response = await request("/api/admin/posts", {
      method: "POST",
      headers: {
        cookie,
        origin: ADMIN_ORIGIN,
        "content-type": "text/plain",
      },
      body: JSON.stringify({
        title: "Content type test",
        slug: `content-type-test-${runId}`,
        content: "Content type test body",
      }),
    });

    expect(response.status).toBe(415);
    expect(await response.json()).toEqual({
      error: "Content-Type must be application/json or multipart/form-data",
    });
  });

  test("creates an admin-managed user who can sign in", async () => {
    const adminCookie = await login(accounts.admin);
    const email = `created-${runId}@integration.test`;
    const password = "CreatedUser123!";

    const createdResponse = await request("/api/admin/users", {
      method: "POST",
      headers: jsonHeaders(adminCookie),
      body: JSON.stringify({
        name: "Created User",
        email,
        password,
        role: "author",
        permissions: ["posts.delete"],
      }),
    });
    expect(createdResponse.status).toBe(201);
    const created = (await createdResponse.json()) as {
      id: string;
      email: string;
      role: string;
      permissions: string[];
    };
    expect(created.email).toBe(email);
    expect(created.role).toBe("author");
    expect(created.permissions).toEqual(["posts.delete"]);

    const signedIn = await request("/api/auth/sign-in/email", {
      method: "POST",
      headers: { origin: ADMIN_ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    expect(signedIn.status).toBe(200);

    const cookie = cookieHeader(signedIn);
    const mine = await request("/api/me/permissions", {
      headers: adminHeaders(cookie),
    });
    expect(mine.status).toBe(200);
    const permissions = (await mine.json()) as PermissionResponse;
    expect(permissions.permissions).toContain("posts.delete");
  });

  test("denies admin permissions to a low-role user", async () => {
    const cookie = await login(accounts.author);

    const denied = await request("/api/admin/users", {
      headers: adminHeaders(cookie),
    });
    expect(denied.status).toBe(403);
    expect(await denied.json()).toEqual({
      error: "Forbidden: missing users.view",
    });

    const anonymous = await request("/api/admin/users", {
      headers: { origin: ADMIN_ORIGIN },
    });
    expect(anonymous.status).toBe(401);

    const mine = await request("/api/me/permissions", {
      headers: adminHeaders(cookie),
    });
    expect(mine.status).toBe(200);
    const permissions = (await mine.json()) as PermissionResponse;
    expect(permissions.permissions).toContain("posts.create");
    expect(permissions.permissions).not.toContain("users.view");
  });

  test("runs the post workflow and reports invalid and racing transitions", async () => {
    const authorCookie = await login(accounts.author);
    const reviewerCookie = await login(accounts.reviewer);
    const slug = `workflow-post-${runId}`;

    const createResponse = await request("/api/admin/posts", {
      method: "POST",
      headers: jsonHeaders(authorCookie),
      body: JSON.stringify({
        title: "Workflow post",
        slug,
        content: "Workflow post body",
      }),
    });
    expect(createResponse.status).toBe(201);
    const created = (await createResponse.json()) as PostResponse;
    expect(created.status).toBe("draft");
    expect(created.published).toBe(false);
    expect(created.publishedAt).toBeNull();

    const submitResponse = await request(
      `/api/admin/posts/${created.id}/submit`,
      {
        method: "POST",
        headers: adminHeaders(authorCookie),
      },
    );
    expect(submitResponse.status).toBe(200);
    const submitted = (await submitResponse.json()) as PostResponse;
    expect(submitted.status).toBe("pending");
    expect(submitted.published).toBe(false);

    const duplicateSubmit = await request(
      `/api/admin/posts/${created.id}/submit`,
      {
        method: "POST",
        headers: adminHeaders(authorCookie),
      },
    );
    expect(duplicateSubmit.status).toBe(409);
    expect(await duplicateSubmit.json()).toEqual({
      error: "Only a draft or a returned post can be submitted",
    });

    const approve = () =>
      request(`/api/admin/posts/${created.id}/review`, {
        method: "POST",
        headers: jsonHeaders(reviewerCookie),
        body: JSON.stringify({ decision: "approve" }),
      });

    const results = await Promise.all([approve(), approve()]);
    expect(
      results.map((response) => response.status).sort((a, b) => a - b),
    ).toEqual([200, 409]);

    const approvedResponse = results.find(
      (response) => response.status === 200,
    );
    const conflictResponse = results.find(
      (response) => response.status === 409,
    );
    if (!approvedResponse || !conflictResponse) {
      throw new Error("Expected one approving and one conflicting review");
    }

    const approved = (await approvedResponse.json()) as PostResponse;
    expect(approved.status).toBe("published");
    expect(approved.published).toBe(true);
    expect(approved.publishedAt).not.toBeNull();

    const conflictBody = (await conflictResponse.json()) as { error: string };
    expect(typeof conflictBody.error).toBe("string");

    const repeatReview = await approve();
    expect(repeatReview.status).toBe(409);
    expect(await repeatReview.json()).toEqual({
      error: "Post is not pending review",
    });

    const publicPost = await request(`/api/posts/${slug}`);
    expect(publicPost.status).toBe(200);
  });

  test("enforces protected document rules and media upload basics", async () => {
    const cookie = await login(accounts.admin);
    const form = new FormData();
    form.append(
      "file",
      new File([pngBytes], "pixel.png", { type: "image/png" }),
    );

    const upload = await request("/api/admin/media", {
      method: "POST",
      headers: adminHeaders(cookie),
      body: form,
    });
    expect(upload.status).toBe(201);
    const media = (await upload.json()) as MediaResponse;
    expect(media.mime).toBe("image/png");
    expect(media.url).toBe(`/api/media/${media.id}`);

    const mediaResponse = await request(`/api/media/${media.id}`);
    expect(mediaResponse.status).toBe(200);
    expect(mediaResponse.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await mediaResponse.arrayBuffer()).length).toBe(
      pngBytes.length,
    );

    const categorySlug = `integration-docs-${runId}`;
    const categoryResponse = await request(
      "/api/admin/document-categories",
      {
        method: "POST",
        headers: jsonHeaders(cookie),
        body: JSON.stringify({
          slug: categorySlug,
          title: "Integration Docs",
        }),
      },
    );
    expect(categoryResponse.status).toBe(201);
    const category = (await categoryResponse.json()) as { id: string };

    const protectedWithFile = await request("/api/admin/documents", {
      method: "POST",
      headers: jsonHeaders(cookie),
      body: JSON.stringify({
        categoryId: category.id,
        slug: "protected-document",
        title: "Protected document",
        file: media.url,
        protected: true,
      }),
    });
    expect(protectedWithFile.status).toBe(400);
    expect(await protectedWithFile.json()).toEqual({
      error: "A protected document cannot have a file; clear the file",
    });

    const createDocument = await request("/api/admin/documents", {
      method: "POST",
      headers: jsonHeaders(cookie),
      body: JSON.stringify({
        categoryId: category.id,
        slug: "integration-document",
        title: "Integration document",
        file: media.url,
        protected: false,
      }),
    });
    expect(createDocument.status).toBe(201);
    const document = (await createDocument.json()) as DocumentResponse;
    expect(document.file).toBe(media.url);
    expect(document.protected).toBe(false);

    const publicBefore = await request("/api/documents");
    expect(publicBefore.status).toBe(200);
    const beforeBody =
      (await publicBefore.json()) as PublicDocumentsResponse;
    const beforeDoc = beforeBody.categories
      .find((item) => item.id === category.id)
      ?.docs.find((item) => item.id === document.id);
    expect(beforeDoc?.file).toBe(media.url);
    expect(beforeDoc?.protected).toBe(false);

    const protectWithoutClearing = await request(
      `/api/admin/documents/${document.id}`,
      {
        method: "PUT",
        headers: jsonHeaders(cookie),
        body: JSON.stringify({ protected: true }),
      },
    );
    expect(protectWithoutClearing.status).toBe(400);
    expect(await protectWithoutClearing.json()).toEqual({
      error: "A protected document cannot have a file; clear the file",
    });

    const protectAndClear = await request(
      `/api/admin/documents/${document.id}`,
      {
        method: "PUT",
        headers: jsonHeaders(cookie),
        body: JSON.stringify({ protected: true, file: null }),
      },
    );
    expect(protectAndClear.status).toBe(200);
    const protectedDocument =
      (await protectAndClear.json()) as DocumentResponse;
    expect(protectedDocument.protected).toBe(true);
    expect(protectedDocument.file).toBeNull();

    const publicAfter = await request("/api/documents");
    expect(publicAfter.status).toBe(200);
    const afterBody = (await publicAfter.json()) as PublicDocumentsResponse;
    const afterDoc = afterBody.categories
      .find((item) => item.id === category.id)
      ?.docs.find((item) => item.id === document.id);
    expect(afterDoc?.protected).toBe(true);
    expect(afterDoc?.file).toBeNull();
  });
});
