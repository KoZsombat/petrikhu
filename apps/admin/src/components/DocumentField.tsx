import { safeMediaReference } from "@petrikhu/contracts";
import { FileText, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@petrikhu/ui";
import { MediaPickerDialog } from "./MediaPickerDialog";

interface Props {
  value: string | null;
  onChange: (value: string | null) => void;
}

const fileName = (value: string) => {
  try {
    return decodeURIComponent(value.split("/").pop() ?? value);
  } catch {
    return value.split("/").pop() ?? value;
  }
};

export function DocumentField({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const href = safeMediaReference(value);

  return (
    <div className="flex flex-col gap-2.5">
      {href ? (
        <div className="flex items-center gap-3 rounded-2xl bg-cream px-3.5 py-3">
          <FileText className="size-5 shrink-0 text-accent-dark" aria-hidden />
          <a className="min-w-0 flex-1 truncate text-[13px] font-medium underline underline-offset-2" href={href} target="_blank" rel="noreferrer">
            {fileName(href)}
          </a>
          <Button variant="icon" type="button" title="Dokumentum eltávolítása" aria-label="Dokumentum eltávolítása" onClick={() => onChange(null)}>
            <X className="size-3.5" aria-hidden />
          </Button>
        </div>
      ) : (
        <p className="text-xs text-faint">Nincs kiválasztott dokumentum. Védett dokumentumhoz hagyd üresen.</p>
      )}

      <div>
        <Button type="button" onClick={() => setOpen(true)}>
          <FileText className="size-4" aria-hidden /> {href ? "Dokumentum cseréje" : "Dokumentum kiválasztása"}
        </Button>
      </div>

      <MediaPickerDialog
        open={open}
        kind="document"
        title={href ? "Dokumentum cseréje" : "Dokumentum kiválasztása"}
        onClose={() => setOpen(false)}
        onSelect={(url) => onChange(url)}
      />
    </div>
  );
}
