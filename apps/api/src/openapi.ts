import "./zod-openapi";
import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { env } from "./env";
import { postCategoryInputSchema, postCategoryUpdateSchema } from "./types/categoryTypes";
import {
  categoryInputSchema,
  categoryUpdateSchema,
  documentInputSchema,
  documentUpdateSchema,
} from "./types/docTypes";
import {
  adminPostListQuerySchema,
  postInputSchema,
  postListQuerySchema,
  postReviewSchema,
  postStatusSchema,
  postUpdateSchema,
} from "./types/postTypes";
import { teacherInputSchema, teacherUpdateSchema } from "./types/teacherTypes";
import { settingsInputSchema } from "./types/settingsTypes";
import { createUserSchema, updateUserSchema } from "./types/userTypes";

const registry = new OpenAPIRegistry();

const Json = (schema: z.ZodTypeAny) => ({
  content: { "application/json": { schema } },
});
const JsonBody = (schema: z.ZodTypeAny) => ({
  required: true,
  content: { "application/json": { schema } },
});
const ErrorResponse = {
  description: "Error",
  content: { "application/json": { schema: z.object({ error: z.string() }) } },
};
const security = [{ cookieAuth: [] }];

const ok = (description: string, schema?: z.ZodTypeAny) =>
  schema ? { description, ...Json(schema) } : { description };

type RouteConfig = Parameters<OpenAPIRegistry["registerPath"]>[0];
type RouteRest = Omit<RouteConfig, "method" | "path" | "tags" | "summary">;

const route = (
  method: "get" | "post" | "put" | "delete",
  path: string,
  tags: string[],
  summary: string,
  rest: RouteRest,
) => registry.registerPath({ method, path, tags, summary, ...rest });

const IdParams = z.object({ id: z.string() });
const SlugParams = z.object({ slug: z.string() });

const PostActionsSchema = z.object({
  edit: z.boolean(),
  submit: z.boolean(),
  review: z.boolean(),
  delete: z.boolean(),
});

const PostHistoryEntrySchema = z.object({
  id: z.string(),
  action: z.string(),
  fromStatus: z.string().nullable(),
  toStatus: z.string().nullable(),
  note: z.string().nullable(),
  actorName: z.string().nullable(),
  createdAt: z.string(),
});

const PostSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  excerpt: z.string(),
  category: z.string(),
  image: z.string().nullable(),
  gallery: z.array(z.string()),
  published: z.boolean(),
  status: postStatusSchema,
  reviewNote: z.string().nullable(),
  authorId: z.string(),
  authorName: z.string().nullable(),
  submittedAt: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  publishedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  actions: PostActionsSchema,
});

const PostSchema = PostSummarySchema.extend({
  content: z.string(),
  contentHtml: z.string().nullable(),
  reviewerName: z.string().nullable(),
  history: z.array(PostHistoryEntrySchema),
});

const PublicPostSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  excerpt: z.string(),
  content: z.string(),
  contentHtml: z.string().nullable(),
  category: z.string(),
  image: z.string().nullable(),
  gallery: z.array(z.string()),
  publishedAt: z.string(),
  updatedAt: z.string(),
});

const PublicPostSummarySchema = PublicPostSchema.omit({
  content: true,
  contentHtml: true,
});

const PostListSchema = z.object({
  posts: z.array(PublicPostSummarySchema),
  total: z.number().int(),
});

const TeacherSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  email: z.string().nullable(),
  room: z.string().nullable(),
  photo: z.string().nullable(),
  sortOrder: z.number().int(),
  published: z.boolean(),
});
const PublicTeacherSchema = TeacherSchema.omit({ sortOrder: true, published: true });

const DocumentSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  slug: z.string(),
  title: z.string(),
  file: z.string().nullable(),
  protected: z.boolean(),
  sortOrder: z.number().int(),
});
const DocumentCategorySchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  sortOrder: z.number().int(),
  docs: z.array(DocumentSchema),
});
const LibrarySchema = z.object({ categories: z.array(DocumentCategorySchema) });

const PostCategorySchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  sortOrder: z.number().int(),
});

const MediaItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  mime: z.string(),
  size: z.number(),
  url: z.string(),
  createdAt: z.string(),
});

const AdminUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  permissions: z.array(z.string()),
  isSeededAdmin: z.boolean(),
  createdAt: z.string(),
});
const PermissionInfoSchema = z.object({
  key: z.string(),
  label: z.string(),
  group: z.string(),
});
const PermissionCatalogSchema = z.object({
  permissions: z.array(PermissionInfoSchema),
});
const MyPermissionsSchema = z.object({ permissions: z.array(z.string()) });

const SiteStatsSchema = z.object({
  teachers: z.number().int(),
  students: z.string(),
  classrooms: z.number().int().nullable(),
  labs: z.number().int().nullable(),
});
const SiteSettingsSchema = z.object({ students: z.string() });

const components = {
  Post: PostSchema,
  PostSummary: PostSummarySchema,
  PublicPost: PublicPostSchema,
  PostHistoryEntry: PostHistoryEntrySchema,
  PostList: PostListSchema,
  PostInput: postInputSchema,
  PostUpdate: postUpdateSchema,
  PostReview: postReviewSchema,
  Teacher: TeacherSchema,
  PublicTeacher: PublicTeacherSchema,
  TeacherInput: teacherInputSchema,
  TeacherUpdate: teacherUpdateSchema,
  Document: DocumentSchema,
  DocumentCategory: DocumentCategorySchema,
  DocumentLibrary: LibrarySchema,
  DocumentInput: documentInputSchema,
  DocumentUpdate: documentUpdateSchema,
  DocumentCategoryInput: categoryInputSchema,
  DocumentCategoryUpdate: categoryUpdateSchema,
  PostCategory: PostCategorySchema,
  PostCategoryInput: postCategoryInputSchema,
  PostCategoryUpdate: postCategoryUpdateSchema,
  MediaItem: MediaItemSchema,
  AdminUser: AdminUserSchema,
  CreateUser: createUserSchema,
  UpdateUser: updateUserSchema,
  PermissionInfo: PermissionInfoSchema,
  PermissionCatalog: PermissionCatalogSchema,
  MyPermissions: MyPermissionsSchema,
};

for (const [name, schema] of Object.entries(components)) {
  registry.register(name, schema);
}

registry.registerComponent("securitySchemes", "cookieAuth", {
  type: "apiKey",
  in: "cookie",
  name: "better-auth.session_token",
  description: "Admin session cookie issued by better-auth.",
});

route("get", "/api/posts", ["Posts"], "List published posts", {
  request: { query: postListQuerySchema },
  responses: { 200: ok("Published posts", PostListSchema) },
});
route("get", "/api/posts/{slug}", ["Posts"], "Get a published post by slug", {
  request: { params: SlugParams },
  responses: {
    200: ok("Post", PublicPostSchema),
    404: ErrorResponse,
  },
});
route("get", "/api/admin/posts", ["Admin posts"], "List posts; authors only see their own", {
  security,
  request: { query: adminPostListQuerySchema },
  responses: { 200: ok("Posts", z.array(PostSummarySchema)) },
});
route("get", "/api/admin/posts/{id}", ["Admin posts"], "Get one post with full content", {
  security,
  request: { params: IdParams },
  responses: { 200: ok("Post", PostSchema), 404: ErrorResponse },
});
route("post", "/api/admin/posts", ["Admin posts"], "Create a draft", {
  security,
  request: { body: JsonBody(postInputSchema) },
  responses: {
    201: ok("Created post", PostSchema),
    409: ErrorResponse,
  },
});
route("put", "/api/admin/posts/{id}", ["Admin posts"], "Update a post", {
  security,
  request: { params: IdParams, body: JsonBody(postUpdateSchema) },
  responses: {
    200: ok("Updated post", PostSchema),
    403: ErrorResponse,
    404: ErrorResponse,
    409: ErrorResponse,
  },
});
route(
  "delete",
  "/api/admin/posts/{id}",
  ["Admin posts"],
  "Delete a draft/revision you own, or a published post with posts.publish",
  {
    security,
    request: { params: IdParams },
    responses: { 204: ok("Deleted"), 403: ErrorResponse, 404: ErrorResponse },
  },
);
route(
  "post",
  "/api/admin/posts/{id}/submit",
  ["Admin posts"],
  "Submit your draft or returned post for review",
  {
    security,
    request: { params: IdParams },
    responses: {
      200: ok("Submitted post", PostSchema),
      403: ErrorResponse,
      404: ErrorResponse,
      409: ErrorResponse,
    },
  },
);
route(
  "post",
  "/api/admin/posts/{id}/review",
  ["Admin posts"],
  "Approve (publish) or reject (return for revision) a pending post",
  {
    security,
    request: { params: IdParams, body: JsonBody(postReviewSchema) },
    responses: {
      200: ok("Reviewed post", PostSchema),
      400: ErrorResponse,
      403: ErrorResponse,
      404: ErrorResponse,
      409: ErrorResponse,
    },
  },
);

route("get", "/api/teachers", ["Teachers"], "List published teachers", {
  responses: { 200: ok("Teachers", z.array(PublicTeacherSchema)) },
});
route("get", "/api/admin/teachers", ["Admin teachers"], "List all teachers", {
  security,
  responses: { 200: ok("Teachers", z.array(TeacherSchema)) },
});
route("post", "/api/admin/teachers", ["Admin teachers"], "Create a teacher", {
  security,
  request: { body: JsonBody(teacherInputSchema) },
  responses: { 201: ok("Created teacher", TeacherSchema), 409: ErrorResponse },
});
route("put", "/api/admin/teachers/{id}", ["Admin teachers"], "Update a teacher", {
  security,
  request: { params: IdParams, body: JsonBody(teacherUpdateSchema) },
  responses: {
    200: ok("Updated teacher", TeacherSchema),
    404: ErrorResponse,
    409: ErrorResponse,
  },
});
route("delete", "/api/admin/teachers/{id}", ["Admin teachers"], "Delete a teacher", {
  security,
  request: { params: IdParams },
  responses: { 204: ok("Deleted"), 404: ErrorResponse },
});

route("get", "/api/documents", ["Documents"], "List the document library", {
  responses: { 200: ok("Document library", LibrarySchema) },
});
route("get", "/api/admin/documents", ["Admin documents"], "List all documents", {
  security,
  responses: { 200: ok("Documents", z.array(DocumentSchema)) },
});
route("post", "/api/admin/documents", ["Admin documents"], "Create a document", {
  security,
  request: { body: JsonBody(documentInputSchema) },
  responses: { 201: ok("Created document", DocumentSchema), 409: ErrorResponse },
});
route("put", "/api/admin/documents/{id}", ["Admin documents"], "Update a document", {
  security,
  request: { params: IdParams, body: JsonBody(documentUpdateSchema) },
  responses: {
    200: ok("Updated document", DocumentSchema),
    404: ErrorResponse,
    409: ErrorResponse,
  },
});
route("delete", "/api/admin/documents/{id}", ["Admin documents"], "Delete a document", {
  security,
  request: { params: IdParams },
  responses: { 204: ok("Deleted"), 404: ErrorResponse },
});
route(
  "get",
  "/api/admin/document-categories",
  ["Admin documents"],
  "List document categories",
  {
    security,
    responses: { 200: ok("Categories", z.array(DocumentCategorySchema)) },
  },
);
route(
  "post",
  "/api/admin/document-categories",
  ["Admin documents"],
  "Create a document category",
  {
    security,
    request: { body: JsonBody(categoryInputSchema) },
    responses: { 201: ok("Created category", DocumentCategorySchema) },
  },
);
route(
  "put",
  "/api/admin/document-categories/{id}",
  ["Admin documents"],
  "Update a document category",
  {
    security,
    request: { params: IdParams, body: JsonBody(categoryUpdateSchema) },
    responses: { 200: ok("Updated category", DocumentCategorySchema) },
  },
);
route(
  "delete",
  "/api/admin/document-categories/{id}",
  ["Admin documents"],
  "Delete a document category",
  {
    security,
    request: { params: IdParams },
    responses: { 204: ok("Deleted"), 404: ErrorResponse },
  },
);

route("get", "/api/post-categories", ["Categories"], "List post categories", {
  responses: { 200: ok("Categories", z.array(PostCategorySchema)) },
});
route("post", "/api/admin/post-categories", ["Admin categories"], "Create a post category", {
  security,
  request: { body: JsonBody(postCategoryInputSchema) },
  responses: { 201: ok("Created category", PostCategorySchema), 409: ErrorResponse },
});
route("put", "/api/admin/post-categories/{id}", ["Admin categories"], "Rename a post category", {
  security,
  request: { params: IdParams, body: JsonBody(postCategoryUpdateSchema) },
  responses: { 200: ok("Updated category", PostCategorySchema) },
});
route(
  "delete",
  "/api/admin/post-categories/{id}",
  ["Admin categories"],
  "Delete an unused post category",
  {
    security,
    request: { params: IdParams },
    responses: { 204: ok("Deleted"), 404: ErrorResponse, 409: ErrorResponse },
  },
);

route("get", "/api/admin/media", ["Media"], "List media", {
  security,
  request: {
    query: z.object({
      kind: z.enum(["image", "document"]).optional(),
      limit: z.coerce.number().int().min(1).max(120).optional(),
      offset: z.coerce.number().int().min(0).optional(),
      q: z.string().optional(),
    }),
  },
  responses: { 200: ok("Media items", z.array(MediaItemSchema)) },
});
route("post", "/api/admin/media", ["Media"], "Upload an image or document", {
  security,
  request: {
    body: {
      required: true,
      content: {
        "multipart/form-data": {
          schema: z.object({ file: z.string() }),
        },
      },
    },
  },
  responses: { 201: ok("Created media", MediaItemSchema) },
});
route("delete", "/api/admin/media/{id}", ["Media"], "Delete media", {
  security,
  request: { params: IdParams },
  responses: { 204: ok("Deleted"), 404: ErrorResponse },
});
route("get", "/api/media/{id}", ["Media"], "Read public media bytes", {
  request: { params: IdParams },
  responses: {
    200: {
      description: "Media bytes",
      content: { "application/octet-stream": { schema: z.string() } },
    },
    404: ErrorResponse,
  },
});

route("get", "/api/me/permissions", ["Access"], "Effective permissions of the signed-in user", {
  security,
  responses: { 200: ok("Permissions", MyPermissionsSchema) },
});
route("get", "/api/admin/permissions", ["Access"], "Permission catalog", {
  security,
  responses: { 200: ok("Catalog", PermissionCatalogSchema) },
});
route("get", "/api/admin/users", ["Access"], "List accounts and their permissions", {
  security,
  responses: { 200: ok("Users", z.array(AdminUserSchema)) },
});
route("post", "/api/admin/users", ["Access"], "Create an account with permissions", {
  security,
  request: { body: JsonBody(createUserSchema) },
  responses: { 201: ok("Created user", AdminUserSchema), 409: ErrorResponse },
});
route("put", "/api/admin/users/{id}", ["Access"], "Update an account's profile, password or permissions", {
  security,
  request: { params: IdParams, body: JsonBody(updateUserSchema) },
  responses: { 200: ok("Updated user", AdminUserSchema) },
});
route("delete", "/api/admin/users/{id}", ["Access"], "Delete an account", {
  security,
  request: { params: IdParams },
  responses: { 204: ok("Deleted"), 400: ErrorResponse, 404: ErrorResponse },
});

route("get", "/api/stats", ["Public"], "Public site counters", {
  responses: { 200: ok("Counters", SiteStatsSchema) },
});
route("get", "/api/admin/settings", ["Admin settings"], "Read editable site settings", {
  security,
  responses: { 200: ok("Settings", SiteSettingsSchema) },
});
route("put", "/api/admin/settings", ["Admin settings"], "Update editable site settings", {
  security,
  request: { body: JsonBody(settingsInputSchema) },
  responses: { 200: ok("Settings", SiteSettingsSchema) },
});

route("get", "/health", ["System"], "Liveness check", {
  responses: { 200: ok("OK", z.object({ ok: z.boolean() })) },
});

const generator = new OpenApiGeneratorV31(registry.definitions);

export const openApiDocument = generator.generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Petrikhu API",
    version: "1.0.0",
    description:
      "Hono API for Petrikhu. Routes are plain handlers with Zod validation; this document is generated separately.",
  },
  servers: [{ url: env.BETTER_AUTH_URL, description: "API origin" }],
});
