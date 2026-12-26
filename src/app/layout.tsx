import type { Metadata, Viewport } from "next";
import { Noto_Sans_TC, Outfit } from "next/font/google";
import "./globals.css";
import { MobileShell } from "@/components/layout/MobileShell";

const notoSansTC = Noto_Sans_TC({
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
  variable: "--font-noto-sans-tc",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "雲集 YUNJI APP｜你的口袋健身房＋隨身智能教練",
  description:
    "結合 AI 拍照識食、三層級認證教練、社群挑戰與即時視訊教室的新世代雲端健身平台。",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "雲集 YUNJI",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-TW"
      className={`${notoSansTC.variable} ${outfit.variable}`}
    >
      <body className="font-sans antialiased bg-[#eef0f4] text-text-primary">
        <MobileShell>{children}</MobileShell>
      </body>
    </html>
  );
}
