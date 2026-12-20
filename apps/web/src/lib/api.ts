
import type {
  Document,
  DocumentCategory,
  PostCategory,
  PublicPost,
  PublicPostSummary,
  PublicTeacher,
  SiteStats,
} from "@petrikhu/contracts";

export type PostSummary = PublicPostSummary;
export type Post = PublicPost;
export type { PostCategory, SiteStats };
export type Teacher = PublicTeacher;

const API_URL =
  import.meta.env.API_INTERNAL_URL ??
  process.env.API_INTERNAL_URL ??
  "http://localhost:3001";

async function get<T>(path: string, notFound?: T, label = path): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    signal: AbortSignal.timeout(3000),
  });
  if (response.status === 404 && notFound !== undefined) return notFound;
  if (!response.ok) {
    throw new Error(`API ${label}: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function getPosts(query: {
  limit?: number;
  offset?: number;
  category?: string;
  q?: string;
} = {}): Promise<{ posts: PostSummary[]; total: number }> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return get<{ posts: PostSummary[]; total: number }>(`/api/posts?${params}`);
}

export async function getPostCategories(): Promise<PostCategory[]> {
  return get<PostCategory[]>("/api/post-categories");
}

export function getPost(slug: string): Promise<Post | null> {
  return get<Post | null>(`/api/posts/${encodeURIComponent(slug)}`, null, `post ${slug}`);
}

export async function getTeachers(): Promise<Teacher[]> {
  return get<Teacher[]>("/api/teachers");
}

export async function getStats(): Promise<SiteStats | null> {
  try {
    return await get<SiteStats>("/api/stats");
  } catch {
    return null;
  }
}

export type LibraryDoc = Pick<Document, "slug" | "title" | "file"> & {
  protected?: Document["protected"];
};

export type LibraryCategory = Pick<DocumentCategory, "slug" | "title"> & {
  docs: LibraryDoc[];
};

export type Library = {
  categories: LibraryCategory[];
};

export function getDocuments(): Promise<Library> {
  return get<Library>("/api/documents", { categories: [] }, "documents");
}
