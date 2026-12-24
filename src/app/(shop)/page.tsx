import type { Viewport } from "next";
import { CakeIntro } from "@/components/home/cake-intro";
import { CustomSteps, Favourites, Flavours, Occasions } from "@/components/home/sections";
import { Marquee } from "@/components/marquee";
import { Footer } from "@/components/footer";
import { Wave, C } from "@/components/wave";
import { getBestsellers } from "@/lib/queries";

/** Safari's bars match the dark opening from the start (see useBarColour). */
export const viewport: Viewport = { themeColor: "#080f0c" };

export default async function HomePage() {
  const bestsellers = await getBestsellers();
  return (
    <>
      <CakeIntro>
        <Occasions />
      </CakeIntro>
      <Wave top={C.forest800} bottom={C.cream100} />
      <Marquee items={["Baked to order", "Order on WhatsApp", "Pickup from tomorrow", "Custom cakes", "Walnut & cranberry brownies", "Made fresh"]} />
      <Favourites products={bestsellers} />
      <Wave top={C.cream100} bottom={C.cream50} />
      <Flavours />
      <Wave top={C.cream50} bottom={C.rose100} />
      <CustomSteps />
      <Footer waveFrom={C.rose100} />
    </>
  );
}
