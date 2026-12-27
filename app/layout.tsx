import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Artisloft — Warm Editorial Interior Makeover Studio",
  description:
    "A modern design house powered by AI. Reimagine lived-in family rooms with instant room audits, voice-guided styling, Pinterest moodboards, and renter-safe action plans.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#F4EFEA] text-[#2E2925] selection:bg-[#593C2C]/20 selection:text-[#2E2925]">
        {children}
      </body>
    </html>
  );
}
