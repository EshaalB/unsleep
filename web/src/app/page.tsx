// Home page: the gene viewer, with the full record of the selected gene underneath.
// Opens straight onto the data: no story to scroll through, every control on the first screen.
// Methods, statistics and limits for scientists live on the How it works page.
// Nothing shows until the data and fonts are ready, then the page fades in once.
// The old /playground address redirects here.
import { GeneLookup } from "@/components/home/GeneLookup";
import { Footer } from "@/components/ui/Footer";
import { Ready } from "@/components/ui/Ready";
import { TopBar } from "@/components/ui/TopBar";
import { Viewer } from "@/components/viewer/Viewer";

export default function Home() {
  return (
    <>
      <TopBar />
      <Ready>
        <main className="flex flex-col gap-12">
          <Viewer />
          <GeneLookup />
        </main>
        <Footer />
      </Ready>
    </>
  );
}
