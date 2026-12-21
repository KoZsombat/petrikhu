import { count, eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../db";
import { documents, posts, siteSettings, teachers } from "../db/schema";
import { getFilcRoomCounts } from "../lib/filc";
import { DEFAULT_STUDENT_COUNT, type SiteStats } from "@petrikhu/contracts";

const STATS_CACHE_MS = 60_000;

let statsCache: { value: SiteStats; fetchedAt: number } | null = null;

export const registerStatsRoutes = (app: Hono) => {
  app.get("/api/stats", async (c) => {
    c.header("cache-control", "public, max-age=60, stale-while-revalidate=120");
    if (statsCache && Date.now() - statsCache.fetchedAt < STATS_CACHE_MS) {
      return c.json(statsCache.value);
    }

    const [teacherRow, studentsRow, rooms, documentsRow, postsRow] = await Promise.all([
      db
        .select({ value: count() })
        .from(teachers)
        .where(eq(teachers.published, true)),
      db.query.siteSettings.findFirst({
        where: eq(siteSettings.key, "students"),
      }),
      getFilcRoomCounts(),
      db.select({ value: count() }).from(documents),
      db
        .select({ value: count() })
        .from(posts)
        .where(eq(posts.status, "published")),
    ]);

    const value: SiteStats = {
      teachers: Number(teacherRow[0]?.value ?? 0),
      documents: Number(documentsRow[0]?.value ?? 0),
      posts: Number(postsRow[0]?.value ?? 0),
      students: studentsRow?.value ?? DEFAULT_STUDENT_COUNT,
      classrooms: rooms?.classrooms ?? null,
      labs: rooms?.labs ?? null,
    };
    statsCache = { value, fetchedAt: Date.now() };
    return c.json(value);
  });
};
