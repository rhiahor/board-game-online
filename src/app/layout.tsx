import type { Metadata, Viewport } from "next";
import { Anuphan, Bai_Jamjuree, Space_Grotesk } from "next/font/google";
import "./globals.css";
import ConnectionNotice from "@/components/rooms/ConnectionNotice";
import MobileTools from "@/components/mobile/MobileTools";
import Notices from "@/components/ui/Notices";
import { DotGridBackground, ThemeProvider, ThemeScript } from "@/components/theme";
import { cn } from "@/lib/utils/cn";

const bodyFont = Anuphan({
  weight: ["400", "600", "700"],
  subsets: ["thai", "latin"],
  variable: "--font-body",
  display: "swap",
});

const headingFont = Bai_Jamjuree({
  weight: ["600", "700"],
  subsets: ["thai", "latin"],
  variable: "--font-heading",
  display: "swap",
});

const numberFont = Space_Grotesk({
  weight: ["700"],
  subsets: ["latin"],
  variable: "--font-number",
  display: "swap",
});

export const metadata: Metadata = {
  appleWebApp: { capable: true, title: "บอร์ดเกม" },
  title: "Party Game - Board Game",
  description: "Multiplayer party board game with real-time updates",
  other: { "darkreader-lock": "true" }, // กันส่วนขยาย Dark Reader ทาสีทับธีมของเว็บ
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcf7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0f10" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={cn(bodyFont.variable, headingFont.variable, numberFont.variable)}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body>
        <ThemeProvider>
          <DotGridBackground />
          <ConnectionNotice />
          <MobileTools />
          {children}
          <Notices />
        </ThemeProvider>
      </body>
    </html>
  );
}
