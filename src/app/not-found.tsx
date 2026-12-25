import Image from "next/image";
import { HomeLink } from "@/components/home-link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-dvh bg-cream-50">
    <div className="flex justify-center bg-forest-900 py-3">
      <HomeLink>
        <Image src="/images/logo.png" alt="Bon Appétit" width={160} height={169} className="h-11 w-auto" />
      </HomeLink>
    </div>
    <section className="mx-auto flex min-h-[70vh] max-w-[520px] flex-col items-center justify-center px-6 pb-24 text-center">
      <p className="sticker text-berry-600">404</p>
      <h1 className="display-lg mt-3 text-[44px] text-forest-900">This page crumbled</h1>
      <p className="mt-3 text-[16px] text-ink-2">We couldn’t find what you were looking for. Let’s get you back to something sweet.</p>
      <div className="mt-7 flex gap-3">
        <Button href="/" arrow>
          Home
        </Button>
        <Button href="/cakes" variant="secondary">
          Cakes
        </Button>
      </div>
    </section>
    </div>
  );
}
