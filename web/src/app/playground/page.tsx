// Playground page: the night sky of genes with every control on one screen.
// For quickly testing the main idea without scrolling through the story.
// Scrub the night, switch sky and chart, light up a team or search a gene.
// Waits for the data and fonts, then fades in once like the other pages.
// The story on the home page and the method page stay unchanged.
import type { Metadata } from "next";
import { Playground } from "@/components/playground/Playground";
import { Ready } from "@/components/ui/Ready";
import { TopBar } from "@/components/ui/TopBar";

export const metadata: Metadata = { title: "Playground – Unsleep" };

export default function PlaygroundPage() {
  return (
    <>
      <TopBar />
      <Ready>
        <main>
          <Playground />
        </main>
      </Ready>
    </>
  );
}
