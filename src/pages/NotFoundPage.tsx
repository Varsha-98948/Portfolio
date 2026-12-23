import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { VenomButton } from "../components/motion/VenomButton";
import { useTitle } from "../hooks/useTitle";

export function NotFoundPage({ what = "page" }: { what?: "page" | "project" }) {
  useTitle(what === "project" ? "Project not found" : "Page not found");
  return (
    <section className="lost">
      <div className="wrap">
        {/* A television with nothing on it. */}
        <svg viewBox="0 0 320 230" className="lost-art" aria-hidden="true">
          <path d="M84 196l-20 28M236 196l20 28" stroke="var(--ink)" strokeWidth="9" strokeLinecap="round" />
          <rect x="4" y="4" width="312" height="194" rx="12" fill="var(--ink)" />
          <g className="lost-bars">
            {["#f5ecdb", "#eda523", "#8fb0d8", "#3f9a6b", "#c9708a", "#b8432f", "#2742bd"].map((c, i) => (
              <rect key={c} x={14 + i * 41.8} y="14" width="42" height="130" fill={c} />
            ))}
            {["#2742bd", "#0b1122", "#c9708a", "#0b1122", "#8fb0d8", "#0b1122", "#f5ecdb"].map((c, i) => (
              <rect key={i} x={14 + i * 41.8} y="144" width="42" height="44" fill={c} />
            ))}
          </g>
          <rect className="lost-scan" x="14" y="14" width="292" height="16" fill="#fff" opacity=".28" />
        </svg>
        <div>
          <h1 className="h-xl">No signal.</h1>
          <p className="lead">
            {what === "project"
              ? "There's no project at this address. It may have been renamed, or the link may have a typo."
              : "Nothing is showing at this address. The projects are all still on."}
          </p>
          <div className="lost-go">
            <VenomButton to="/work">
              See the projects <ArrowRight size={18} className="nudge" aria-hidden="true" />
            </VenomButton>
            <Link to="/" className="btn btn-line">
              Go home
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
