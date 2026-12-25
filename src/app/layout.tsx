import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["SOFT", "opsz"],
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dmsans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "Bon Appétit · Home-baked cakes & brownies",
    template: "%s · Bon Appétit",
  },
  description: "Cakes for every occasion, walnut & cranberry brownies and custom creations. Baked fresh to order, pickup from tomorrow.",
  openGraph: {
    title: "Bon Appétit · Home-baked cakes & brownies",
    description: "Cakes for every occasion, walnut & cranberry brownies and custom creations. Baked fresh to order, pickup from tomorrow.",
    images: ["/images/tiered-floral.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#173b35",
};

/* After a reload the shop starts at the top, not where the visitor was. Runs before React, while the page
   loads. Safari heeds "manual"; Chrome has already decided to go back to the old place by then, so that jump is
   undone before the next picture is drawn. Ends at the visitor's first touch or shortly after loading;
   from then on the browser remembers places again, for the Back button.
   A "#flavours" in the address would also pull the page down, so it goes. */
const START_AT_TOP = `(function(){try{
var n=performance.getEntriesByType("navigation")[0];
if(!n||n.type!=="reload"||location.pathname.indexOf("/admin")===0)return;
history.scrollRestoration="manual";
if(location.hash)history.replaceState(history.state,"",location.pathname+location.search);
var on=true,own=["touchstart","wheel","keydown","pointerdown"];
function up(){if(scrollY>0)scrollTo({top:0,behavior:"instant"})}
function watch(){if(on){up();requestAnimationFrame(watch)}}
function end(){on=false;removeEventListener("scroll",up);own.forEach(function(e){removeEventListener(e,end)});history.scrollRestoration="auto"}
addEventListener("scroll",up);
watch();
own.forEach(function(e){addEventListener(e,end,{passive:true})});
addEventListener("load",function(){setTimeout(end,500)});
}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} ${dmSans.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: START_AT_TOP }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
