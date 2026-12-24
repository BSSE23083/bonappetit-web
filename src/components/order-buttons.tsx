"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import clsx from "clsx";
import { Check } from "lucide-react";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { useStore } from "@/lib/store";
import { instagramDmHref } from "@/lib/order-message";

/**
 * "Order on WhatsApp" opens a chat with the bakery with the order already typed.
 * "Order on Instagram" copies the same message and opens a DM (Instagram can't pre-fill text).
 * `check` runs first; return false to stop (e.g. a required field is missing).
 */
export function OrderButtons({
  text,
  check,
  compact,
  stacked,
  label = "Order on WhatsApp",
}: {
  text: () => string;
  check?: () => boolean;
  compact?: boolean;
  /** One button per row, for narrow columns. */
  stacked?: boolean;
  label?: string;
}) {
  const { settings, wa } = useStore();
  const [copied, setCopied] = useState(false);
  const ig = instagramDmHref(settings.instagram);
  const paused = settings.takingOrders === false;

  const openWhatsApp = () => {
    if (paused || (check && !check())) return;
    window.open(wa(text()), "_blank", "noopener");
  };

  const openInstagram = async () => {
    if (paused || (check && !check())) return;
    // Open the window first (inside the click) so pop-up blockers allow it, then copy.
    // No "noopener" here: with it, open() always returns null and we could not tell if it was blocked.
    const win = window.open(ig, "_blank");
    if (win) win.opener = null;
    try {
      await navigator.clipboard.writeText(text());
      setCopied(true);
      setTimeout(() => setCopied(false), 6000);
    } catch {
      /* clipboard blocked: the customer can still type their order */
    }
    if (!win) window.location.href = ig;
  };

  if (paused) {
    return (
      <p className="rounded-2xl bg-warning-bg p-4 text-[14px] font-medium text-warning">
        We’re not taking new orders right now. Please check back soon.
      </p>
    );
  }

  return (
    <div className={clsx("flex gap-2", compact ? "min-w-0 flex-1 flex-row" : "w-full flex-col", !compact && !stacked && "sm:flex-row")}>
      <motion.button
        type="button"
        onClick={openWhatsApp}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.96 }}
        className="btn-shine relative flex h-[52px] shrink-0 grow basis-auto items-center whitespace-nowrap justify-center gap-2 overflow-hidden rounded-full bg-[#25D366] text-[16px] font-semibold text-white transition-colors hover:bg-[#1ebe5a]"
      >
        <WhatsAppIcon className="size-5" />
        {compact ? "WhatsApp" : label}
      </motion.button>
      {ig && (
        <div className={clsx("relative", compact ? "shrink-0" : !stacked && "sm:w-[44%]")}>
          <motion.button
            type="button"
            onClick={openInstagram}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            aria-label="Order on Instagram"
            className={clsx(
              "flex h-[52px] items-center justify-center gap-2 rounded-full border-2 border-forest-800 bg-white text-[15px] font-semibold text-forest-800 hover:bg-forest-50",
              compact ? "w-[52px] px-0" : "w-full",
            )}
          >
            <InstagramIcon className="size-5" />
            {!compact && "Instagram"}
          </motion.button>
          <AnimatePresence>
            {copied && (
              <motion.p
                role="status"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={clsx(
                  "absolute z-10 flex w-[240px] items-start gap-2 rounded-xl bg-forest-900 p-3 text-[13px] text-cream-50 shadow-lg",
                  compact ? "bottom-[60px] right-0" : "right-0 top-[60px]",
                )}
              >
                <Check className="mt-0.5 size-4 shrink-0 text-rose-300" strokeWidth={3} />
                Order copied. Paste it in the Instagram chat and send.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function useOrderApps() {
  const { settings } = useStore();
  return { open: settings.takingOrders !== false, apps: settings.instagram ? "WhatsApp or Instagram" : "WhatsApp" };
}

/** Top of an order form: tells customers to fill it in before pressing a button. */
export function HowToOrder({ className }: { className?: string }) {
  const { open, apps } = useOrderApps();
  if (!open) return null;
  const steps = [
    ["Fill in your details", "Make your choices below and pick a date."],
    [`Tap ${apps}`, "We write the order message for you."],
    ["Send the message", apps === "WhatsApp" ? "It’s already typed, just press send." : "On WhatsApp just press send. On Instagram, paste it first."],
  ];
  return (
    <div className={clsx("rounded-[20px] border border-rose-300 bg-rose-100 p-5", className)}>
      <h2 className="text-[17px] font-bold text-forest-900">How to order</h2>
      <ol className="mt-3 space-y-3">
        {steps.map(([title, sub], i) => (
          <li key={title} className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-forest-800 text-[14px] font-bold text-cream-50">{i + 1}</span>
            <span>
              <span className="block text-[15px] font-semibold leading-7 text-forest-900">{title}</span>
              <span className="block text-[14px] text-ink-2">{sub}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** One-line reminder right above the order buttons. */
export function OrderHint({ className }: { className?: string }) {
  const { open, apps } = useOrderApps();
  if (!open) return null;
  return <p className={clsx("text-center font-semibold", className)}>Fill in the details first, then tap {apps}.</p>;
}
