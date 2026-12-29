import { useI18n } from "../lib/i18n";

export function LanguageSwitch() {
  const { lang, setLang } = useI18n();

  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-full bg-cream p-0.5"
      role="group"
      aria-label="Nyelv"
    >
      {(["hu", "en"] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          lang={code}
          aria-label={`${code.toUpperCase()} – ${code === "hu" ? "Magyar" : "English"}`}
          aria-pressed={lang === code}
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
            lang === code
              ? "bg-petrikink text-petrikcard"
              : "text-soft hover:bg-tint hover:text-ink"
          }`}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </span>
  );
}
