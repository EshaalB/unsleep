// Root layout shared by every page of the site.
// Loads the self-hosted General Sans for text and JetBrains Mono for figures.
// Sets the night or day theme before first paint so the page never flashes.
// Wraps pages in the data store; scrolling is the browser's own.
// Holds the page title and description used by search engines and link previews.
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

const mono = JetBrains_Mono({ variable: "--font-jb", subsets: ["latin"], weight: ["400", "500"] });
const general = localFont({ src: "./fonts/GeneralSans-Variable.woff2", variable: "--font-general", weight: "400 600" });

export const metadata: Metadata = {
  title: "Unsleep: what recovery sleep restores in the mouse cortex",
  description: "Explore how 16,624 mouse brain genes respond to a lost night of sleep, and which ones catch-up sleep puts back.",
};

const themeScript = `try{var t=localStorage.getItem('unsleep-theme');if(t!=='day'&&t!=='night')t='night';document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="night" suppressHydrationWarning className={`${mono.variable} ${general.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
