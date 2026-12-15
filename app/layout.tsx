import "@fontsource-variable/geist/index.css";
import "./globals.css";
import "./playback.css";
import "./studio.css";
import type { Metadata } from "next";
const title = "Slate — Release Management for Creatives";
const description =
  "A modern release management workspace for independent artists, filmmakers and creative studios. Organise releases, manage media, track production progress and monitor performance in one place.";
const host =
  process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.SITE_URL ||
      (host ? "https://" + host : "http://localhost:3000"),
  ),
  title,
  description,
  applicationName: "Slate",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon-192.png", sizes: "192x192" },
      { url: "/icon-512.png", sizes: "512x512" },
    ],
    apple: "/icon-180.png",
  },
  openGraph: {
    type: "website",
    siteName: "Slate",
    title,
    description,
    images: [
      {
        url: "/share.jpg",
        width: 1200,
        height: 630,
        alt: "Slate — Release management for creatives with a selection of fictional release covers",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/share.jpg"],
  },
};
export const viewport = { themeColor: "#111111" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
