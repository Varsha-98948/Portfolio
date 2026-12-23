import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { getProject, PROJECTS, type Project } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { BeforeAfter } from "../BeforeAfter";
import { TapPillGlide } from "../motion/TapPillGlide";
import { SkeletonImage } from "../motion/SkeletonImage";
import { projectVars } from "../ProjectCover";
import { Status } from "../Status";
import { Pen } from "../Pen";
import { Wordmark } from "../Wordmark";

function Spread({ project, kind, children, note }: { project: Project; kind: string; children: ReactNode; note?: string }) {
  return (
    <article className={`spread spread-${kind}`} style={projectVars(project)}>
      <div className="wrap spread-grid">
        <header>
          <h3>
            <Wordmark project={project} />
          </h3>
          <p>{project.description}</p>
          {note && (
            <p className="spread-note hand">
              <Pen kind="left" delay={0.4} />
              {note}
            </p>
          )}
          <Status project={project} />
          <Link to={`/work/${project.slug}`} className="btn btn-line">
            <span>Read about {project.name}</span>
            <ArrowUpRight size={17} className="nudge-up" aria-hidden="true" />
          </Link>
        </header>
        <div className="spread-stage">{children}</div>
      </div>
    </article>
  );
}

/** Three people, one app: switch the person and the phone changes hands. */
function GalliRoles({ project }: { project: Project }) {
  const roles = {
    buyer: { label: "Buying", at: [0, 1], say: "Shops within 7 km, nearest first." },
    shop: { label: "Selling", at: [3, 4], say: "Live inventory, with prices and stock." },
    rider: { label: "Delivering", at: [6, 7], say: "Pick up nearby, accept or pass." },
  };
  type Role = keyof typeof roles;
  const [role, setRole] = useState<Role>("buyer");
  const reduced = useReducedMotionPref();
  return (
    <div className="roles">
      <div className="roles-phones">
        <AnimatePresence mode="popLayout" initial={false}>
          {roles[role].at.map((at, i) => (
            <motion.div
              key={`${role}-${at}`}
              className="phone"
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: 70, rotate: 5 + i * 3 }}
              animate={{ opacity: 1, x: 0, rotate: i ? 5 : -3 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: -70, rotate: -8 }}
              transition={{ type: "spring", stiffness: 260, damping: 28, delay: reduced ? 0 : i * 0.05 }}
            >
              <SkeletonImage src={project.gallery[at].src} alt={project.gallery[at].label} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="roles-pick">
        <TapPillGlide
          options={(Object.keys(roles) as Role[]).map((id) => ({ id, label: roles[id].label }))}
          value={role}
          onChange={setRole}
          layoutId="galli-role"
          ariaLabel="Who is using GalliMart"
        />
        <p aria-live="polite">{roles[role].say}</p>
      </div>
    </div>
  );
}

export function SelectedWork() {
  const green = getProject("greengrid")!;
  const bravia = getProject("braviaboost")!;
  const luna = getProject("lunaops")!;
  const galli = getProject("gallimart")!;
  return (
    <section className="selected" aria-labelledby="selected-title">
      <div className="wrap selected-head">
        <h2 id="selected-title" className="h-xl">
          Things I've designed and shipped
        </h2>
        <p className="lead">
          A website, a television, a moon and a market. Every one started as a problem, an idea or a curiosity, and every
          one taught me something.
        </p>
      </div>

      <div className="spreads">
        <Spread project={green} kind="green" note="solve a problem, keep it as a commit">
          <div className="tilt-screen">
            <SkeletonImage src={green.image!} alt="GreenGrid landing page: every problem you solve becomes a real commit" />
          </div>
          <div className="tilt-screen tilt-screen-2">
            <SkeletonImage src={green.gallery[1].src} alt="GreenGrid dashboard" />
          </div>
        </Spread>

        <Spread project={bravia} kind="tv" note="drag it! both sides are captures from the TV itself">
          <div className="tv">
            <BeforeAfter before={bravia.compare!.before} after={bravia.compare!.after} label="Compare the TV home screen before and after" />
          </div>
        </Spread>

        <Spread project={luna} kind="moon" note="set a waypoint and it drives itself">
          <SkeletonImage
            src="/assets/images/web/lunaops/lunaops_1.webp"
            alt="LunaOps mission control: the rover's view of cratered ground, with position, battery, temperature and radiation around it"
          />
        </Spread>

        <Spread project={galli} kind="market" note="three people, one app. try each of them">
          <GalliRoles project={galli} />
        </Spread>
      </div>

      <div className="wrap selected-more">
        <Link to="/work" className="selected-all">
          <span className="sweep">All {PROJECTS.length} projects, in a spiral</span>
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
