import { Check, FileText, Search, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, buttonClass, Dialog, Field, FormError, Input } from "@petrikhu/ui";
import { deleteMedia, errorMessage, listMedia, uploadMedia } from "../lib/api";
import type { GalleryImage } from "../lib/gallery-extension";
import { usePermissions } from "../lib/permissions";
import type { MediaItem } from "../lib/schemas";
import { empty, muted } from "../lib/ui";

type Kind = "image" | "document";

interface Props {
  open: boolean;
  onClose: () => void;
  onSelect?: (url: string, alt: string) => void;
  onSelectMany?: (images: GalleryImage[]) => void;
  multiple?: boolean;
  title?: string;
  kind?: Kind;
  altAuthoring?: boolean;
}

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export function MediaPickerDialog({
  open,
  onClose,
  onSelect,
  onSelectMany,
  multiple = false,
  title,
  kind = "image",
  altAuthoring = false,
}: Props) {
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [hasMore, setHasMore] = useState(false);
  const [query, setQuery] = useState("");
  const [alt, setAlt] = useState("");
  const [alts, setAlts] = useState<Record<string, string>>({});
  const requestSeq = useRef(0);
  const queryRef = useRef(query);
  const offsetRef = useRef(0);
  const permissions = usePermissions();
  const canView = permissions.has("media.view");
  const canUpload = permissions.has("media.upload");
  const canDelete = permissions.has("media.delete");

  const isDocument = kind === "document";
  const heading = title ?? (isDocument ? "Dokumentum kiválasztása" : "Kép kiválasztása");

  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  const refresh = async (reset = false) => {
    const seq = ++requestSeq.current;
    const search = queryRef.current;
    try {
      setError(null);
      const start = reset ? 0 : offsetRef.current;
      const page = await listMedia(kind, start, 60, search);
      if (seq !== requestSeq.current) return;
      setItems((current) => (reset ? page : [...(current ?? []), ...page]));
      offsetRef.current = start + page.length;
      setHasMore(page.length === 60);
    } catch (cause) {
      if (seq !== requestSeq.current) return;
      if (reset) setItems((current) => current ?? []);
      setError(errorMessage(cause, "Betöltési hiba"));
    }
  };

  useEffect(() => {
    if (open) setSelected(new Set());
  }, [open, kind]);

  useEffect(() => {
    if (open) return;
    setQuery("");
    setAlt("");
    setAlts({});
    setSelected(new Set());
    setItems(null);
    setError(null);
    setHasMore(false);
    offsetRef.current = 0;
    requestSeq.current += 1;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!canView) {
      setItems([]);
      setError("Nincs médiatár-megtekintési jogosultságod.");
      return;
    }

    const timer = setTimeout(() => {
      offsetRef.current = 0;
      setHasMore(false);
      void refresh(true);
    }, query ? 250 : 0);

    return () => {
      clearTimeout(timer);
      requestSeq.current += 1;
    };
  }, [open, canView, kind, query]);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const created = await uploadMedia(file);
      await refresh(true);
      if (multiple) {
        setSelected((current) => new Set(current).add(created.url));
      } else {
        onSelect?.(created.url, alt.trim());
        onClose();
      }
    } catch (cause) {
      setError(errorMessage(cause, "Feltöltési hiba"));
    } finally {
      setUploading(false);
    }
  };

  const pick = (item: MediaItem) => {
    if (!multiple) {
      onSelect?.(item.url, alt.trim());
      onClose();
      return;
    }
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(item.url)) next.delete(item.url);
      else next.add(item.url);
      return next;
    });
  };

  const remove = async (item: MediaItem) => {
    if (!window.confirm(`Törlöd: ${item.name}?`)) return;
    try {
      await deleteMedia(item.id);
      await refresh(true);
    } catch (cause) {
      setError(errorMessage(cause, "Hiba"));
    }
  };

  const showAlt = altAuthoring && !isDocument;

  return (
    <Dialog open={open} title={heading} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
          <Input
            className="pl-9"
            type="search"
            value={query}
            aria-label={isDocument ? "Dokumentum keresése" : "Kép keresése"}
            placeholder={isDocument ? "Dokumentum keresése…" : "Kép keresése…"}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        {canUpload ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className={buttonClass({ variant: "primary", className: "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-dark" })}>
              <Upload className="size-4" aria-hidden />
              {uploading
                ? "Feltöltés…"
                : isDocument
                  ? "Új dokumentum feltöltése"
                  : "Új kép feltöltése"}
              <input
                type="file"
                accept={
                  isDocument
                    ? ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"
                    : "image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp"
                }
                className="sr-only"
                disabled={uploading}
                onChange={(event) => void upload(event.target.files?.[0])}
              />
            </label>
            <span className={muted}>
              {isDocument ? "PDF, Office, TXT, CSV, ZIP · max 25 MB" : "JPEG, PNG, WebP, AVIF, GIF · max 25 MB"}
            </span>
          </div>
        ) : null}

        {showAlt && !multiple ? (
          <Field label="Leírás (alt szöveg)">
            <Input
              value={alt}
              placeholder="Írd le a kép tartalmát"
              onChange={(event) => setAlt(event.target.value)}
            />
          </Field>
        ) : null}

        <FormError>{error}</FormError>

        {items === null ? (
          <p className={empty}>Betöltés…</p>
        ) : items.length === 0 ? (
          <p className={empty}>
            {query
              ? "Nincs találat."
              : isDocument
                ? "Még nincs feltöltött dokumentum."
                : "Még nincs feltöltött kép."}
          </p>
        ) : isDocument ? (
          <div className="flex max-h-[52vh] flex-col gap-2 overflow-y-auto p-0.5">
            {items.map((item) => (
              <button
                key={item.id}
                className="flex items-center gap-3 rounded-2xl bg-cream px-3.5 py-3 text-left transition-colors hover:bg-petriktint"
                type="button"
                data-no-translate
                onClick={() => pick(item)}
              >
                <FileText className="size-5 shrink-0 text-accent-dark" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">{item.name}</span>
                <span className="shrink-0 text-[11px] text-faint">{formatSize(item.size)}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid max-h-[52vh] grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2.5 overflow-y-auto p-0.5">
            {items.map((item) => (
              <button
                key={item.id}
                className={`relative overflow-hidden rounded-2xl p-0 text-left transition-colors ${
                  selected.has(item.url)
                    ? "bg-petriktint outline-2 outline-offset-2 outline-petrikaccentdark"
                    : "bg-cream hover:bg-petriktint"
                }`}
                type="button"
                data-no-translate
                aria-pressed={multiple ? selected.has(item.url) : undefined}
                onClick={() => pick(item)}
              >
                <img className="block h-[84px] w-full bg-cream object-cover" src={item.url} alt={item.name} loading="lazy" />
                {multiple && selected.has(item.url) ? (
                  <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-accent text-white">
                    <Check className="size-3" aria-hidden />
                  </span>
                ) : null}
                <span className="block truncate px-2 py-1 text-[11.5px] text-soft">{item.name}</span>
              </button>
            ))}
          </div>
        )}

        {showAlt && multiple && selected.size > 0 ? (
          <div className="flex max-h-[24vh] flex-col gap-2 overflow-y-auto">
            {[...selected].map((url) => (
              <label key={url} className="flex flex-col gap-1 text-xs font-semibold text-soft">
                <span className="truncate" data-no-translate>
                  {items?.find((item) => item.url === url)?.name ?? url}
                </span>
                <Input
                  aria-label="Leírás (alt szöveg)"
                  placeholder="Írd le a kép tartalmát"
                  value={alts[url] ?? ""}
                  onChange={(event) =>
                    setAlts((current) => ({ ...current, [url]: event.target.value }))
                  }
                />
              </label>
            ))}
          </div>
        ) : null}

        {hasMore ? (
          <div className="flex justify-center">
            <button className="rounded-full bg-petrikbg px-4 py-2 text-xs font-semibold text-soft transition-colors hover:bg-petriktint hover:text-ink" type="button" onClick={() => void refresh()}>
              Továbbiak betöltése
            </button>
          </div>
        ) : null}

        {multiple ? (
          <div className="flex flex-col gap-3 rounded-2xl bg-cream p-3">
            <div className="flex items-center justify-between gap-3">
              <span className={muted}>{selected.size} kép kiválasztva</span>
              <Button
                variant="primary"
                type="button"
                disabled={selected.size === 0}
                onClick={() => {
                  onSelectMany?.(
                    [...selected].map((src) => ({ src, alt: (alts[src] ?? "").trim() })),
                  );
                  onClose();
                }}
              >
                Beszúrás ({selected.size})
              </Button>
            </div>
          </div>
        ) : null}

        {canDelete && items && items.length > 0 ? (
          <details>
            <summary className={muted}>{isDocument ? "Dokumentumok törlése" : "Képek törlése"}</summary>
            <div className="mt-2 flex max-h-[28vh] flex-col gap-2 overflow-y-auto">
              {items.map((item) => (
                <div className="flex items-center justify-between gap-3" key={item.id}>
                  <span className={`${muted} truncate`} data-no-translate>{item.name}</span>
                  <Button
                    variant="iconDanger"
                    type="button"
                    aria-label={`Törlés: ${item.name}`}
                    onClick={() => void remove(item)}
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </Button>
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </div>
    </Dialog>
  );
}
