import { useTitle } from "../hooks/useTitle";
import { ContactBand } from "../components/ContactBand";
import { Bench } from "../components/home/Bench";
import { Exploded } from "../components/home/Exploded";
import { Hero } from "../components/home/Hero";
import { Intro } from "../components/home/Intro";
import { SelectedWork } from "../components/home/SelectedWork";
import { Timeline } from "../components/home/Timeline";

export function HomePage() {
  useTitle();
  return (
    <>
      <Hero />
      <Intro />
      <SelectedWork />
      <Exploded />
      <Bench />
      <Timeline />
      <ContactBand />
    </>
  );
}
