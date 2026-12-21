const startsWith = (
  bytes: Uint8Array,
  signature: readonly number[],
): boolean => signature.every((byte, index) => bytes[index] === byte);

const OLE2 = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];

export const detectMime = (bytes: Uint8Array): string | null => {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return "image/png";
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38])) return "image/gif";
  if (startsWith(bytes, [0x42, 0x4d])) return "image/bmp";
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) return "application/pdf";
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return "application/zip";
  if (startsWith(bytes, OLE2)) return "application/x-ole-storage";

  const head = Buffer.from(bytes.subarray(0, 32)).toString("latin1");
  if (head.startsWith("RIFF") && head.slice(8, 12) === "WEBP") {
    return "image/webp";
  }
  if (head.slice(4, 8) === "ftyp") {
    const brand = head.slice(8, 12);
    if (brand === "avif" || brand === "avis") return "image/avif";
  }

  return null;
};

const ZIP_CONTAINERS: Record<string, string[]> = {
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    "[Content_Types].xml",
    "word/document.xml",
  ],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
    "[Content_Types].xml",
    "xl/workbook.xml",
  ],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [
    "[Content_Types].xml",
    "ppt/presentation.xml",
  ],
};

const OLE_CONTAINERS: Record<string, string> = {
  "application/msword": "WordDocument",
  "application/vnd.ms-excel": "Workbook",
  "application/vnd.ms-powerpoint": "PowerPoint Document",
};

const readU16 = (bytes: Uint8Array, offset: number): number =>
  (bytes[offset] ?? 0) | ((bytes[offset + 1] ?? 0) << 8);

const readU32 = (bytes: Uint8Array, offset: number): number =>
  (bytes[offset] ?? 0) |
  ((bytes[offset + 1] ?? 0) << 8) |
  ((bytes[offset + 2] ?? 0) << 16) |
  ((bytes[offset + 3] ?? 0) << 24);

const zipEntries = (bytes: Uint8Array): Set<string> | null => {
  if (bytes.length < 22) return null;
  const minimum = Math.max(0, bytes.length - 65_557);
  let endOffset = -1;
  for (let offset = bytes.length - 22; offset >= minimum; offset -= 1) {
    if (readU32(bytes, offset) === 0x06054b50) {
      endOffset = offset;
      break;
    }
  }
  if (endOffset < 0) return null;

  const entries = readU16(bytes, endOffset + 10);
  const directorySize = readU32(bytes, endOffset + 12);
  const directoryOffset = readU32(bytes, endOffset + 16);
  if (directoryOffset + directorySize > bytes.length) return null;

  const names = new Set<string>();
  let cursor = directoryOffset;
  for (let index = 0; index < entries; index += 1) {
    if (cursor + 46 > bytes.length || readU32(bytes, cursor) !== 0x02014b50) {
      return null;
    }
    const nameLength = readU16(bytes, cursor + 28);
    const extraLength = readU16(bytes, cursor + 30);
    const commentLength = readU16(bytes, cursor + 32);
    const nameStart = cursor + 46;
    const nameEnd = nameStart + nameLength;
    if (nameEnd > bytes.length) return null;
    names.add(Buffer.from(bytes.subarray(nameStart, nameEnd)).toString("utf8"));
    cursor = nameEnd + extraLength + commentLength;
  }
  return names;
};

const hasUtf16Text = (bytes: Uint8Array, text: string): boolean => {
  const needle = new Uint8Array(text.length * 2);
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    needle[index * 2] = code & 0xff;
    needle[index * 2 + 1] = code >> 8;
  }
  outer: for (let offset = 0; offset <= bytes.length - needle.length; offset += 1) {
    for (let index = 0; index < needle.length; index += 1) {
      if (bytes[offset + index] !== needle[index]) continue outer;
    }
    return true;
  }
  return false;
};

export const contentMatchesMime = (
  declared: string,
  bytes: Uint8Array,
): boolean => {
  if (declared === "text/plain" || declared === "text/csv") {
    if (bytes.includes(0)) return false;
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      return true;
    } catch {
      return false;
    }
  }

  const detected = detectMime(bytes);

  if (Object.hasOwn(ZIP_CONTAINERS, declared)) {
    if (detected !== "application/zip") return false;
    const entries = zipEntries(bytes);
    return Boolean(entries && ZIP_CONTAINERS[declared]?.every((name) => entries.has(name)));
  }
  if (Object.hasOwn(OLE_CONTAINERS, declared)) {
    if (detected !== "application/x-ole-storage" || bytes.length < 512) return false;
    const marker = OLE_CONTAINERS[declared];
    return Boolean(marker && hasUtf16Text(bytes, marker));
  }

  return detected === declared;
};
