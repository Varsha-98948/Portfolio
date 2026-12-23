import { ArrowRight } from "lucide-react";
import { SITE } from "../data/portfolio";
import { Penned } from "./Pen";
import { CopyButton } from "./motion/CopyButton";
import { Magnetic } from "./motion/Magnetic";
import { VenomButton } from "./motion/VenomButton";

export function ContactBand() {
  return (
    <section className="band">
      <div className="wrap band-grid">
        <h2>
          Let's build something <Penned>meaningful.</Penned>
        </h2>
        <div>
          <p className="hand band-hand">always happy to connect</p>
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
