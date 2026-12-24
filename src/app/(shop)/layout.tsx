import { Suspense } from "react";
import { Providers } from "@/components/providers";
import { Header, TabBar } from "@/components/header";
import { Mascot } from "@/components/mascot";
import { ScrollProgress } from "@/components/chrome";
import { IntroProvider } from "@/lib/intro";
import { StoreProvider } from "@/lib/store";
import { getFlavours, getSettings } from "@/lib/queries";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [settings, flavours] = await Promise.all([getSettings(), getFlavours()]);
  return (
    <StoreProvider value={{ settings, flavours }}>
      <Providers>
        <IntroProvider>
        <div className="min-h-dvh overflow-x-clip bg-cream-50">
        <Suspense fallback={null}>
          <ScrollProgress />
        </Suspense>
        <Suspense fallback={<div className="sticky top-0 z-40 h-[100px] bg-forest-900 md:h-[112px]" />}>
          <Header />
        </Suspense>
        {children}
        <Suspense fallback={null}>
          <Mascot />
        </Suspense>
        <Suspense fallback={null}>
          <TabBar />
        </Suspense>
        </div>
        </IntroProvider>
      </Providers>
    </StoreProvider>
  );
}
