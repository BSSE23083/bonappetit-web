"use client";

import Image from "next/image";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Cake, Clock, Sparkles } from "lucide-react";
import { Button, Sticker } from "@/components/ui/button";
import { SplitHeading } from "@/components/motion";

const EASE = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <section ref={ref} className="relative overflow-hidden bg-rose-300">
      <div className="mx-auto grid max-w-[1200px] items-center gap-6 px-5 pb-12 pt-8 md:grid-cols-[1.1fr_1fr] md:gap-12 md:px-6 md:pb-20 md:pt-16">
        <motion.div style={{ y: copyY, opacity: copyOpacity }} className="flex flex-col items-center text-center md:items-start md:text-left">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
            <Sticker>Home-baked · made to order</Sticker>
          </motion.div>
          <SplitHeading
            as="h1"
            immediate
            delay={0.1}
            text="Baked with love, sliced with joy."
            className="display-xl mt-5 max-w-[620px] text-[46px] text-forest-900 sm:text-[60px] md:text-[78px]"
          />
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.55 }}
            className="mt-5 max-w-[500px] text-[16px] leading-relaxed text-forest-900 md:text-[18px]"
          >
            Cakes by the pound, walnut &amp; cranberry brownies and custom creations, baked fresh in our home kitchen for every
            celebration.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.7 }}
            className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start"
          >
            <Button href="/cakes" arrow magnetic>
              Shop cakes
            </Button>
            <Button href="/custom" variant="secondary" magnetic className="border-forest-900 text-forest-900 hover:bg-forest-900">
              Design a custom cake
            </Button>
          </motion.div>
          <motion.ul
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.9 } } }}
            className="mt-8 hidden flex-wrap gap-6 md:flex"
          >
            {[
              [Clock, "Ready from tomorrow"],
              [Cake, "Baked to order"],
              [Sparkles, "Custom designs"],
            ].map(([Icon, label]) => {
              const I = Icon as typeof Clock;
              return (
                <motion.li
                  key={label as string}
                  variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
                  className="flex items-center gap-2 text-[14px] font-semibold text-forest-900"
                >
                  <span className="grid size-9 place-items-center rounded-full bg-cream-50">
                    <I className="size-[18px]" />
                  </span>
                  {label as string}
                </motion.li>
              );
            })}
          </motion.ul>
        </motion.div>

        {/* Arch photo + stickers */}
        <div className="relative mx-auto aspect-[440/560] w-[78%] max-w-[440px] md:w-full">
          <motion.div
            className="absolute inset-0 overflow-hidden rounded-t-full rounded-b-[32px] border-[6px] border-cream-50 shadow-[0_30px_60px_-30px_rgb(23_59_53/0.6)] md:border-8"
            initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            transition={{ duration: 1.2, ease: EASE, delay: 0.2 }}
          >
            <motion.div className="absolute -inset-y-[8%] inset-x-0" style={{ y: imgY, scale: imgScale }}>
              <motion.div
                className="relative size-full"
                initial={{ scale: 1.3 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.6, ease: EASE, delay: 0.2 }}
              >
                <Image
                  src="/images/hero-ruffle.jpg"
                  alt="Pleated ruffle cake"
                  fill
                  priority
                  sizes="(min-width: 768px) 440px, 78vw"
                  className="object-cover"
                />
              </motion.div>
            </motion.div>
          </motion.div>

          <motion.div
            className="absolute -left-[9%] top-[14%]"
            initial={{ scale: 0, rotate: -60 }}
            animate={{ scale: 1, rotate: -12 }}
            transition={{ type: "spring", stiffness: 260, damping: 14, delay: 1 }}
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="grid size-[86px] place-items-center rounded-full border-[2.5px] border-forest-900 bg-cream-50 text-center text-forest-900 md:size-[124px]"
            >
              <span>
                <span className="block text-[15px] font-extrabold uppercase tracking-[0.08em] md:text-[20px]">Fresh</span>
                <span className="block text-[11px] font-medium md:text-[13px]">today</span>
              </span>
            </motion.div>
          </motion.div>

          <motion.div
            className="absolute -right-[6%] bottom-[12%]"
            initial={{ scale: 0, rotate: 40 }}
            animate={{ scale: 1, rotate: 8 }}
            transition={{ type: "spring", stiffness: 260, damping: 14, delay: 1.15 }}
          >
            <motion.div
              animate={{ y: [0, 7, 0] }}
              transition={{ duration: 4.6, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
              className="rounded-[18px] bg-forest-900 px-4 py-2.5 text-center text-cream-50 shadow-lg md:rounded-[20px] md:px-5 md:py-3.5"
            >
              <span className="sticker block text-[10px] text-rose-300 md:text-[12px]">from</span>
              <span className="block text-[17px] font-bold md:text-[24px]">Rs 2,700</span>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
