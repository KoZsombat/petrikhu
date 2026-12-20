const TIME_ZONE = "Europe/Budapest";

const MONTHS = {
  hu: ["jan.", "febr.", "márc.", "ápr.", "máj.", "jún.", "júl.", "aug.", "szept.", "okt.", "nov.", "dec."],
  en: ["Jan.", "Feb.", "Mar.", "Apr.", "May", "Jun.", "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."],
};

export function budapestDateParts(date: Date): { year: number; month: number; day: number } {
  const values = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, year: "numeric", month: "numeric", day: "numeric" })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return { year: Number(values.year), month: Number(values.month), day: Number(values.day) };
}

export function dateTag(iso: string, locale: "hu" | "en" = "hu"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const p = budapestDateParts(date);
  return locale === "en" ? `${MONTHS.en[p.month - 1]} ${p.day}` : `${MONTHS.hu[p.month - 1]} ${p.day}.`;
}

export function longDate(iso: string, locale: "hu" | "en" = "hu"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale === "en" ? "en-GB" : "hu-HU", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function youtubeId(url: string): string | null {
  const match = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(url);
  return match?.[1] ?? null;
}
