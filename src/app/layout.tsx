import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Forest McKinney",
  description: "My portfolio, personal info, and professional qualifications",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1.0,
};

// No frame here: each theme draws its own (src/themes). The dashboard and the 404 page add the classic one.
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
