
export interface PostSummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  image: string | null;
  gallery: string[];
  publishedAt: string;
  updatedAt: string;
}

export interface Post extends PostSummary {
  content: string;
  contentHtml: string | null;
}

export interface PostCategory {
  id: string;
  slug: string;
  title: string;
  sortOrder: number;
}

export interface Teacher {
  id: string;
  name: string;
  role: string;
  email: string | null;
  room: string | null;
  photo: string | null;
}

const API_URL =
  import.meta.env.API_INTERNAL_URL ??
  process.env.API_INTERNAL_URL ??
  "http://localhost:3001";

async function get<T>(path: string, notFound?: T, label = path): Promise<T> {
  const response = await fetch(`${API_URL}${path}`);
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

export interface SiteStats {
  teachers: number;
  students: string;
  classrooms: number | null;
  labs: number | null;
}

export async function getStats(): Promise<SiteStats | null> {
  try {
    return await get<SiteStats>("/api/stats");
  } catch {
    return null;
  }
}

export interface LibraryDoc {
  slug: string;
  title: string;
  file: string | null;
  protected?: boolean;
}

export interface LibraryCategory {
  slug: string;
  title: string;
  docs: LibraryDoc[];
}

export interface Library {
  categories: LibraryCategory[];
}

export function getDocuments(): Promise<Library> {
  return get<Library>("/api/documents", { categories: [] }, "documents");
}
