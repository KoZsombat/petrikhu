export const mediaPath = (id: string) => `/api/media/${id}`;

const ABSOLUTE_MEDIA = /(?:https?:)?\/\/[^/"'\s]+\/api\/media\//g;

export function relativizeMedia(value: string | null): string | null {
  return value ? value.replace(ABSOLUTE_MEDIA, "/api/media/") : value;
}

export const relativizeMediaList = (values: string[]): string[] =>
  values.map((value) => relativizeMedia(value) ?? value);
