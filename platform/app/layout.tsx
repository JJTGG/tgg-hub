import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppearanceProvider } from "@/src/components/appearance";

export const viewport: Viewport = {width:"device-width",initialScale:1};

export const metadata: Metadata = {
  title: {
    default: "TGG HUB",
    template: "%s · TGG HUB",
  },
  description:
    "Discover the products, projects, services, resources, and collaborations across TGG HUB.",
  icons: {
    icon: "/brand/tgg-hub-mark.svg",
    shortcut: "/brand/tgg-hub-mark.svg",
    apple: "/brand/tgg-hub-mark.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body><AppearanceProvider>{children}</AppearanceProvider></body>
    </html>
  );
}
