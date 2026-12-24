"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { ArrowRight, Cake, MessageSquareText, Upload } from "lucide-react";
import { Reveal, SplitHeading, Stagger, StaggerItem } from "@/components/motion";
import { Button, Sticker } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import { OCCASIONS, type Product, rs } from "@/lib/data";
import { useIntro } from "@/lib/intro";
import { useStore } from "@/lib/store";

/* ---------------- What are we celebrating ---------------- */
/** No background of its own: the cake opening's backdrop shows through and turns forest green. */
export function Occasions() {
  const cards = OCCASIONS.map((o) => ({ href: `/cakes?occasion=${o.id}`, title: o.short, sub: o.note, img: o.image, pos: "center 40%" }));
  return (
    <section>
      <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-24 md:px-6 md:pb-24 md:pt-32">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <Reveal>
              <Sticker tone="rose" className="bg-transparent px-0! text-rose-300">Shop by occasion</Sticker>
            </Reveal>
            <SplitHeading text="What are we celebrating?" className="display-lg mt-3 text-[38px] text-cream-50 md:text-[56px]" />
          </div>
          <Reveal delay={0.2} className="hidden md:block">
            <Link href="/cakes" className="group inline-flex whitespace-nowrap items-center gap-2 text-[16px] font-semibold text-cream-50">
              Browse the full menu
              <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>

        <Stagger className="mt-8 grid grid-cols-2 gap-3.5 md:mt-12 md:grid-cols-3 md:gap-6" gap={0.1}>
          {cards.map((c) => (
            <StaggerItem key={c.title}>
              <Link href={c.href} className="group block">
                <motion.div
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 280, damping: 20 }}
                  className="rounded-[22px] border-2 border-rose-300 bg-white p-2 transition-shadow duration-500 group-hover:shadow-[0_28px_50px_-24px_rgb(0_0_0/0.55)] md:rounded-[28px] md:p-3"
                >
                  <div className="relative aspect-[6/5] overflow-hidden rounded-[16px] md:rounded-[20px]">
                    <Image
                      src={c.img}
                      alt={c.title}
                      fill
                      // Right behind the cake: a quick flick gets here before lazy loading would
                      loading="eager"
                      fetchPriority="low"
                      sizes="(min-width: 768px) 380px, 50vw"
                      className="object-cover transition-transform duration-[1.1s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.08]"
                      style={{ objectPosition: c.pos }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-1.5 pb-1.5 pt-3 md:px-2 md:pb-2 md:pt-4">
                    <div className="min-w-0">
                      <h3 className="font-display text-[19px] font-bold text-forest-900 md:text-[22px] lg:text-[28px]">{c.title}</h3>
                      <p className="mt-0.5 min-h-[2lh] text-[13px] leading-snug text-ink-2 lg:mt-0 lg:min-h-0 lg:text-[15px]">{c.sub}</p>
                    </div>
                    <span className="hidden size-9 shrink-0 place-items-center rounded-full bg-forest-800 text-cream-50 transition-transform duration-500 group-hover:-rotate-45 lg:grid lg:size-12">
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
              <Sticker tone="rose" className="bg-transparent px-0!">This week’s favourites</Sticker>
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
          className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:mt-12 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0"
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
    { n: "Step 1", t: "Tell us", d: "Describe your dream cake and send it to us on WhatsApp, with photos.", icon: Upload, dark: false, rot: -2 },
    { n: "Step 2", t: "We reply", d: "Our team replies within 24 hours with a price and any questions.", icon: MessageSquareText, dark: true, rot: 1.5 },
    { n: "Step 3", t: "We bake it", d: "Confirm in the chat to book your date, then pick it up fresh.", icon: Cake, dark: false, rot: -1 },
  ];
  return (
    <section className="overflow-x-clip bg-rose-100">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pb-16 pt-12 md:grid-cols-2 md:gap-10 lg:grid-cols-[480px_1fr] lg:gap-20 md:px-6 md:pb-24 md:pt-16">
        <div>
          <Reveal>
            <Sticker tone="rose" className="bg-transparent px-0!">Custom cakes</Sticker>
          </Reveal>
          <SplitHeading
            text="Got a cake in your head? Let’s bake it."
            className="display-lg mt-3 text-[38px] text-forest-900 md:text-[56px]"
          />
          <Reveal delay={0.15}>
            <p className="mt-5 max-w-[440px] text-[16px] leading-relaxed text-ink-2 md:text-[18px]">
              Describe your idea, send it to us on WhatsApp, and our team will reply within 24 hours with a price.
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
        <Stagger className="flex flex-col gap-6" gap={0.14}>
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

/* ---------------------------------------------------------------- Our flavours */
export function Flavours() {
  const { flavours, wa } = useStore();
  const cake = flavours.filter((f) => f.kind === "cake" && f.active !== false);
  const classic = cake.filter((f) => !f.tag);
  const seasonal = cake.filter((f) => f.tag === "Seasonal");
  const signature = cake.filter((f) => f.tag === "Signature");
  const sigPrice = signature.find((f) => f.surcharge)?.surcharge;
  const { setInFlavours } = useIntro();
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!section.current) return;
    // In view = it covers the middle of the screen
    const seen = new IntersectionObserver((e) => setInFlavours(e[e.length - 1].isIntersecting), { rootMargin: "-50% 0px -50% 0px" });
    seen.observe(section.current);
    return () => {
      seen.disconnect();
      setInFlavours(false);
    };
  }, [setInFlavours]);
  if (!cake.length) return null;

  return (
    <section ref={section} id="flavours" className="scroll-mt-24 bg-cream-50">
      <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-12 md:px-6 md:pb-24 md:pt-16">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <Reveal>
              <Sticker tone="rose" className="bg-transparent px-0!">Any cake, any flavour</Sticker>
            </Reveal>
            <SplitHeading text="Our flavours" className="display-lg mt-3 text-[38px] text-forest-900 md:text-[56px]" />
          </div>
          <Reveal delay={0.15}>
            <p className="max-w-[380px] text-[15px] text-ink-2 md:text-right md:text-[16px]">
              Pick a design, then make it yours. Every cake comes in any of these flavours.
            </p>
          </Reveal>
        </div>

        <div className="mt-8 grid gap-5 md:mt-12 lg:grid-cols-[1fr_400px] lg:gap-8">
          {/* Classic + seasonal */}
          <div className="flex flex-col">
            <Stagger className="grid flex-1 gap-3 sm:grid-cols-2 md:gap-4 lg:auto-rows-fr" gap={0.06}>
              {[...classic, ...seasonal].map((f) => (
                <StaggerItem key={f.id}>
                  <motion.div
                    whileHover={{ y: -3 }}
                    transition={{ type: "spring", stiffness: 320, damping: 22 }}
                    className="flex h-full items-center gap-4 rounded-[20px] border border-line bg-white p-4"
                  >
                    <FlavourDot colour={f.swatch} />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-[18px] font-bold leading-tight text-forest-900 md:text-[20px]">{f.name}</h3>
                      <p className="mt-0.5 text-[13px] text-ink-2">{f.note}</p>
                    </div>
                    {f.tag === "Seasonal" && (
                      <span className="sticker shrink-0 self-start rounded-full bg-rose-100 px-2.5 py-1 text-[12px]! normal-case tracking-normal! text-berry-600">Seasonal</span>
                    )}
                  </motion.div>
                </StaggerItem>
              ))}
              <StaggerItem>
                <a
                  href={wa("Hi Bon Appétit! Which flavour would you recommend for my cake?")}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex h-full items-center gap-4 rounded-[20px] border-[1.5px] border-dashed border-forest-600 bg-forest-50 p-4 transition-colors hover:bg-forest-100"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-forest-800 md:size-14">
                    <MessageSquareText className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-display block text-[18px] font-bold leading-tight text-forest-900 md:text-[20px]">Can’t decide?</span>
                    <span className="mt-0.5 block text-[13px] text-forest-800">Ask us on WhatsApp</span>
                  </span>
                  <ArrowRight className="size-5 text-forest-800 transition-transform group-hover:translate-x-1" />
                </a>
              </StaggerItem>
            </Stagger>
            {seasonal.length > 0 && (
              <p className="mt-4 text-[13px] text-ink-3">Seasonal flavours are available while the fruit is in season.</p>
            )}
          </div>

          {/* Signature */}
          {signature.length > 0 && (
            <Reveal delay={0.1}>
              <div className="relative h-full overflow-hidden rounded-[28px] bg-forest-900 p-6 text-cream-50 md:p-8">
                <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-rose-300/15" />
                <Sticker tone="rose" className="bg-rose-300 text-forest-900">
                  Signature{sigPrice ? ` · + ${rs(sigPrice)}` : ""}
                </Sticker>
                <h3 className="font-display mt-4 text-[30px] font-bold leading-tight md:text-[36px]">Our specials</h3>
                <p className="mt-2 text-[15px] text-forest-100">The ones people come back for. Rich, layered and only made here.</p>
                <ul className="mt-6 flex flex-col gap-3">
                  {signature.map((f) => (
                    <li
                      key={f.id}
                      className="flex items-center gap-4 rounded-[18px] bg-forest-800 p-4"
                    >
                      <FlavourDot colour={f.swatch} ring="ring-rose-300/60" />
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-[20px] font-bold leading-tight">{f.name}</p>
                        <p className="text-[14px] text-rose-300">{f.note}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <Link href="/cakes" className="group mt-6 inline-flex items-center gap-2 text-[15px] font-semibold text-cream-50">
                  Choose a cake <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}

/** A glossy "frosting" swatch. */
function FlavourDot({ colour, ring = "ring-black/5" }: { colour: string; ring?: string }) {
  return (
    <span
      className={`block size-12 shrink-0 rounded-full ring-2 md:size-14 ${ring}`}
      style={{ background: `radial-gradient(circle at 32% 28%, rgb(255 255 255 / 0.55), transparent 42%), ${colour}` }}
    />
  );
}
