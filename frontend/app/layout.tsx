import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

export const metadata: Metadata = {
  title: { default: "KraveRim", template: "%s · KraveRim" },
  description: "Hungry? Rim it. Food delivery for Bahawalnagar — kitchens, plates, cash on delivery.",
  applicationName: "KraveRim",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "KraveRim", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#2A182C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${jakarta.variable} ${fraunces.variable} min-h-screen bg-cream text-ink antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
