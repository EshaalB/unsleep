// Home page: "A night in the brain", a scrolling story anyone can follow.
// The story walks from staying up late to what catch-up sleep repairs, on a sky of 16,624 genes.
// After the story, a lookup lets people open any single gene and see every mouse.
// Methods, statistics and limits for scientists live on the How it works page.
// Nothing shows until the data and fonts are ready, then the page fades in once.
import { GeneLookup } from "@/components/home/GeneLookup";
import { Story } from "@/components/story/Story";
import { Footer } from "@/components/ui/Footer";
import { Ready } from "@/components/ui/Ready";
import { TopBar } from "@/components/ui/TopBar";

export default function Home() {
  return (
    <>
      <TopBar />
      <Ready>
        <main className="flex flex-col gap-16">
          <Story />
          <GeneLookup />
        </main>
        <Footer />
      </Ready>
    </>
  );
}
