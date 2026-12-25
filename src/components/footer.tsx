import Image from "next/image";
import Link from "next/link";
import { HomeLink } from "./home-link";
import { InstagramIcon, WhatsAppIcon } from "./icons";
import { Wave, C } from "./wave";
import { whatsappHref } from "@/lib/data";
import { getSettings } from "@/lib/queries";

export async function Footer({ waveFrom = C.cream50 }: { waveFrom?: string }) {
  const s = await getSettings();
  const wa = whatsappHref(s.whatsappNumber);
  const ig = s.instagram ? (s.instagram.startsWith("http") ? s.instagram : `https://instagram.com/${s.instagram.replace(/^@/, "")}`) : null;
  const cols = [
    { h: "Shop", links: [["Cakes", "/cakes"], ["Brownies", "/brownies"], ["Custom cakes", "/custom"], ["Our flavours", "/#flavours"]] },
    { h: "Help", links: [["How to order", "/contact"], ["Pickup info", "/contact"], ["Contact us", "/contact"]] },
  ];
  return (
    <footer className="bg-forest-900 pb-28 md:pb-0">
      <Wave top={waveFrom} bottom={C.forest900} />
      <div className="bg-forest-900 text-cream-50">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 pb-10 pt-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-6 md:pt-16">
          <div className="flex flex-col items-center gap-4 text-center md:items-start md:text-left">
            <HomeLink>
              <Image src="/images/logo.png" alt="Bon Appétit" width={120} height={126} />
            </HomeLink>
            <p className="max-w-[320px] text-[15px] text-forest-100">Home-baked cakes and brownies, made to order in small batches.</p>
            <div className="flex gap-2.5">
              <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border-[1.5px] border-cream-100 px-4 text-[14px] font-semibold transition-colors hover:bg-cream-50 hover:text-forest-900">
                <WhatsAppIcon className="size-[18px]" /> WhatsApp
              </a>
              {ig && (
                <a href={ig} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border-[1.5px] border-cream-100 px-4 text-[14px] font-semibold transition-colors hover:bg-cream-50 hover:text-forest-900">
                  <InstagramIcon /> Instagram
                </a>
              )}
            </div>
          </div>
          {cols.map((c) => (
            <div key={c.h} className="hidden md:block">
              <p className="sticker mb-4 text-rose-300">{c.h}</p>
              <ul className="space-y-3 text-[15px]">
                {c.links.map(([l, h]) => (
                  <li key={l}>
                    <Link href={h} className="transition-colors hover:text-rose-300">{l}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="hidden md:block">
            <p className="sticker mb-4 text-rose-300">Visit</p>
            <ul className="space-y-3 text-[15px]">
              <li>{s.hours}</li>
              <li>{s.pickupAddress ? `Pickup: ${s.pickupAddress}` : "Pickup by appointment"}</li>
              <li>Pickup only · ready from tomorrow</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-forest-800">
          <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 px-6 py-6 text-[13px] text-forest-100 md:flex-row">
            <span>© 2026 Bon Appétit</span>
            <Link href="/contact" className="hover:text-rose-300">Pickup, refunds & contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
