"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Slides up from the bottom on phones and in from the right on larger screens (.sheet in globals.css).
    A native dialog: the browser keeps focus inside, closes it with Escape and blocks the page behind. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    // The page behind stays where it is
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby="sheet-title"
      onClose={onClose}
      // Only the dimmed area around the sheet is the dialog itself
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="sheet"
    >
      <div className="flex max-h-[inherit] flex-col md:h-full">
        <div className="flex items-center justify-between border-b border-line py-3 pl-5 pr-3 md:pl-6">
          <h2 id="sheet-title" className="font-display text-[22px] font-bold text-forest-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full text-ink hover:bg-cream-100">
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 md:px-6">{children}</div>
        {footer && <div className="flex gap-3 border-t border-line bg-white px-5 pb-[max(env(safe-area-inset-bottom),14px)] pt-3.5 md:px-6">{footer}</div>}
      </div>
    </dialog>
  );
}
