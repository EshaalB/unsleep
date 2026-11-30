// Root layout shared by every page of the site.
// Loads Fraunces for headings and the self-hosted General Sans for everything else.
// Sets the night or day theme before first paint so the page never flashes.
// Wraps pages in the data store and adds smooth wheel scrolling on desktop.
// Holds the page title and description used by search engines and link previews.
import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import localFont from "next/font/local";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["SOFT", "WONK", "opsz"] });
const general = localFont({ src: "./fonts/GeneralSans-Variable.woff2", variable: "--font-general", weight: "400 600" });

export const metadata: Metadata = {
  title: "Unsleep: what sleep repairs in the brain",
  description: "Explore how 16,624 mouse brain genes respond to a lost night of sleep, and which ones catch-up sleep puts back.",
};

const themeScript = `try{var t=localStorage.getItem('unsleep-theme');if(t!=='day'&&t!=='night')t='night';document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="night" suppressHydrationWarning className={`${fraunces.variable} ${general.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <SmoothScroll />
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
