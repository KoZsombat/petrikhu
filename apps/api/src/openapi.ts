import "./zod-openapi";
import { z } from "@petrikhu/contracts/zod";
import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
} from "@asteasolutions/zod-to-openapi";
import {
  adminPostListQuerySchema,
  adminUserSchema,
  categoryInputSchema,
  categoryUpdateSchema,
  createUserSchema,
  documentCategorySchema,
  documentInputSchema,
  documentSchema,
  documentUpdateSchema,
  librarySchema,
  mediaSchema,
  myPermissionsSchema,
  permissionCatalogSchema,
  permissionInfoSchema,
  postCategoryInputSchema,
  postCategorySchema,
  postCategoryUpdateSchema,
  postHistoryEntrySchema,
  postInputSchema,
  postListQuerySchema,
  postListSchema,
  postReviewSchema,
  postSchema,
  postSummarySchema,
  postUpdateSchema,
  publicPostSchema,
  publicTeacherSchema,
  settingsInputSchema,
  siteSettingsSchema,
  siteStatsSchema,
  teacherInputSchema,
  teacherSchema,
  teacherUpdateSchema,
  updateUserSchema,
} from "@petrikhu/contracts";
import { env } from "./env";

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

const components = {
  Post: postSchema,
  PostSummary: postSummarySchema,
  PublicPost: publicPostSchema,
  PostHistoryEntry: postHistoryEntrySchema,
  PostList: postListSchema,
  PostInput: postInputSchema,
  PostUpdate: postUpdateSchema,
  PostReview: postReviewSchema,
  Teacher: teacherSchema,
  PublicTeacher: publicTeacherSchema,
  TeacherInput: teacherInputSchema,
  TeacherUpdate: teacherUpdateSchema,
  Document: documentSchema,
  DocumentCategory: documentCategorySchema,
  DocumentLibrary: librarySchema,
  DocumentInput: documentInputSchema,
  DocumentUpdate: documentUpdateSchema,
  DocumentCategoryInput: categoryInputSchema,
  DocumentCategoryUpdate: categoryUpdateSchema,
  PostCategory: postCategorySchema,
  PostCategoryInput: postCategoryInputSchema,
  PostCategoryUpdate: postCategoryUpdateSchema,
  MediaItem: mediaSchema,
  AdminUser: adminUserSchema,
  CreateUser: createUserSchema,
  UpdateUser: updateUserSchema,
  PermissionInfo: permissionInfoSchema,
  PermissionCatalog: permissionCatalogSchema,
  MyPermissions: myPermissionsSchema,
};

for (const [name, schema] of Object.entries(components)) {
  registry.register(name, schema);
}

registry.registerComponent("securitySchemes", "cookieAuth", {
  type: "apiKey",
  in: "cookie",
  name: "petrik.session_token",
  description: "Admin session cookie issued by better-auth with cookiePrefix petrik.",
});

route("get", "/api/posts", ["Posts"], "List published posts", {
  request: { query: postListQuerySchema },
  responses: { 200: ok("Published posts", postListSchema) },
});
route("get", "/api/posts/{slug}", ["Posts"], "Get a published post by slug", {
  request: { params: SlugParams },
  responses: {
    200: ok("Post", publicPostSchema),
    404: ErrorResponse,
  },
});
route("get", "/api/admin/posts", ["Admin posts"], "List posts; authors only see their own", {
  security,
  request: { query: adminPostListQuerySchema },
  responses: { 200: ok("Posts", z.array(postSummarySchema)) },
});
route("get", "/api/admin/posts/{id}", ["Admin posts"], "Get one post with full content", {
  security,
  request: { params: IdParams },
  responses: { 200: ok("Post", postSchema), 404: ErrorResponse },
});
route("post", "/api/admin/posts", ["Admin posts"], "Create a draft", {
  security,
  request: { body: JsonBody(postInputSchema) },
  responses: {
    201: ok("Created post", postSchema),
    409: ErrorResponse,
  },
});
route("put", "/api/admin/posts/{id}", ["Admin posts"], "Update a post", {
  security,
  request: { params: IdParams, body: JsonBody(postUpdateSchema) },
  responses: {
    200: ok("Updated post", postSchema),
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
      200: ok("Submitted post", postSchema),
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
      200: ok("Reviewed post", postSchema),
      400: ErrorResponse,
      403: ErrorResponse,
      404: ErrorResponse,
      409: ErrorResponse,
    },
  },
);

route("get", "/api/teachers", ["Teachers"], "List published teachers", {
  responses: { 200: ok("Teachers", z.array(publicTeacherSchema)) },
});
route("get", "/api/admin/teachers", ["Admin teachers"], "List all teachers", {
  security,
  responses: { 200: ok("Teachers", z.array(teacherSchema)) },
});
route("post", "/api/admin/teachers", ["Admin teachers"], "Create a teacher", {
  security,
  request: { body: JsonBody(teacherInputSchema) },
  responses: { 201: ok("Created teacher", teacherSchema), 409: ErrorResponse },
});
route("put", "/api/admin/teachers/{id}", ["Admin teachers"], "Update a teacher", {
  security,
  request: { params: IdParams, body: JsonBody(teacherUpdateSchema) },
  responses: {
    200: ok("Updated teacher", teacherSchema),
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
  responses: { 200: ok("Document library", librarySchema) },
});
route("get", "/api/admin/documents", ["Admin documents"], "List all documents", {
  security,
  responses: { 200: ok("Documents", z.array(documentSchema)) },
});
route("post", "/api/admin/documents", ["Admin documents"], "Create a document", {
  security,
  request: { body: JsonBody(documentInputSchema) },
  responses: { 201: ok("Created document", documentSchema), 409: ErrorResponse },
});
route("put", "/api/admin/documents/{id}", ["Admin documents"], "Update a document", {
  security,
  request: { params: IdParams, body: JsonBody(documentUpdateSchema) },
  responses: {
    200: ok("Updated document", documentSchema),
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
    responses: { 200: ok("Categories", z.array(documentCategorySchema)) },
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
    responses: { 201: ok("Created category", documentCategorySchema) },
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
    responses: { 200: ok("Updated category", documentCategorySchema) },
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
  responses: { 200: ok("Categories", z.array(postCategorySchema)) },
});
route("post", "/api/admin/post-categories", ["Admin categories"], "Create a post category", {
  security,
  request: { body: JsonBody(postCategoryInputSchema) },
  responses: { 201: ok("Created category", postCategorySchema), 409: ErrorResponse },
});
route("put", "/api/admin/post-categories/{id}", ["Admin categories"], "Rename a post category", {
  security,
  request: { params: IdParams, body: JsonBody(postCategoryUpdateSchema) },
  responses: { 200: ok("Updated category", postCategorySchema) },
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
  responses: { 200: ok("Media items", z.array(mediaSchema)) },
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
  responses: { 201: ok("Created media", mediaSchema) },
});
route("delete", "/api/admin/media/{id}", ["Media"], "Delete media", {
  security,
  request: { params: IdParams },
  responses: {
    204: ok("Deleted"),
    404: ErrorResponse,
    409: ErrorResponse,
  },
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
  responses: { 200: ok("Permissions", myPermissionsSchema) },
});
route("get", "/api/admin/permissions", ["Access"], "Permission catalog", {
  security,
  responses: { 200: ok("Catalog", permissionCatalogSchema) },
});
route("get", "/api/admin/users", ["Access"], "List accounts and their permissions", {
  security,
  responses: { 200: ok("Users", z.array(adminUserSchema)) },
});
route("post", "/api/admin/users", ["Access"], "Create an account with permissions", {
  security,
  request: { body: JsonBody(createUserSchema) },
  responses: { 201: ok("Created user", adminUserSchema), 409: ErrorResponse },
});
route("put", "/api/admin/users/{id}", ["Access"], "Update an account's profile, password or permissions", {
  security,
  request: { params: IdParams, body: JsonBody(updateUserSchema) },
  responses: { 200: ok("Updated user", adminUserSchema) },
});
route("delete", "/api/admin/users/{id}", ["Access"], "Delete an account", {
  security,
  request: { params: IdParams },
  responses: { 204: ok("Deleted"), 400: ErrorResponse, 404: ErrorResponse },
});

route("get", "/api/stats", ["Public"], "Public site counters", {
  responses: { 200: ok("Counters", siteStatsSchema) },
});
route("get", "/api/admin/settings", ["Admin settings"], "Read editable site settings", {
  security,
  responses: { 200: ok("Settings", siteSettingsSchema) },
});
route("put", "/api/admin/settings", ["Admin settings"], "Update editable site settings", {
  security,
  request: { body: JsonBody(settingsInputSchema) },
  responses: { 200: ok("Settings", siteSettingsSchema) },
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
