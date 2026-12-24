import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check } from "lucide-react";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

type Step = "ask" | "saving" | "saved" | "closed";

/**
 * GreenGrid's Chrome extension, as something to try. The card copies the
 * wording and states of the real one in GreenGrid/extension; it saves nothing.
 */
export function Extension() {
  const [step, setStep] = useState<Step>("ask");
  const reduced = useReducedMotionPref();
  const timer = useRef(0);
  const again = useRef<HTMLButtonElement>(null);
  const done = useRef<HTMLButtonElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const to = (next: Step, focus?: { current: HTMLElement | null }) => {
    setStep(next);
    // The button that was pressed is gone, so hand its focus on.
    if (focus) window.setTimeout(() => focus.current?.focus({ preventScroll: true }), 60);
  };
  const save = () => {
    to("saving");
    timer.current = window.setTimeout(() => to("saved", done), 1300);
  };

  return (
    <section id="extension" className="ext" aria-labelledby="ext-title">
      <div className="wrap ext-grid">
        <div className="ext-say">
          <h2 id="ext-title" className="h-lg">
            Solve it on LeetCode, keep it on GitHub
          </h2>
          <p>
            GreenGrid has a Chrome extension too. It notices when LeetCode accepts a solution and offers to save it, so
            nobody has to copy code across by hand. Say yes, and the commit is made for you.
          </p>
          <p>
            The extension is{" "}
            <a href="https://github.com/DeadShotKira" target="_blank" rel="noreferrer">
              Atharva Deshmukh's
            </a>{" "}
            work, built on top of GreenGrid. It isn't on the Chrome Web Store yet, so for now it's loaded from the
            repository.
          </p>
          <a className="btn btn-line" href="https://github.com/Varsha-98948/GreenGrid/tree/main/extension" target="_blank" rel="noreferrer">
            See the extension's code <ArrowUpRight size={18} className="nudge-up" aria-hidden="true" />
          </a>
        </div>

        <figure className="ext-demo">
          <div className="ext-page">
            <p className="ext-tab">leetcode.com</p>
            <p className="ext-ok">Accepted</p>
            <h3>1. Two Sum</h3>
            <pre tabIndex={0} role="region" aria-label="A solution to Two Sum in Java">{`Map<Integer, Integer> seen = new HashMap<>();
for (int i = 0; i < nums.length; i++) {
  Integer j = seen.get(target - nums[i]);
  if (j != null) return new int[] { j, i };
  seen.put(nums[i], i);
}`}</pre>
            <AnimatePresence mode="wait" initial={false}>
              {step === "closed" ? (
                <motion.button
                  key="again"
                  ref={again}
                  type="button"
                  className="ext-again"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => to("ask")}
                >
                  Submit it again
                </motion.button>
              ) : (
                <motion.div
                  key="card"
                  className="ext-card"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 300, damping: 26 }}
                  aria-live="polite"
                >
                  <p className="ext-brand">GreenGrid</p>
                  {step === "ask" && (
                    <>
                      <p className="ext-badge">
                        <Check size={14} aria-hidden="true" /> Solution Accepted
                      </p>
                      <p>Save this solution to your GreenGrid portfolio?</p>
                      <div>
                        <button type="button" onClick={() => to("closed", again)}>
                          No, thanks
                        </button>
                        <button type="button" className="is-main" onClick={save}>
                          Yes, Save
                        </button>
                      </div>
                    </>
                  )}
                  {step === "saving" && (
                    <>
                      <p className="ext-bar">
                        <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: reduced ? 0 : 1.25, ease: "easeInOut" }} />
                      </p>
                      <p>Saving to GreenGrid...</p>
                      <p className="ext-dim">Committing and updating revision history</p>
                    </>
                  )}
                  {step === "saved" && (
                    <>
                      <p className="ext-badge">
                        <Check size={14} aria-hidden="true" /> Saved to GreenGrid!
                      </p>
                      <p className="ext-dim">Revision #1, GitHub: Committed</p>
                      <div>
                        <button ref={done} type="button" className="is-main" onClick={() => to("closed", again)}>
                          Done
                        </button>
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <figcaption>Try it. This is a copy of the extension's card, so nothing is really saved.</figcaption>
        </figure>
      </div>
    </section>
  );
}
