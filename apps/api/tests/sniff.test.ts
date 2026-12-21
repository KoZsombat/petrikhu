import { describe, expect, test } from "bun:test";
import { contentMatchesMime, detectMime } from "../src/lib/sniff";

const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const gif = Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
const pdf = Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d]);
const zip = Uint8Array.from([0x50, 0x4b, 0x03, 0x04, 0x14]);
const ole = Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

const writeU16 = (bytes: Uint8Array, offset: number, value: number) => {
  bytes[offset] = value & 0xff;
  bytes[offset + 1] = (value >> 8) & 0xff;
};

const writeU32 = (bytes: Uint8Array, offset: number, value: number) => {
  bytes[offset] = value & 0xff;
  bytes[offset + 1] = (value >> 8) & 0xff;
  bytes[offset + 2] = (value >> 16) & 0xff;
  bytes[offset + 3] = (value >> 24) & 0xff;
};

const zipWith = (names: string[]): Uint8Array => {
  const directory = names.map((name) => {
    const encoded = new TextEncoder().encode(name);
    const header = new Uint8Array(46 + encoded.length);
    writeU32(header, 0, 0x02014b50);
    writeU16(header, 28, encoded.length);
    header.set(encoded, 46);
    return header;
  });
  const directorySize = directory.reduce((sum, entry) => sum + entry.length, 0);
  const bytes = new Uint8Array(4 + directorySize + 22);
  bytes.set([0x50, 0x4b, 0x03, 0x04]);
  let cursor = 4;
  for (const entry of directory) {
    bytes.set(entry, cursor);
    cursor += entry.length;
  }
  writeU32(bytes, cursor, 0x06054b50);
  writeU16(bytes, cursor + 10, names.length);
  writeU32(bytes, cursor + 12, directorySize);
  writeU32(bytes, cursor + 16, 4);
  return bytes;
};

const oleWith = (marker: string): Uint8Array => {
  const bytes = new Uint8Array(512);
  bytes.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  for (let index = 0; index < marker.length; index += 1) {
    bytes[64 + index * 2] = marker.charCodeAt(index) & 0xff;
    bytes[64 + index * 2 + 1] = marker.charCodeAt(index) >> 8;
  }
  return bytes;
};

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

  test("accepts matching declared MIME types, including structured Office containers", () => {
    expect(contentMatchesMime("image/jpeg", jpeg)).toBe(true);
    expect(contentMatchesMime("image/png", png)).toBe(true);
    expect(contentMatchesMime("application/pdf", pdf)).toBe(true);
    expect(contentMatchesMime("application/zip", zip)).toBe(true);
    expect(
      contentMatchesMime(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        zipWith(["[Content_Types].xml", "word/document.xml"]),
      ),
    ).toBe(true);
    expect(
      contentMatchesMime(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        zipWith(["[Content_Types].xml", "xl/workbook.xml"]),
      ),
    ).toBe(true);
    expect(contentMatchesMime("application/msword", oleWith("WordDocument"))).toBe(true);
    expect(contentMatchesMime("application/vnd.ms-excel", oleWith("Workbook"))).toBe(true);
  });

  test("rejects Office magic bytes without required structure", () => {
    expect(
      contentMatchesMime(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        zip,
      ),
    ).toBe(false);
    expect(
      contentMatchesMime(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        zipWith(["[Content_Types].xml", "word/document.xml"]),
      ),
    ).toBe(false);
    expect(contentMatchesMime("application/msword", ole)).toBe(false);
    expect(contentMatchesMime("application/msword", oleWith("Workbook"))).toBe(false);
  });

  test("text uploads must be NUL-free UTF-8", () => {
    expect(contentMatchesMime("text/plain", new TextEncoder().encode("hello"))).toBe(true);
    expect(contentMatchesMime("text/csv", new TextEncoder().encode("a,b\n1,2"))).toBe(true);
    expect(contentMatchesMime("text/plain", Uint8Array.from([0x00, 0x41]))).toBe(false);
    expect(contentMatchesMime("text/plain", Uint8Array.from([0xff, 0xfe, 0xfd]))).toBe(false);
  });
});
