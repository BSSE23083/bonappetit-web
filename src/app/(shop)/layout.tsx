import { Suspense } from "react";
import { Providers } from "@/components/providers";
import { Header, TabBar } from "@/components/header";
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
        <div className="group min-h-dvh overflow-x-clip bg-cream-50">
        <Suspense fallback={null}>
          <ScrollProgress />
        </Suspense>
        {/* As tall as the real header, so nothing moves when it arrives. The home page opens without one. */}
        <Suspense
          fallback={
            <div className="group-has-[.intro-stage]:hidden">
              <div className="h-9 bg-rose-300" />
              <div className="h-16 bg-forest-900 md:h-[76px]" />
            </div>
          }
        >
          <Header />
        </Suspense>
        {children}
        <Suspense fallback={null}>
          <TabBar />
        </Suspense>
        </div>
        </IntroProvider>
      </Providers>
    </StoreProvider>
  );
}
