import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeBackdrop } from "@/components/ThemeBackdrop";
import { ThemeProvider } from "@/components/theme-provider";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/brand";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
  icons: {
    icon: "/jotun-icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} dark h-dvh antialiased`}
    >
      <body className="relative flex h-dvh flex-col bg-transparent text-foreground">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <ThemeBackdrop />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
