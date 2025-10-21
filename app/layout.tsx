import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SVG editor",
  description: "Simple SVG editor to combine SVGs into a single SVG",
  icons: {
    icon: "/svg.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

