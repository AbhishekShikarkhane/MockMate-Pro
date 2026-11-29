import type { Metadata } from "next";
import "./globals.css";
import { AIProvider } from "@/context/AIContext";

export const metadata: Metadata = {
  title: "MockMate Pro | AI Interview Preparation Platform",
  description: "Complete premium frontend prototype of MockMate Pro - AI-powered technical, behavioral, and video interview preparation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        suppressHydrationWarning
        className="antialiased min-h-screen bg-slate-50 font-sans selection:bg-emerald-500/20 selection:text-emerald-900"
      >
        <AIProvider>{children}</AIProvider>
      </body>
    </html>
  );
}
