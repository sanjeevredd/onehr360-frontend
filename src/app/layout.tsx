import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import Providers from "./providers";
import "./globals.css";
import { BRAND } from "@/config/app";

export const metadata: Metadata = { title: { default: BRAND.product, template: `%s · ${BRAND.product}` }, description: `${BRAND.product} — ${BRAND.positioning}. ${BRAND.tagline}` };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1557A5" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
