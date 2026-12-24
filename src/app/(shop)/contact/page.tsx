import type { Metadata } from "next";
import { Clock, MapPin, MessageCircle, Phone, Store, RotateCcw } from "lucide-react";
import { Footer } from "@/components/footer";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { Reveal, SplitHeading } from "@/components/motion";
import { getSettings } from "@/lib/queries";
import { whatsappHref } from "@/lib/data";

export const metadata: Metadata = { title: "Pickup & contact" };

export default async function ContactPage() {
  const s = await getSettings();
  const cards = [
    { icon: MessageCircle, t: "How to order", b: `Choose a cake, its size, flavour and pickup date, then tap Order on WhatsApp. Your order opens already typed out, so just press send. On Instagram (@${s.instagram.replace(/^@/, "") || "bonappetit_pk"}) the order is copied for you to paste in our DMs. We reply to confirm the price and pickup time.` },
    { icon: Store, t: "Pickup only", b: "We don’t deliver at the moment. Every order is collected from our kitchen at a time we agree on WhatsApp. Cakes are packed chilled in our green box." },
    { icon: Clock, t: "Order times", b: `Orders need at least a day, so the earliest pickup is tomorrow. Custom cakes need ${s.customNoticeDays} days’ notice and start at ${s.customMinLb} lb.` },
    { icon: MapPin, t: "Where to collect", b: s.pickupAddress ? `From our kitchen: ${s.pickupAddress}.` : "We’ll share the exact pickup address on WhatsApp when we confirm your order." },
    { icon: RotateCcw, t: "Changes & refunds", b: "Free cancellation up to 24 hours before pickup. Custom-cake advances are refundable until baking starts. Message us on WhatsApp for any change." },
  ];
  return (
    <>
      <section className="mx-auto max-w-[1000px] px-5 pb-16 pt-10 md:px-6 md:pt-14">
        <SplitHeading as="h1" immediate text="Pickup & contact" className="display-lg text-[40px] text-forest-900 md:text-[56px]" />
        <Reveal delay={0.15}>
          <p className="mt-3 text-[17px] text-ink-2">{s.hours}</p>
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {cards.map((c, i) => (
            <Reveal key={c.t} delay={0.05 * i} className={i === cards.length - 1 ? "sm:col-span-2" : undefined}>
              <div className="h-full rounded-[24px] border border-line bg-white p-6">
                <span className="grid size-11 place-items-center rounded-full bg-forest-50"><c.icon className="size-5 text-forest-800" /></span>
                <h2 className="mt-4 font-display text-[22px] font-bold">{c.t}</h2>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{c.b}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.2}>
          <div className="mt-6 flex flex-wrap gap-3 rounded-[24px] bg-forest-800 p-6 text-cream-50">
            <p className="w-full font-display text-[24px] font-bold">Talk to us</p>
            {s.whatsappNumber && (
              <a href={whatsappHref(s.whatsappNumber)} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-cream-50 px-5 font-semibold text-forest-900">
                <WhatsAppIcon className="size-[18px]" /> WhatsApp
              </a>
            )}
            {s.phone && (
              <a href={`tel:${s.phone}`} className="inline-flex h-12 items-center gap-2 rounded-full border-[1.5px] border-cream-100 px-5 font-semibold">
                <Phone className="size-[18px]" /> {s.phone}
              </a>
            )}
            {s.instagram && (
              <a href={s.instagram.startsWith("http") ? s.instagram : `https://instagram.com/${s.instagram.replace(/^@/, "")}`} className="inline-flex h-12 items-center gap-2 rounded-full border-[1.5px] border-cream-100 px-5 font-semibold">
                <InstagramIcon /> Instagram
              </a>
            )}
            {!s.whatsappNumber && !s.phone && !s.instagram && <p className="text-forest-100">Contact details will appear here once they’re added in Admin › Settings.</p>}
          </div>
        </Reveal>
      </section>
      <Footer />
    </>
  );
}
