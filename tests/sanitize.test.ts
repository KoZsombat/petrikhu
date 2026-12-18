import { describe, expect, test } from "bun:test";
import { sanitizePostHtml } from "../apps/api/src/lib/sanitize";

describe("sanitizePostHtml", () => {
  test("strips scripts and event handlers", () => {
    const out = sanitizePostHtml(
      `<p onclick="alert(1)">Hello</p><script>alert(1)</script><img src="/api/media/1" onerror="alert(1)" alt="x">`,
    );
    expect(out).not.toContain("<script");
    expect(out).not.toContain("onclick");
    expect(out).not.toContain("onerror");
    expect(out).toContain("<p>Hello</p>");
    expect(out).toContain('<img src="/api/media/1" alt="x" />');
  });

  test("blocks javascript: links and keeps allowed links", () => {
    const out = sanitizePostHtml(
      `<a href="javascript:alert(1)">bad</a><a href="https://petrik.hu" target="_blank">good</a>`,
    );
    expect(out).not.toContain("javascript:");
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain('href="https://petrik.hu"');
  });

  test("allows only YouTube iframes", () => {
    const good = sanitizePostHtml(
      `<iframe src="https://www.youtube-nocookie.com/embed/abcdefghijk" title="Video"></iframe>`,
    );
    expect(good).toContain("youtube-nocookie.com");
    const bad = sanitizePostHtml(`<iframe src="https://evil.example/embed/1"></iframe>`);
    expect(bad).not.toContain("evil.example");
  });

  test("keeps editor markup: tables, gallery classes/data attrs, headings", () => {
    const html =
      `<h2>Title</h2><table><thead><tr><th scope="col">A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>` +
      `<div class="gallery" data-gallery="1"><img src="/api/media/2" alt=""></div>`;
    const out = sanitizePostHtml(html) ?? "";
    expect(out).toContain('<h2>Title</h2>');
    expect(out).toContain('scope="col"');
    expect(out).toContain('data-gallery="1"');
    expect(out).toContain('class="gallery"');
  });

  test("null and empty input are stable", () => {
    expect(sanitizePostHtml(null)).toBeNull();
    expect(sanitizePostHtml("")).toBe("");
  });

  test("protocol-relative image URLs are dropped", () => {
    const out = sanitizePostHtml(`<img src="//evil.example/x.png" alt="">`);
    expect(out).not.toContain("evil.example");
  });
});
