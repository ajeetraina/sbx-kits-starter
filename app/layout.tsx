import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "sbx Kit Initializr",
  description:
    "Generate a ready-to-build Docker Sandbox (sbx) kit (schema v3) from a simple form — no API key, fully reproducible.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
