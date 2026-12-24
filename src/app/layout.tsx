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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} ${dmSans.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
