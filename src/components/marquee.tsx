/** Tilted ticker strip. Drifts at a steady pace in plain CSS, so it costs nothing while scrolling. */
export function Marquee({ items }: { items: string[] }) {
  const row = (
    <div className="flex shrink-0 items-center">
      {items.map((t) => (
        <span key={t} className="flex items-center">
          <span className="px-6 text-[15px] font-extrabold uppercase tracking-[0.08em] text-cream-50 md:text-[18px]">{t}</span>
          <span className="size-2.5 rounded-full bg-rose-300" />
        </span>
      ))}
    </div>
  );

  return (
    <div className="relative overflow-hidden bg-cream-100 py-7 md:py-10" aria-label={items.join(", ")}>
      <div className="-mx-8 -rotate-2 bg-forest-900 py-3.5 shadow-[0_10px_30px_-12px_rgb(23_59_53/0.5)] md:py-4">
        <div className="ticker flex w-max" aria-hidden>
          {row}
          {row}
          {row}
          {row}
        </div>
      </div>
    </div>
  );
}
