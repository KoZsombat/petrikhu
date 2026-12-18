import { describe, expect, test } from "bun:test";
import { dateTag, longDate, youtubeId } from "../apps/web/src/lib/format";

describe("format", () => {
  test("dateTag formats Budapest time with month names", () => {
    expect(dateTag("2026-09-21T10:00:00Z", "hu")).toBe("SZEPT. 21.");
    expect(dateTag("2026-09-21T10:00:00Z", "en")).toBe("SEP. 21");
    expect(dateTag("not-a-date")).toBe("");
  });

  test("dateTag uses Budapest timezone across midnight UTC", () => {
    expect(dateTag("2025-12-31T23:30:00Z", "hu")).toBe("JAN. 1.");
    expect(dateTag("2025-12-31T23:30:00Z", "en")).toBe("JAN. 1");
  });

  test("longDate invalid input returns empty string", () => {
    expect(longDate("bad")).toBe("");
    expect(longDate("2026-10-23T10:00:00Z", "hu")).toContain("2026");
  });

  test("youtubeId handles supported URL shapes and rejects others", () => {
    expect(youtubeId("https://www.youtube.com/watch?v=abcdefghijk")).toBe("abcdefghijk");
    expect(youtubeId("https://youtu.be/abcdefghijk?t=10")).toBe("abcdefghijk");
    expect(youtubeId("https://www.youtube.com/shorts/abcdefghijk")).toBe("abcdefghijk");
    expect(youtubeId("https://www.youtube-nocookie.com/embed/abcdefghijk")).toBe("abcdefghijk");
    expect(youtubeId("https://example.com/watch?v=abcdefghijk")).toBeNull();
    expect(youtubeId("https://youtube.com/watch?v=short")).toBeNull();
  });
});
