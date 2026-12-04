import type { OrderLine } from "@/db/schema";
import type { Flavour, Product } from "./data";

/** What the browser sends for each cart line. Prices are never trusted from the client. */
export type LineInput = {
  slug: string;
  sizeId: string;
  flavourId?: string;
  mix?: Record<string, number>;
  eggless?: boolean;
  message?: string;
  qty: number;
};

export type PricedLine = OrderLine;

export function piecesOf(label: string) {
  const n = parseInt(label, 10);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Validates one line against the product and returns its price.
 * Used in the browser for display and on the server as the source of truth.
 */
export function priceLine(
  product: Product,
  flavours: Flavour[],
  input: LineInput,
): { ok: true; line: PricedLine; cakes: number } | { ok: false; error: string } {
  const size = product.sizes.find((s) => s.id === input.sizeId);
  if (!size || size.available === false) return { ok: false, error: `${product.name}: that size isn’t available` };

  const qty = Math.floor(input.qty);
  if (!(qty >= 1 && qty <= 20)) return { ok: false, error: "Quantity must be between 1 and 20" };

  const allowed = new Set(product.flavourIds);
  const active = (id: string) => flavours.find((f) => f.id === id && f.active !== false);
  let surcharge = 0;
  let flavourText: string | undefined;

  if (product.mixUpTo) {
    const pieces = piecesOf(size.label);
    const entries = Object.entries(input.mix ?? {}).filter(([, v]) => v > 0);
    const total = entries.reduce((s, [, v]) => s + v, 0);
    if (total !== pieces) return { ok: false, error: `${product.name}: fill all ${pieces} pieces` };
    if (entries.length > product.mixUpTo) return { ok: false, error: `${product.name}: mix up to ${product.mixUpTo} flavours` };
    for (const [id] of entries) if (!allowed.has(id) || !active(id)) return { ok: false, error: `${product.name}: flavour not available` };
    flavourText = entries.map(([id, v]) => `${active(id)!.name} ×${v}`).join(", ");
  } else if (product.flavourIds.length) {
    const f = input.flavourId ? active(input.flavourId) : undefined;
    if (!f || !allowed.has(f.id)) return { ok: false, error: `${product.name}: choose a flavour` };
    surcharge = f.surcharge;
    flavourText = f.name;
  }

  let eggless = false;
  if (input.eggless) {
    if (!product.eggless?.available) return { ok: false, error: `${product.name}: eggless isn’t offered` };
    eggless = true;
  }

  const message = (input.message ?? "").trim().slice(0, 30) || undefined;
  const unitPrice = size.price + surcharge + (eggless ? product.eggless!.price : 0);

  return {
    ok: true,
    cakes: product.category === "cakes" ? qty : 0,
    line: {
      slug: product.slug,
      name: product.name,
      category: product.category,
      image: product.images[0] ?? { src: "/images/logo.png" },
      sizeId: size.id,
      sizeLabel: size.label,
      flavour: flavourText,
      eggless: eggless || undefined,
      message,
      unitPrice,
      qty,
    },
  };
}

export function deliveryFor(subtotal: number, method: "delivery" | "pickup", fee: number, freeOver: number) {
  if (method === "pickup" || subtotal === 0 || subtotal >= freeOver) return 0;
  return fee;
}
