"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { motion } from "motion/react";
import clsx from "clsx";
import { setOrderPaid, setOrderStatus, setProductActive, setRequestStatus, setTakingOrders } from "@/app/admin/actions";
import type { OrderStatus, RequestStatus } from "@/db/schema";

/** Generic async button for one admin action, with a pending state. */
export function ActionButton({
  run,
  children,
  variant = "primary",
  className,
  confirm,
}: {
  run: () => Promise<unknown>;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  className?: string;
  confirm?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const styles = {
    primary: "bg-forest-800 text-cream-50 hover:bg-forest-900",
    secondary: "border-[1.5px] border-forest-800 text-forest-800 hover:bg-forest-50",
    danger: "text-berry-600 hover:bg-berry-50",
    ghost: "text-forest-800 hover:bg-forest-50",
  };
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      disabled={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          await run();
          router.refresh();
        });
      }}
      className={clsx("inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[14px] font-semibold transition-colors disabled:opacity-60", styles[variant], className)}
    >
      {pending && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </motion.button>
  );
}

export function Toggle({ on, onChange, label, disabled, onDark }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; onDark?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={clsx("flex h-7 w-12 shrink-0 items-center rounded-full p-[3px] transition-colors disabled:opacity-50", on ? clsx("justify-end", onDark ? "bg-rose-300" : "bg-forest-800") : clsx("justify-start", onDark ? "bg-white/25" : "bg-line-strong"))}
    >
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className="size-[22px] rounded-full bg-white shadow" />
    </button>
  );
}

export function TakingOrdersToggle({ initial }: { initial: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <Toggle
      on={on}
      onDark
      disabled={pending}
      label="Taking orders"
      onChange={(v) => {
        setOn(v);
        start(async () => {
          await setTakingOrders(v);
          router.refresh();
        });
      }}
    />
  );
}

export function ProductActiveToggle({ slug, initial }: { slug: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <Toggle
      on={on}
      disabled={pending}
      label="On sale"
      onChange={(v) => {
        setOn(v);
        start(async () => {
          await setProductActive(slug, v);
        });
      }}
    />
  );
}

export function StatusButtons({ code, method, status, paid, payment }: { code: string; method: "delivery" | "pickup"; status: OrderStatus; paid: boolean; payment: "cod" | "bank" }) {
  const flow: OrderStatus[] = method === "delivery" ? ["Placed", "Confirmed", "Baking", "Ready", "Out for delivery", "Delivered"] : ["Placed", "Confirmed", "Baking", "Ready", "Delivered"];
  const i = flow.indexOf(status);
  const next = i >= 0 && i < flow.length - 1 ? flow[i + 1] : null;
  const label: Partial<Record<OrderStatus, string>> = {
    Confirmed: "Confirm order",
    Baking: "Start baking",
    Ready: "Mark ready",
    "Out for delivery": "Out for delivery",
    Delivered: method === "pickup" ? "Picked up" : "Mark delivered",
  };
  return (
    <div className="flex flex-col gap-2">
      {next && status !== "Cancelled" && (
        <ActionButton run={() => setOrderStatus(code, next)} className="h-12 w-full text-[15px]">
          {label[next] ?? next}
        </ActionButton>
      )}
      <div className="flex flex-wrap gap-2">
        {status !== "Cancelled" && (
          <ActionButton run={() => setOrderPaid(code, !paid)} variant="secondary" className="flex-1">
            {paid ? "Mark unpaid" : payment === "bank" ? "Transfer received" : "Mark paid"}
          </ActionButton>
        )}
        {i > 0 && status !== "Cancelled" && (
          <ActionButton run={() => setOrderStatus(code, flow[i - 1])} variant="ghost">
            Undo step
          </ActionButton>
        )}
      </div>
      {status !== "Cancelled" && status !== "Delivered" ? (
        <ActionButton run={() => setOrderStatus(code, "Cancelled")} variant="danger" confirm="Cancel this order? The customer will see it as cancelled.">
          Cancel order
        </ActionButton>
      ) : status === "Cancelled" ? (
        <ActionButton run={() => setOrderStatus(code, "Placed")} variant="ghost">
          Restore order
        </ActionButton>
      ) : null}
    </div>
  );
}

export function RequestStatusButton({ code, to, children, variant }: { code: string; to: RequestStatus; children: React.ReactNode; variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  return (
    <ActionButton run={() => setRequestStatus(code, to)} variant={variant}>
      {children}
    </ActionButton>
  );
}
