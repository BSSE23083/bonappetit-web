"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Cake, MessageSquareText, Upload } from "lucide-react";
import { Reveal, SplitHeading, Stagger, StaggerItem } from "@/components/motion";
import { Button, Sticker } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import type { Product } from "@/lib/data";

/* ---------------- What are you craving ---------------- */
export function Cravings() {
  const cards = [
    { href: "/cakes", title: "Cakes", sub: "Sold by the pound, 1 to 4 lb", img: "/images/love-note.jpg", pos: "center" },
    { href: "/brownies", title: "Brownies", sub: "Singles and gift boxes", img: "/images/brownie-box.png", pos: "50% 65%" },
    { href: "/custom", title: "Custom cakes", sub: "Share a photo, get a quote", img: "/images/tiered-floral.jpg", pos: "center 30%" },
  ];
  return (
    <section className="bg-forest-800">
      <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-12 md:px-6 md:pb-24 md:pt-16">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <Reveal>
              <Sticker tone="rose" className="bg-transparent px-0 text-rose-300">Pick your treat</Sticker>
            </Reveal>
            <SplitHeading text="What are you craving?" className="display-lg mt-3 text-[38px] text-cream-50 md:text-[56px]" />
          </div>
          <Reveal delay={0.2} className="hidden md:block">
            <Link href="/cakes" className="group inline-flex items-center gap-2 text-[16px] font-semibold text-cream-50">
              Browse the full menu
              <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>

        <Stagger className="mt-8 grid grid-cols-2 gap-3.5 md:mt-12 md:grid-cols-3 md:gap-6" gap={0.12}>
          {cards.map((c, i) => (
            <StaggerItem key={c.title} className={i === 2 ? "col-span-2 md:col-span-1" : ""}>
              <Link href={c.href} className="group block">
                <motion.div
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 280, damping: 20 }}
                  className="rounded-[22px] border-2 border-rose-300 bg-white p-2 transition-shadow duration-500 group-hover:shadow-[0_28px_50px_-24px_rgb(0_0_0/0.55)] md:rounded-[28px] md:p-3"
                >
                  <div className={`relative overflow-hidden rounded-[16px] md:rounded-[20px] ${i === 2 ? "aspect-[2/1] md:aspect-[6/5]" : "aspect-[6/5]"}`}>
                    <Image
                      src={c.img}
                      alt={c.title}
                      fill
                      sizes="(min-width: 768px) 380px, 50vw"
                      className="object-cover transition-transform duration-[1.1s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.08]"
                      style={{ objectPosition: c.pos }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-1.5 pb-1.5 pt-3 md:px-2 md:pb-2 md:pt-4">
                    <div className="min-w-0">
                      <h3 className="font-display text-[19px] font-bold text-forest-900 md:text-[28px]">{c.title}</h3>
                      <p className="truncate text-[12px] text-ink-2 md:text-[15px]">{c.sub}</p>
                    </div>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-forest-800 text-cream-50 transition-transform duration-500 group-hover:-rotate-45 md:size-12">
                      <ArrowRight className="size-4 md:size-5" />
                    </span>
                  </div>
                </motion.div>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ---------------- Fresh out of the oven ---------------- */
export function Favourites({ products }: { products: Product[] }) {
  return (
    <section className="bg-cream-100">
      <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-6 md:px-6 md:pb-24 md:pt-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Reveal>
              <Sticker tone="rose" className="bg-transparent px-0">This week’s favourites</Sticker>
            </Reveal>
            <SplitHeading text="Fresh out of the oven" className="display-lg mt-3 text-[38px] text-forest-900 md:text-[56px]" />
          </div>
          <Reveal delay={0.2}>
            <Link href="/cakes" className="group inline-flex items-center gap-2 whitespace-nowrap text-[15px] font-semibold text-forest-800">
              See all <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
        {/* Mobile: swipeable rail with a peek of the next card. Desktop: 4-up grid. */}
        <Stagger
          className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:mt-12 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0"
          gap={0.1}
        >
          {products.slice(0, 4).map((p) => (
            <StaggerItem key={p.slug} className="w-[68%] shrink-0 snap-start sm:w-[45%] md:w-auto">
              <ProductCard product={p} />
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ---------------- Custom cakes ---------------- */
export function CustomSteps() {
  const steps = [
    { n: "Step 1", t: "Show us", d: "Upload a photo or describe your dream cake.", icon: Upload, dark: false, rot: -2 },
    { n: "Step 2", t: "Get a quote", d: "We reply within 24 hours with a price and any questions.", icon: MessageSquareText, dark: true, rot: 1.5 },
    { n: "Step 3", t: "We bake it", d: "Pay 50% to book your date. We handle the rest.", icon: Cake, dark: false, rot: -1 },
  ];
  return (
    <section className="bg-rose-100">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pb-16 pt-12 md:grid-cols-[480px_1fr] md:gap-20 md:px-6 md:pb-24 md:pt-16">
        <div>
          <Reveal>
            <Sticker tone="rose" className="bg-transparent px-0">Custom cakes</Sticker>
          </Reveal>
          <SplitHeading
            text="Got a cake in your head? Let’s bake it."
            className="display-lg mt-3 text-[38px] text-forest-900 md:text-[56px]"
          />
          <Reveal delay={0.15}>
            <p className="mt-5 max-w-[440px] text-[16px] leading-relaxed text-ink-2 md:text-[18px]">
              Send us a photo or describe your idea. We’ll reply within 24 hours with a price and book your date.
            </p>
          </Reveal>
          <Reveal delay={0.25} className="mt-7">
            <Button href="/custom" arrow magnetic>
              Start a custom order
            </Button>
          </Reveal>
          <Stagger className="mt-8 flex gap-3" gap={0.08}>
            {["/images/red-doodle.jpg", "/images/textured-cake.jpg", "/images/blush-bouquet.jpg"].map((src, i) => (
              <StaggerItem key={src} rotate={[-4, 3, -2][i]}>
                <motion.div
                  whileHover={{ rotate: 0, scale: 1.08, y: -4 }}
                  className="relative size-[84px] overflow-hidden rounded-2xl border-4 border-white shadow-md md:size-[96px]"
                >
                  <Image src={src} alt="" fill sizes="96px" className="object-cover" />
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
        <Stagger className="flex flex-col gap-4" gap={0.14}>
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <StaggerItem key={s.n} rotate={s.rot}>
                <motion.div
                  whileHover={{ rotate: 0, scale: 1.02 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className={`flex items-center gap-5 rounded-[24px] p-5 md:p-6 ${
                    s.dark ? "bg-forest-800 text-cream-50" : "border-2 border-rose-300 bg-white"
                  }`}
                >
                  <span className={`grid size-12 shrink-0 place-items-center rounded-full md:size-14 ${s.dark ? "bg-rose-300 text-forest-900" : "bg-forest-50 text-forest-900"}`}>
                    <Icon className="size-6" />
                  </span>
                  <div>
                    <p className={`sticker ${s.dark ? "text-rose-300" : "text-berry-600"}`}>{s.n}</p>
                    <h3 className="font-display mt-1 text-[22px] font-bold">{s.t}</h3>
                    <p className={`mt-1 text-[15px] ${s.dark ? "text-forest-100" : "text-ink-2"}`}>{s.d}</p>
                  </div>
                </motion.div>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
