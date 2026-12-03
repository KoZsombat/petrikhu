/**
 * Media references are stored and served as root-relative paths. The public site and the admin
 * both proxy `/api/*` on their own origin, so a relative reference works on every hostname,
 * port and scheme; an absolute one baked with `BETTER_AUTH_URL` breaks as soon as the site is
 * served from somewhere else (and the site's CSP only allows same-origin images).
 */
export const mediaPath = (id: string) => `/api/media/${id}`;

const ABSOLUTE_MEDIA = /(?:https?:)?\/\/[^/"'\s]+\/api\/media\//g;

/** Drop the origin from media references written by earlier deployments. */
export function relativizeMedia(value: string | null): string | null {
  return value ? value.replace(ABSOLUTE_MEDIA, "/api/media/") : value;
}

export const relativizeMediaList = (values: string[]): string[] =>
  values.map((value) => relativizeMedia(value) ?? value);
