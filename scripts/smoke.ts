/**
 * Drive a running stack like a user would (read-only: GETs only).
 * Run: bun run smoke -- [web-url] [api-url] [admin-url]
 * Defaults: WEB_URL=http://localhost:3003, API_URL=http://localhost:3001,
 * ADMIN_URL=http://localhost:3002 (or :5173 when WEB is :4321).
 */
export {};

const args = process.argv.slice(2).filter((a) => a !== "--");
const WEB = (args[0] ?? process.env.WEB_URL ?? "http://localhost:3003").replace(/\/+$/, "");
const API = (args[1] ?? process.env.API_URL ?? "http://localhost:3001").replace(/\/+$/, "");
const ADMIN = (
  args[2] ??
  process.env.ADMIN_URL ??
  (WEB.includes(":3003")
    ? WEB.replace(":3003", ":3002")
    : WEB.includes(":4321")
      ? WEB.replace(":4321", ":5173")
      : WEB)
).replace(/\/+$/, "");

type Check = { name: string; run: () => Promise<string> };
const checks: Check[] = [
  {
    name: "api /health",
    run: async () => {
      const r = await fetch(`${API}/health`);
      const body = await r.text();
      if (r.status !== 200 || !body.includes("true")) throw new Error(`status ${r.status}: ${body.slice(0, 120)}`);
      return `200 ${body.trim().slice(0, 60)}`;
    },
  },
  {
    name: "api /api/posts envelope",
    run: async () => {
      const r = await fetch(`${API}/api/posts?limit=1`);
      const body = await r.json();
      if (r.status !== 200 || !Array.isArray(body.posts) || typeof body.total !== "number") {
        throw new Error(`unexpected shape: ${JSON.stringify(body).slice(0, 120)}`);
      }
      return `200 posts=${body.posts.length} total=${body.total}`;
    },
  },
  {
    name: "api /api/teachers list",
    run: async () => {
      const r = await fetch(`${API}/api/teachers`);
      const body = await r.json();
      if (r.status !== 200 || !Array.isArray(body)) throw new Error(`status ${r.status}`);
      return `200 teachers=${body.length}`;
    },
  },
  {
    name: "api /api/documents library",
    run: async () => {
      const r = await fetch(`${API}/api/documents`);
      const body = await r.json();
      if (r.status !== 200 || !Array.isArray(body.categories)) throw new Error(`status ${r.status}`);
      return `200 categories=${body.categories.length}`;
    },
  },
  {
    name: "api /api/stats",
    run: async () => {
      const r = await fetch(`${API}/api/stats`);
      if (r.status !== 200) throw new Error(`status ${r.status}`);
      return `200 ${(await r.text()).slice(0, 120)}`;
    },
  },
  {
    name: "web /api proxy",
    run: async () => {
      const r = await fetch(`${WEB}/api/posts?limit=1`);
      if (r.status !== 200) throw new Error(`status ${r.status}`);
      return "200 via web origin";
    },
  },
  ...["/", "/hirek", "/bemutatkozas", "/tanari-kar", "/dokumentumtar", "/kereses"].map(
    (path): Check => ({
      name: `web ${path}`,
      run: async () => {
        const r = await fetch(`${WEB}${path}`);
        if (r.status !== 200) throw new Error(`status ${r.status}`);
        const html = await r.text();
        const h1 = (html.match(/<h1\b/g) ?? []).length;
        if (h1 !== 1) throw new Error(`expected exactly one h1, found ${h1}`);
        return `200 one-h1`;
      },
    }),
  ),
  {
    name: "web 404 status",
    run: async () => {
      const r = await fetch(`${WEB}/__does_not_exist__`);
      if (r.status !== 404) throw new Error(`status ${r.status}`);
      return "404";
    },
  },
  {
    name: "web CSP header on SSR",
    run: async () => {
      const r = await fetch(`${WEB}/`);
      const csp = r.headers.get("content-security-policy");
      if (!csp) throw new Error("missing content-security-policy header");
      return csp.slice(0, 80);
    },
  },
  {
    name: "web CSP meta on prerender",
    run: async () => {
      const r = await fetch(`${WEB}/bemutatkozas`);
      const html = await r.text();
      if (!/content-security-policy/i.test(html)) throw new Error("missing CSP meta tag");
      return "present";
    },
  },
  {
    name: "robots.txt",
    run: async () => {
      const r = await fetch(`${WEB}/robots.txt`);
      const text = await r.text();
      if (r.status !== 200 || !/Sitemap:/i.test(text)) throw new Error(`status ${r.status}: ${text.slice(0, 80)}`);
      return "200 sitemap link";
    },
  },
  {
    name: "sitemap.xml",
    run: async () => {
      const r = await fetch(`${WEB}/sitemap.xml`);
      const text = await r.text();
      if (r.status !== 200 || !text.includes("<urlset")) throw new Error(`status ${r.status}`);
      return "200 urlset";
    },
  },
  {
    name: "rss.xml",
    run: async () => {
      const r = await fetch(`${WEB}/rss.xml`);
      const text = await r.text();
      if (r.status !== 200 || !text.includes("<rss")) throw new Error(`status ${r.status}`);
      return "200 rss";
    },
  },
  {
    name: "admin app shell",
    run: async () => {
      const r = await fetch(`${ADMIN}/`);
      if (r.status !== 200) throw new Error(`status ${r.status} (admin may not be running)`);
      return "200";
    },
  },
];

let failed = 0;
for (const check of checks) {
  try {
    const evidence = await check.run();
    console.log(`PASS ${check.name}: ${evidence}`);
  } catch (error) {
    failed++;
    console.log(`FAIL ${check.name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
console.log(`\nsmoke: ${failed === 0 ? `OK (${checks.length} checks)` : `${failed} failed / ${checks.length}`}`);
process.exit(failed === 0 ? 0 : 1);
