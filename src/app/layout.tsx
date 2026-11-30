import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Splash } from "@/components/Splash";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// OG 이미지 등 절대 URL 기준. NEXT_PUBLIC_SITE_URL > Vercel 프로덕션 도메인 > 로컬 순.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Deduzzle",
  description: "힌트만으로 숨겨진 숫자를 추리하는 로직 퍼즐 게임",
  openGraph: {
    title: "Deduzzle",
    description: "힌트만으로 숨겨진 숫자를 추리하는 로직 퍼즐 게임",
    type: "website",
    locale: "ko_KR",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // 아래 인라인 스크립트가 hydration 전에 data-splash를 붙이므로 경고를 끈다
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        {/* 이번 세션에 이미 스플래시를 봤으면 그리기 전에 숨긴다 (깜빡임 방지) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("deduzzle:splash-seen"))document.documentElement.dataset.splash="seen"}catch(e){}`,
          }}
        />
        <Splash />
        {children}
      </body>
    </html>
  );
}
