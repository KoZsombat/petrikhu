import { safeMediaReference } from "@petrikhu/contracts";
import { Image as ImageIcon, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@petrikhu/ui";
import { MediaPickerDialog } from "./MediaPickerDialog";

interface Props {
  value: string | null;
  onChange: (value: string | null) => void;
}

export function ImageField({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const src = safeMediaReference(value);

  return (
    <div className="flex items-center gap-3">
      {src ? (
        <img className="size-16 rounded-2xl bg-petrikbg object-cover" src={src} alt="" />
      ) : (
        <span className="grid size-16 place-items-center rounded-2xl bg-petriktint text-petrikaccentdark">
          <ImageIcon className="size-4" aria-hidden />
        </span>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={() => setOpen(true)}>
          <ImageIcon className="size-4" aria-hidden />
          {src ? "Kép cseréje" : "Kép kiválasztása"}
        </Button>
        {src ? (
          <Button variant="icon" type="button" title="Kép eltávolítása" aria-label="Kép eltávolítása" onClick={() => onChange(null)}>
            <X className="size-3.5" aria-hidden />
          </Button>
        ) : null}
      </div>

      <MediaPickerDialog open={open} onClose={() => setOpen(false)} onSelect={(url) => onChange(url)} />
    </div>
  );
}
