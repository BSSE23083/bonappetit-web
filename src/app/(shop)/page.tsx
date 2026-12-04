import { Hero } from "@/components/home/hero";
import { Cravings, CustomSteps, Favourites } from "@/components/home/sections";
import { Marquee } from "@/components/marquee";
import { Footer } from "@/components/footer";
import { Wave, C } from "@/components/wave";
import { getBestsellers } from "@/lib/queries";

export default async function HomePage() {
  const bestsellers = await getBestsellers();
  return (
    <>
      <Hero />
      <Wave top={C.rose300} bottom={C.forest800} />
      <Cravings />
      <Wave top={C.forest800} bottom={C.cream100} />
      <Marquee items={["Baked to order", "Eggless options", "Custom cakes", "Brownie boxes", "Same-day pickup"]} />
      <Favourites products={bestsellers} />
      <Wave top={C.cream100} bottom={C.rose100} />
      <CustomSteps />
      <Footer waveFrom={C.rose100} />
    </>
  );
}
