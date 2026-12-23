import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { getProject } from "../../data/portfolio";
import { AionFace } from "../aion/AionFace";
import { FlowSketch } from "../FlowSketch";
import { projectVars } from "../ProjectCover";
import { Wordmark } from "../Wordmark";

/** What is unfinished, and what came first. */
export function Bench() {
  const aion = getProject("aion")!;
  const triggerly = getProject("triggerly")!;
  const wander = getProject("wanderwave")!;
  return (
    <section className="bench" aria-labelledby="bench-title">
      <div className="wrap">
        <div className="bench-head">
          <h2 id="bench-title" className="h-xl">
            On my bench right now
          </h2>
          <p className="hand">not finished, and that's the fun bit</p>
        </div>
        <div className="bench-grid">
          <Link to="/work/aion" className="bench-aion" style={projectVars(aion)}>
            <AionFace size={250} />
            <div>
              <h3>
                <Wordmark project={aion} />
              </h3>
              <p>A second brain for thoughts, tasks and projects, so ideas stop scattering across ten different apps.</p>
              <span className="link">
                <span className="sweep">What I'm building</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </span>
            </div>
          </Link>
          <Link to="/work/triggerly" className="bench-flow" style={projectVars(triggerly)}>
            <FlowSketch />
            <h3>
              <Wordmark project={triggerly} />
            </h3>
            <p>When something happens, do the boring part for me. An automation platform, built to find out how they work inside.</p>
            <span className="link">
              <span className="sweep">How it works</span>
              <ArrowUpRight size={17} aria-hidden="true" />
            </span>
          </Link>
          <Link to="/work/wanderwave" className="bench-first" style={projectVars(wander)}>
            <span className="hand">and this is where it started, {wander.year}</span>
            <h3>
              <Wordmark project={wander} />
            </h3>
            <p>A tourism website in Java and JSP. My first steps into backend development.</p>
          </Link>
        </div>
      </div>
    </section>
  );
}
