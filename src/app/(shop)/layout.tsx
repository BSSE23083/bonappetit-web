import { Suspense } from "react";
import { Providers } from "@/components/providers";
import { Header, TabBar } from "@/components/header";
import { Mascot } from "@/components/mascot";
import { CartToast, ScrollProgress } from "@/components/chrome";
import { StoreProvider } from "@/lib/store";
import { getFlavours, getSettings } from "@/lib/queries";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [settings, flavours] = await Promise.all([getSettings(), getFlavours()]);
  return (
    <StoreProvider value={{ settings, flavours }}>
      <Providers>
        <ScrollProgress />
        <Suspense fallback={<div className="sticky top-0 z-40 h-[100px] bg-forest-900 md:h-[112px]" />}>
          <Header />
        </Suspense>
        {children}
        <Suspense fallback={null}>
          <Mascot />
        </Suspense>
        <CartToast />
        <Suspense fallback={null}>
          <TabBar />
        </Suspense>
      </Providers>
    </StoreProvider>
  );
}
