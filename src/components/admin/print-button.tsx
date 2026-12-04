"use client";

export function PrintButton({ children }: { children: React.ReactNode }) {
  return (
    <button onClick={() => window.print()} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-[14px] font-semibold text-ink hover:border-line-strong">
      {children}
    </button>
  );
}
