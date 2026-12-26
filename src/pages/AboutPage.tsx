import { AboutHero } from "../components/about/AboutHero";
import { Certificates } from "../components/about/Certificates";
import { Path } from "../components/about/Path";
import { Skills } from "../components/about/Skills";
import { useTitle } from "../hooks/useTitle";

export function AboutPage() {
  useTitle("About");
  return (
    <div className="about">
      <AboutHero />
      <Skills />
      <Path />
      <Certificates />
    </div>
  );
}
