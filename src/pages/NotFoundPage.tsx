import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Television } from "../components/lost/Television";
import { VenomButton } from "../components/motion/VenomButton";
import { useTitle } from "../hooks/useTitle";

export function NotFoundPage({ what = "page" }: { what?: "page" | "project" }) {
  useTitle(what === "project" ? "Project not found" : "Page not found");
  return (
    <section className="lost">
      <div className="wrap lost-say">
        <h1>No signal.</h1>
        <p className="lead">{what === "project" ? "There's no project at this address, but the others are all still on." : "There's nothing at this address, but the projects are all still on."}</p>
        <div className="lost-go">
          <VenomButton to="/work">
            See the projects <ArrowRight size={18} className="nudge" aria-hidden="true" />
          </VenomButton>
          <Link to="/" className="btn btn-line">
            Go home
          </Link>
        </div>
      </div>
      <Television />
    </section>
  );
}
