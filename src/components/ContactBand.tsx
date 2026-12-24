import { ArrowRight } from "lucide-react";
import { SITE } from "../data/portfolio";
import { CopyButton } from "./motion/CopyButton";
import { Magnetic } from "./motion/Magnetic";
import { VenomButton } from "./motion/VenomButton";

export function ContactBand() {
  return (
    <section className="band">
      <div className="wrap band-grid">
        <h2>
          Let's build something <em>meaningful.</em>
        </h2>
        <div>
          <p>
            I'm open to internships, collaborations, and conversations with people working on interesting ideas.
          </p>
          <div className="band-actions">
            <Magnetic>
              <VenomButton to="/contact">
                Start a conversation <ArrowRight size={18} className="nudge" aria-hidden="true" />
              </VenomButton>
            </Magnetic>
            <CopyButton text={SITE.email} label="Copy my email" />
          </div>
        </div>
      </div>
    </section>
  );
}
