import { useTitle } from "../hooks/useTitle";
import { ContactBand } from "../components/ContactBand";
import { Hero } from "../components/home/Hero";
import { InMyWords } from "../components/home/InMyWords";
import { WorkIndex } from "../components/home/WorkIndex";
import { WallLight } from "../components/WallLight";

export function HomePage() {
  useTitle();
  return (
    <>
      <Hero />
      <InMyWords />
      {/* One wall, from the picture rail to the front door. */}
      <div className="home-wall">
        <WallLight />
        <WorkIndex />
        <ContactBand lit />
      </div>
    </>
  );
}
