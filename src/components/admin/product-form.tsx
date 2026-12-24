"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState, useTransition } from "react";
import { ChevronLeft, ImagePlus, Plus, Star, Trash2, X } from "lucide-react";
import clsx from "clsx";
import { deleteProduct, saveProduct } from "@/app/admin/actions";
import { OCCASIONS, type Category, type Flavour, type Product, type ProductImage, type SizeOption } from "@/lib/data";
import { shrinkImage } from "@/lib/image-resize";
import { Card, Field, inputCls } from "./ui";
import { Toggle } from "./controls";

type SizeRow = SizeOption & { key: number };
type NewImg = { key: string; file: File; url: string };

export function ProductForm({ product, flavours, category: initialCat }: { product?: Product & { sort?: number }; flavours: Flavour[]; category: Category }) {
  const router = useRouter();
  const isNew = !product;
  const [category, setCategory] = useState<Category>(product?.category ?? initialCat);
  const [name, setName] = useState(product?.name ?? "");
  const [short, setShort] = useState(product?.short ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [badge, setBadge] = useState(product?.badge ?? "");
  const [active, setActive] = useState(product?.active !== false);
  const [sort, setSort] = useState(String(product?.sort ?? 0));
  const [sizes, setSizes] = useState<SizeRow[]>(
    (product?.sizes ?? (initialCat === "cakes" ? [{ id: "1lb", label: "1 lb", price: 0, serves: "4–6 people" }, { id: "2lb", label: "2 lb", price: 0, serves: "8–10 people" }] : [{ id: "", label: "6 pcs", price: 0 }])).map((s, i) => ({
      ...s,
      available: s.available !== false,
      key: i,
    })),
  );
  const [flavourIds, setFlavourIds] = useState<string[]>(product?.flavourIds ?? flavours.filter((f) => f.kind === (initialCat === "cakes" ? "cake" : "brownie") && f.active !== false).map((f) => f.id));
  const [occasions, setOccasions] = useState<string[]>(product?.occasions ?? []);
  const [message, setMessage] = useState(product?.messageOnCake ?? initialCat === "cakes");
  const [mixUpTo, setMixUpTo] = useState(String(product?.mixUpTo ?? ""));
  const [images, setImages] = useState<ProductImage[]>(product?.images ?? []);
  const [newImgs, setNewImgs] = useState<NewImg[]>([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const kind = category === "cakes" ? "cake" : "brownie";
  const available = flavours.filter((f) => f.kind === kind);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, 8 - images.length - newImgs.length);
    const out = await Promise.all(picked.map(async (f) => {
      const small = await shrinkImage(f, 2000, 0.86);
      return { key: `${f.name}-${f.lastModified}`, file: small, url: URL.createObjectURL(small) };
    }));
    setNewImgs((n) => [...n, ...out]);
  };

  const submit = () =>
    start(async () => {
      setError("");
      setSaved(false);
      const fd = new FormData();
      if (product) fd.set("existingSlug", product.slug);
      fd.set("name", name);
      fd.set("category", category);
      fd.set("short", short);
      fd.set("description", description);
      fd.set("badge", badge);
      fd.set("active", String(active));
      fd.set("sort", sort);
      fd.set("sizes", JSON.stringify(sizes.map((s) => ({ id: s.id, label: s.label, serves: s.serves, available: s.available, price: Number(s.price) || 0 }))));
      fd.set("flavourIds", JSON.stringify(flavourIds.filter((id) => available.some((f) => f.id === id))));
      fd.set("occasions", JSON.stringify(category === "cakes" ? occasions : []));
      fd.set("messageOnCake", String(category === "cakes" && message));
      fd.set("mixUpTo", category === "brownies" ? mixUpTo : "");
      fd.set("keepImages", JSON.stringify(images));
      for (const n of newImgs) fd.append("newImages", n.file, n.file.name);
      const r = await saveProduct(fd);
      if (!r.ok) return setError(r.error);
      setSaved(true);
      setNewImgs([]);
      if (isNew && r.slug) router.replace(`/admin/products/${r.slug}`);
      else router.refresh();
    });

  return (
    <div className="mx-auto max-w-[1080px] pb-24">
      <Link href={`/admin/products?cat=${category}`} className="mb-4 inline-flex items-center gap-1 text-[14px] font-semibold text-forest-800">
        <ChevronLeft className="size-4" /> Products
      </Link>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-[32px] font-bold text-forest-900">{isNew ? "New product" : name || "Edit product"}</h1>
        {product && (
          <Link href={`/${product.category}/${product.slug}`} target="_blank" className="text-[14px] font-semibold text-forest-800 hover:underline">
            View in shop ↗
          </Link>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <Card title="Basics">
            <div className="grid gap-4">
              <Field label="Design name" hint="Name the design, not the flavour. Flavours are chosen by the customer.">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bow & Ribbon Cake" className={inputCls} />
              </Field>
              {isNew && (
                <Field label="Category">
                  <div className="flex gap-2">
                    {(["cakes", "brownies"] as const).map((c) => (
                      <button key={c} type="button" onClick={() => setCategory(c)} className={clsx("h-10 rounded-full px-4 text-[14px] font-semibold capitalize", category === c ? "bg-forest-800 text-cream-50" : "border border-line bg-white")}>
                        {c}
                      </button>
                    ))}
                  </div>
                </Field>
              )}
              <Field label="Short line" hint="Shown on brownie cards and in search.">
                <input value={short} onChange={(e) => setShort(e.target.value)} maxLength={120} placeholder="e.g. Satin bow, ribbons and your message" className={inputCls} />
              </Field>
              <Field label="Description">
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} maxLength={1500} className={`${inputCls} h-auto resize-y py-2.5`} />
              </Field>
            </div>
          </Card>

          <Card title={category === "cakes" ? "Sizes & prices (by the pound)" : "Sizes & prices"}>
            <ul className="flex flex-col gap-2">
              <AnimatePresence initial={false}>
                {sizes.map((s) => (
                  <motion.li key={s.key} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] items-center gap-2 border-b border-line pb-3 last:border-0 last:pb-0 sm:grid-cols-[90px_minmax(0,1fr)_120px_auto_auto] sm:border-0 sm:pb-0">
                    <input value={s.label} onChange={(e) => setSizes((r) => r.map((x) => (x.key === s.key ? { ...x, label: e.target.value } : x)))} placeholder={category === "cakes" ? "2 lb" : "6 pcs"} aria-label="Size" className={inputCls} />
                    <input value={s.serves ?? ""} onChange={(e) => setSizes((r) => r.map((x) => (x.key === s.key ? { ...x, serves: e.target.value } : x)))} placeholder="Serves (optional)" aria-label="Serves" className={`${inputCls} col-span-2 sm:col-span-1`} />
                    <span className="relative order-first col-start-2 row-start-1 sm:order-none sm:col-start-auto sm:row-start-auto">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-ink-3">Rs</span>
                      <input value={s.price || ""} inputMode="numeric" onChange={(e) => setSizes((r) => r.map((x) => (x.key === s.key ? { ...x, price: Number(e.target.value.replace(/\D/g, "")) } : x)))} aria-label="Price" className={`${inputCls} pl-8! pr-2.5! text-right font-semibold`} />
                    </span>
                    <Toggle on={s.available !== false} onChange={(v) => setSizes((r) => r.map((x) => (x.key === s.key ? { ...x, available: v } : x)))} label="Available" />
                    <button type="button" onClick={() => setSizes((r) => r.filter((x) => x.key !== s.key))} aria-label="Remove size" className="col-start-3 row-start-1 grid size-11 sm:col-start-auto sm:row-start-auto place-items-center rounded-full text-ink-3 hover:bg-cream-100">
                      <X className="size-4" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <button type="button" onClick={() => setSizes((r) => [...r, { key: Date.now(), id: "", label: "", price: 0, available: true }])} className="mt-2 inline-flex h-11 items-center gap-1.5 text-[14px] font-semibold text-forest-800">
              <Plus className="size-4" /> Add size
            </button>
            <p className="mt-2 text-[12px] text-ink-3">Switch a size off to stop selling it for now.</p>
          </Card>

          <Card title="Flavours offered" action={<Link href="/admin/flavours" className="text-[13px] font-semibold text-forest-800">Manage flavours</Link>}>
            <div className="flex flex-wrap gap-2">
              {available.map((f) => {
                const on = flavourIds.includes(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFlavourIds((ids) => (on ? ids.filter((x) => x !== f.id) : [...ids, f.id]))}
                    className={clsx("inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-[14px] font-semibold", on ? "bg-forest-800 text-cream-50" : "border border-line bg-white", f.active === false && "opacity-50")}
                  >
                    <span className="size-4 rounded-full ring-1 ring-black/10" style={{ background: f.swatch }} />
                    {f.name}
                    {f.surcharge ? ` +${f.surcharge}` : ""}
                  </button>
                );
              })}
            </div>
            {category === "brownies" && (
              <Field label="Mix up to (flavours per box)" hint="Leave empty for a single-flavour item. Set 2–4 to turn it into a build-your-own box." className="mt-4 max-w-[260px]">
                <input value={mixUpTo} inputMode="numeric" onChange={(e) => setMixUpTo(e.target.value.replace(/\D/g, ""))} className={inputCls} />
              </Field>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card title="Photos" action={<span className="text-[12px] text-ink-3">First photo is the cover</span>}>
            <div className="grid grid-cols-3 gap-2">
              {images.map((im, i) => (
                <div key={im.src + i} className="group relative aspect-square overflow-hidden rounded-xl bg-cream-200">
                  <Image src={im.src} alt="" fill sizes="110px" className="object-cover" style={{ objectPosition: im.position ?? "center", scale: im.zoom ?? 1 }} />
                  {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-md bg-forest-800 px-1.5 text-[12px] font-bold text-cream-50">Cover</span>}
                  <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-100 md:opacity-0 md:group-hover:opacity-100">
                    {i > 0 && (
                      <button type="button" onClick={() => setImages((a) => [a[i], ...a.filter((_, j) => j !== i)])} aria-label="Make cover" className="grid size-7 place-items-center rounded-full bg-white/90">
                        <Star className="size-3.5" />
                      </button>
                    )}
                    <button type="button" onClick={() => setImages((a) => a.filter((_, j) => j !== i))} aria-label="Remove photo" className="ml-auto grid size-7 place-items-center rounded-full bg-white/90 text-berry-600">
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {newImgs.map((n) => (
                <div key={n.key} className="relative aspect-square overflow-hidden rounded-xl ring-2 ring-forest-600">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={n.url} alt="" className="size-full object-cover" />
                  <span className="absolute left-1.5 top-1.5 rounded-md bg-forest-600 px-1.5 text-[12px] font-bold text-cream-50">New</span>
                  <button type="button" onClick={() => setNewImgs((a) => a.filter((x) => x.key !== n.key))} aria-label="Remove" className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-white/90 text-berry-600">
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
              {images.length + newImgs.length < 8 && (
                <button type="button" onClick={() => fileRef.current?.click()} className="grid aspect-square place-items-center rounded-xl border-[1.5px] border-dashed border-line-strong text-ink-2 hover:bg-cream-100">
                  <span className="flex flex-col items-center gap-1 text-[12px] font-semibold">
                    <ImagePlus className="size-5" /> Add
                  </span>
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
          </Card>

          <Card title="Options">
            <div className="flex flex-col gap-4">
              <Row label="On sale" sub="Visible in the shop">
                <Toggle on={active} onChange={setActive} label="On sale" />
              </Row>
              {category === "cakes" && (
                <>
                  <div>
                    <p className="text-[14px] font-semibold">Occasions</p>
                    <p className="text-[13px] text-ink-2">Where this cake shows up when customers shop by occasion</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {OCCASIONS.map((o) => {
                        const on = occasions.includes(o.id);
                        return (
                          <button
                            key={o.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() => setOccasions((l) => (on ? l.filter((x) => x !== o.id) : [...l, o.id]))}
                            className={clsx("h-10 rounded-full border px-3.5 text-[13px] font-semibold transition-colors", on ? "border-forest-800 bg-forest-800 text-cream-50" : "border-line bg-white text-ink hover:border-line-strong")}
                          >
                            {o.short}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <Row label="Message on cake" sub="Up to 30 characters, free">
                    <Toggle on={message} onChange={setMessage} label="Message on cake" />
                  </Row>
                </>
              )}
              <Field label="Badge (optional)" hint="e.g. Bestseller, New">
                <input value={badge} onChange={(e) => setBadge(e.target.value)} maxLength={24} className={inputCls} />
              </Field>
              <Field label="Display order" hint="Lower numbers show first">
                <input value={sort} inputMode="numeric" onChange={(e) => setSort(e.target.value.replace(/[^\d-]/g, ""))} className={inputCls} />
              </Field>
            </div>
          </Card>
          {product && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Delete “${product.name}” for good? Past orders keep their details. To hide it for now, switch “On sale” off instead.`)) start(() => deleteProduct(product.slug).then(() => undefined));
              }}
              className="text-[14px] font-semibold text-berry-600 hover:underline"
            >
              Delete product
            </button>
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:left-[248px]">
        <div className="mx-auto flex max-w-[1080px] items-center justify-end gap-3">
          {error && <p className="mr-auto text-[14px] font-medium text-berry-600">{error}</p>}
          {saved && !error && <p className="mr-auto text-[14px] font-medium text-success">Saved. The shop is updated.</p>}
          <motion.button whileTap={{ scale: 0.97 }} onClick={submit} disabled={pending} className="btn-shine inline-flex h-12 items-center gap-2 rounded-full bg-forest-800 px-7 font-semibold text-cream-50 disabled:opacity-60">
            {pending && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
            {isNew ? "Create product" : "Save changes"}
          </motion.button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">{label}</p>
        {sub && <p className="text-[12px] text-ink-2">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
