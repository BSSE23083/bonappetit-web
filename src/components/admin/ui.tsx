import Link from "next/link";
import clsx from "clsx";

export const ORDER_TONE: Record<string, string> = {
  Placed: "bg-info-bg text-info",
  Confirmed: "bg-info-bg text-info",
  Baking: "bg-warning-bg text-warning",
  Ready: "bg-success-bg text-success",
  "Picked up": "bg-success-bg text-success",
  // older orders from before pickup-only
  "Out for delivery": "bg-info-bg text-info",
  Delivered: "bg-success-bg text-success",
  Cancelled: "bg-berry-50 text-berry-600",
  "Quote pending": "bg-warning-bg text-warning",
  "Quote sent": "bg-info-bg text-info",
  Accepted: "bg-success-bg text-success",
  Declined: "bg-berry-50 text-berry-600",
};

export function Pill({ status, className }: { status: string; className?: string }) {
  return (
    <span className={clsx("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold", ORDER_TONE[status] ?? "bg-cream-100 text-ink-2", className)}>
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[30px] font-bold leading-tight text-forest-900 md:text-[36px]">{title}</h1>
        {sub && <p className="mt-1 text-[15px] text-ink-2">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Card({ children, className, title, action }: { children: React.ReactNode; className?: string; title?: string; action?: React.ReactNode }) {
  return (
    <section className={clsx("rounded-[20px] border border-line bg-white p-5 md:p-6", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[17px] font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Tabs({ items, active }: { items: { label: string; href: string; count?: number; value: string }[]; active: string }) {
  return (
    <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
      {items.map((t) => {
        const on = t.value === active;
        return (
          <Link
            key={t.value}
            href={t.href}
            className={clsx(
              "inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors",
              on ? "bg-forest-800 text-cream-50" : "border border-line bg-white text-ink hover:border-line-strong",
            )}
          >
            {t.label}
            {t.count != null && <span className={clsx("rounded-full px-1.5 text-[12px]", on ? "bg-forest-600" : "bg-cream-100")}>{t.count}</span>}
          </Link>
        );
      })}
    </div>
  );
}

export function Empty({ title, body }: { title: string; body?: string }) {
  return (
    <div className="rounded-[20px] border border-dashed border-line-strong bg-white px-6 py-12 text-center">
      <p className="font-display text-[22px] font-bold">{title}</p>
      {body && <p className="mt-1 text-[15px] text-ink-2">{body}</p>}
    </div>
  );
}

export function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-56 animate-pulse rounded-xl bg-cream-200" />
      <div className="grid gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-[20px] bg-cream-200" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-[20px] bg-cream-200" />
    </div>
  );
}

export const inputCls =
  "h-11 w-full rounded-xl border border-line-strong bg-white px-3.5 text-[15px] outline-none transition-shadow placeholder:text-ink-3 focus:border-forest-800 focus:ring-2 focus:ring-forest-800/20";

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="text-[14px] font-semibold">{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {hint && <span className="mt-1 block text-[12px] text-ink-2">{hint}</span>}
    </label>
  );
}

/** Opens WhatsApp with a ready-made message to the customer. */
export function waTo(phone: string, text: string) {
  const n = phone.replace(/\D/g, "");
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
