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

  return (
    <div className="flex items-center gap-3">
      {value ? (
        <img className="size-16 rounded-lg border border-line-soft bg-petrikbg object-cover" src={value} alt="" />
      ) : (
        <span className="grid size-16 place-items-center rounded-lg border border-dashed border-line bg-petrikbg text-faint">
          <ImageIcon className="size-4" aria-hidden />
        </span>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={() => setOpen(true)}>
          <ImageIcon className="size-4" aria-hidden />
          {value ? "Kép cseréje" : "Kép kiválasztása"}
        </Button>
        {value ? (
          <Button variant="icon" type="button" title="Kép eltávolítása" onClick={() => onChange(null)}>
            <X className="size-3.5" aria-hidden />
          </Button>
        ) : null}
      </div>

      <MediaPickerDialog open={open} onClose={() => setOpen(false)} onSelect={(url) => onChange(url)} />
    </div>
  );
}
