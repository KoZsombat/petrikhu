import { describe, expect, test } from "bun:test";
import { isSignUpRequest } from "../src/lib/auth-paths";
import {
  contentDisposition,
  isAllowedMediaType,
  isInlineMediaType,
  MAX_MEDIA_BYTES,
} from "../src/lib/media-policy";
import { proxyClientKey } from "../src/lib/request-key";
import { containsLikePattern, escapeLikePattern } from "../src/lib/search";
import { API_CSP, cspForPath, SWAGGER_CSP } from "../src/lib/security-headers";
import {
  ADMIN_ACCOUNT_SETTING_KEY,
  adminResetSettingKey,
  shouldResetAdminPassword,
} from "../src/lib/seed-admin";

describe("auth sign-up path detection", () => {
  test("blocks every sign-up variant", () => {
    expect(isSignUpRequest("http://api/api/auth/sign-up/email")).toBe(true);
    expect(isSignUpRequest("http://api/api/auth/sign-up/email/")).toBe(true);
    expect(isSignUpRequest("http://api/api/auth//sign-up/email")).toBe(true);
    expect(isSignUpRequest("http://api/api/auth/%73ign-up/email")).toBe(true);
    expect(isSignUpRequest("http://api/api/auth/sign%2Dup/email")).toBe(true);
  });

  test("keeps sign-in and other auth routes allowed", () => {
    expect(isSignUpRequest("http://api/api/auth/sign-in/email")).toBe(false);
    expect(isSignUpRequest("http://api/api/auth/session")).toBe(false);
    expect(isSignUpRequest("not a url")).toBe(false);
  });
});

describe("proxy client key", () => {
  test("uses only cf-connecting-ip when proxy trust is enabled", () => {
    expect(proxyClientKey(true, "203.0.113.5", "10.0.0.1")).toBe("203.0.113.5");
    expect(proxyClientKey(true, undefined, "10.0.0.1")).toBe("10.0.0.1");
    expect(proxyClientKey(false, "203.0.113.5", "10.0.0.1")).toBe("10.0.0.1");
    expect(proxyClientKey(false, undefined, undefined)).toBe("unknown");
  });
});

describe("CSP policy", () => {
  test("tightens normal responses and allows Swagger UI only on docs", () => {
    expect(cspForPath("/api/posts")).toBe(API_CSP);
    expect(cspForPath("/docs")).toBe(SWAGGER_CSP);
    expect(API_CSP).not.toContain("unsafe-inline");
    expect(API_CSP).not.toContain("cdn.jsdelivr.net");
    expect(SWAGGER_CSP).toContain("cdn.jsdelivr.net");
  });
});

describe("media policy", () => {
  test("allows only known upload types and inline raster images", () => {
    expect(isAllowedMediaType("image/png")).toBe(true);
    expect(isAllowedMediaType("image/svg+xml")).toBe(false);
    expect(isAllowedMediaType("video/mp4")).toBe(false);
    expect(isInlineMediaType("image/jpeg")).toBe(true);
    expect(isInlineMediaType("application/pdf")).toBe(false);
    expect(MAX_MEDIA_BYTES).toBe(25 * 1024 * 1024);
  });

  test("serves non-raster files as attachments", () => {
    expect(contentDisposition("photo.png", "image/png")).toStartWith("inline;");
    const pdf = contentDisposition("report\"2026.pdf", "application/pdf");
    expect(pdf).toStartWith("attachment;");
    expect(pdf).not.toContain("report\"");
  });
});

describe("search patterns", () => {
  test("escapes LIKE wildcards and wraps contains pattern", () => {
    expect(escapeLikePattern("50%_off\\")).toBe("50\\%\\_off\\\\");
    expect(containsLikePattern("hello")).toBe("%hello%");
  });
});

describe("seed admin reset marker", () => {
  test("resets once and uses a stable setting key", () => {
    expect(shouldResetAdminPassword(true, null)).toBe(true);
    expect(shouldResetAdminPassword(true, "done")).toBe(false);
    expect(shouldResetAdminPassword(false, null)).toBe(false);
    expect(adminResetSettingKey("Admin@Petrik.HU")).toBe(
      "admin_password_reset:admin@petrik.hu",
    );
    expect(ADMIN_ACCOUNT_SETTING_KEY).toBe("admin_account_id");
  });
});
