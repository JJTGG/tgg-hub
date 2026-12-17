import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TGG HUB Platform",
  description: "The independent platform behind the TGG HUB ecosystem.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
