import { SITE } from "../../data/portfolio";
import { Slats } from "./Slats";

/** Who Varsha is, in a few of Varsha's own sentences, next to a panel that says hello. */
export function AboutHero() {
  return (
    <section className="wrap me" aria-labelledby="me-title">
      <div className="me-say">
        <h1 id="me-title">
          I care about how something works and <em>how it feels to use.</em>
        </h1>
        <p>
          I'm {SITE.name}, a computer engineering student in {SITE.location.split(",")[0]}. It started with a diploma and
          a curiosity to understand how things work, and somewhere along the way I moved from writing code to building
          things people can use.
        </p>
        <p>
          Internships showed me how real projects come together. Building my own made me better at presenting ideas,
          collaborating with others and taking ownership.
        </p>
      </div>
      <Slats />
    </section>
  );
}
