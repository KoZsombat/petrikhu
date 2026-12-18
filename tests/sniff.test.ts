import { describe, expect, test } from "bun:test";
import { contentMatchesMime, detectMime } from "../apps/api/src/lib/sniff";

const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const gif = Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
const pdf = Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d]);
const zip = Uint8Array.from([0x50, 0x4b, 0x03, 0x04, 0x14]);
const ole = Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

describe("upload signature sniffing", () => {
  test("detects image and document signatures", () => {
    expect(detectMime(jpeg)).toBe("image/jpeg");
    expect(detectMime(png)).toBe("image/png");
    expect(detectMime(gif)).toBe("image/gif");
    expect(detectMime(pdf)).toBe("application/pdf");
    expect(detectMime(zip)).toBe("application/zip");
    expect(detectMime(ole)).toBe("application/x-ole-storage");
    expect(detectMime(Uint8Array.from([1, 2, 3]))).toBeNull();
  });

  test("rejects mismatched declared MIME types", () => {
    expect(contentMatchesMime("image/png", jpeg)).toBe(false);
    expect(contentMatchesMime("image/jpeg", png)).toBe(false);
    expect(contentMatchesMime("application/pdf", zip)).toBe(false);
    expect(contentMatchesMime("image/png", Uint8Array.from([1, 2, 3]))).toBe(false);
  });

  test("accepts matching declared MIME types, including Office containers", () => {
    expect(contentMatchesMime("image/jpeg", jpeg)).toBe(true);
    expect(contentMatchesMime("image/png", png)).toBe(true);
    expect(contentMatchesMime("application/pdf", pdf)).toBe(true);
    expect(contentMatchesMime("application/zip", zip)).toBe(true);
    expect(
      contentMatchesMime("application/vnd.openxmlformats-officedocument.wordprocessingml.document", zip),
    ).toBe(true);
    expect(contentMatchesMime("application/msword", ole)).toBe(true);
  });

  test("text uploads must be NUL-free UTF-8", () => {
    expect(contentMatchesMime("text/plain", new TextEncoder().encode("hello"))).toBe(true);
    expect(contentMatchesMime("text/csv", new TextEncoder().encode("a,b\n1,2"))).toBe(true);
    expect(contentMatchesMime("text/plain", Uint8Array.from([0x00, 0x41]))).toBe(false);
    expect(contentMatchesMime("text/plain", Uint8Array.from([0xff, 0xfe, 0xfd]))).toBe(false);
  });
});
