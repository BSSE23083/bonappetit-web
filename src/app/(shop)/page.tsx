import { Hero } from "@/components/home/hero";
import { CustomSteps, Favourites, Occasions } from "@/components/home/sections";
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
      <Occasions />
      <Wave top={C.forest800} bottom={C.cream100} />
      <Marquee items={["Baked to order", "Pickup from tomorrow", "Custom cakes", "Walnut & cranberry brownies", "Made fresh"]} />
      <Favourites products={bestsellers} />
      <Wave top={C.cream100} bottom={C.rose100} />
      <CustomSteps />
      <Footer waveFrom={C.rose100} />
    </>
  );
}
