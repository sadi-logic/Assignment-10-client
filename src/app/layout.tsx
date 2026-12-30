import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans, Geist_Mono } from "next/font/google";
import { FloatingChatWidget } from "@/components/assistant/floating-chat-widget";
import { MotionProvider } from "@/components/motion/motion-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Bechedaw.com — Community Buy & Sell Marketplace",
    template: "%s | Bechedaw.com",
  },
  description:
    "Buy and sell pre-owned goods in your community with verified sellers, moderated listings, secure payments and real buyer reviews.",
  keywords: [
    "Bechedaw",
    "marketplace",
    "buy and sell",
    "pre-owned goods",
    "second-hand",
    "community marketplace",
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${dmSans.variable} ${bricolage.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <MotionProvider>
          <TooltipProvider>{children}</TooltipProvider>
          <FloatingChatWidget />
        </MotionProvider>
        {/* Offset below the sticky header so toasts never block the account/search controls. */}
        <Toaster
          position="top-right"
          offset={{ top: 96, right: 20 }}
          mobileOffset={{ top: 86, right: 12 }}
          richColors
          closeButton
        />
      </body>
    </html>
  );
}
