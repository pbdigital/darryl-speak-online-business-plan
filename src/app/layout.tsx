import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import { CURRENT_PLAN_YEAR } from "@/lib/constants";
import { MetaPixel } from "@/components/analytics/meta-pixel";
import "./globals.css";

// The fonts are stored in the app (src/app/fonts) rather than fetched from
// Google at build time, so a failed download can't break a deploy.
const geistSans = localFont({
  src: "./fonts/geist-latin.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/geist-mono-latin.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
});

const libreBaskerville = localFont({
  src: [
    { path: "./fonts/libre-baskerville-latin.woff2", weight: "400 700", style: "normal" },
    { path: "./fonts/libre-baskerville-400-italic-latin.woff2", weight: "400", style: "italic" },
    { path: "./fonts/libre-baskerville-700-italic-latin.woff2", weight: "700", style: "italic" },
  ],
  variable: "--font-serif",
});

const poppins = localFont({
  src: [
    { path: "./fonts/poppins-300-latin.woff2", weight: "300", style: "normal" },
    { path: "./fonts/poppins-400-latin.woff2", weight: "400", style: "normal" },
    { path: "./fonts/poppins-500-latin.woff2", weight: "500", style: "normal" },
    { path: "./fonts/poppins-600-latin.woff2", weight: "600", style: "normal" },
    { path: "./fonts/poppins-700-latin.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-poppins",
});

const openSans = localFont({
  src: "./fonts/open-sans-latin.woff2",
  variable: "--font-open-sans",
  weight: "300 800",
});

export const metadata: Metadata = {
  title: `MyPlanForSuccess - Your Ultimate ${CURRENT_PLAN_YEAR} Real Estate Business Plan™`,
  description: "Build your annual business plan with goal-setting, income planning, and accountability tracking for real estate agents.",
};

// The pixel loads on the production site only, never on previews or locally.
const metaPixelId =
  process.env.VERCEL_ENV === "production" && /^\d+$/.test(process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "")
    ? process.env.NEXT_PUBLIC_META_PIXEL_ID
    : undefined;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${libreBaskerville.variable} ${poppins.variable} ${openSans.variable} antialiased`}
      >
        {children}
        <Toaster position="bottom-center" richColors closeButton />
        {metaPixelId && <MetaPixel pixelId={metaPixelId} />}
      </body>
    </html>
  );
}
