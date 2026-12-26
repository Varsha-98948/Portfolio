import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { AION_EVENT } from "../../lib/aion/events";
import { ErrorBoundary } from "../ErrorBoundary";
import { AionBody } from "./AionBody";

const load = () => import("./AionPanel");
const makePanel = () => lazy(() => load().then((m) => ({ default: m.AionPanel })));

/** Only Aion itself ships with the page. The conversation loads when someone wants one. */
export function AionLite() {
  const [open, setOpen] = useState(false);
  /** A lazy part that failed to load stays failed, so the next press gets a new one. */
  const [{ AionPanel }, setPanel] = useState(() => ({ AionPanel: makePanel() }));
  const [question, setQuestion] = useState<{ text: string; at: number } | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const { detail } = e as CustomEvent<string | undefined>;
      opener.current = document.activeElement as HTMLElement | null;
      if (detail) setQuestion({ text: detail, at: Date.now() });
      setOpen(true);
    };
    window.addEventListener(AION_EVENT, onOpen);
    return () => window.removeEventListener(AION_EVENT, onOpen);
  }, []);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    setQuestion(null);
    if (!returnFocus) return;
    const back = opener.current;
    window.setTimeout(() => (back?.isConnected && back !== document.body ? back : launcher.current)?.focus({ preventScroll: true }), 30);
  }, []);

  return (
    <>
      <AionBody
        open={open}
        launcher={launcher}
        onNear={() => void load().catch(() => {})}
        onPress={() => {
          opener.current = launcher.current;
          if (open) close();
          else setOpen(true);
        }}
      />
      <ErrorBoundary
        again={AionPanel}
        onFail={() => {
          close();
          setPanel({ AionPanel: makePanel() });
        }}
      >
        <Suspense fallback={null}>
          <AnimatePresence>{open && <AionPanel key="aion" onClose={close} question={question} />}</AnimatePresence>
        </Suspense>
      </ErrorBoundary>
    </>
  );
}
