import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import { AppPreferencesProvider } from "@/components/providers/AppPreferencesProvider";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "MarketFlow | منصة البوتات الذكية وحملات الواتساب وأتمتة السوشيال ميديا",
  description:
    "منصة تسويق رقمي متكاملة لبناء البوتات الذكية بالذكاء الاصطناعي، وإدارة حملات واتساب، ومستشعرات تعليقات السوشيال ميديا، وجدولة المنشورات.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      className={`${cairo.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 selection:bg-cyan-500/30">
        <AppPreferencesProvider>{children}</AppPreferencesProvider>
      </body>
    </html>
  );
}
