import { useEffect, useRef, useState } from "react";
import { Expand, Minus, Plus, Shrink } from "lucide-react";

const STEPS = [0.7, 0.85, 1, 1.2, 1.45, 1.75];

/** The resume itself, with zoom and full screen. F, + and - work too. */
export function PdfViewer({ src, title }: { src: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(2);
  const [full, setFull] = useState(false);
  const zoom = STEPS[step];

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box.current?.requestFullscreen?.().catch(() => {});
  };

  useEffect(() => {
    const onFull = () => setFull(document.fullscreenElement === box.current);
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // Not while typing, with the search open, or when the viewer is hidden.
      if ((e.target as HTMLElement).closest?.("input, textarea, [role=dialog]") || !box.current?.offsetParent) return;
      if (e.key.toLowerCase() === "f") toggleFull();
      else if (e.key === "+" || e.key === "=") setStep((s) => Math.min(STEPS.length - 1, s + 1));
      else if (e.key === "-") setStep((s) => Math.max(0, s - 1));
    };
    document.addEventListener("fullscreenchange", onFull);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onFull);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={box} className="pdf">
      <div className="pdf-bar" role="group" aria-label="Resume viewer">
        <span className="pdf-name">Varsha-Jairam-Resume.pdf</span>
        <button type="button" className="icon-btn" aria-label="Zoom out" aria-disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
          <Minus size={17} aria-hidden="true" />
        </button>
        <output aria-live="polite">{Math.round(zoom * 100)}%</output>
        <button type="button" className="icon-btn" aria-label="Zoom in" aria-disabled={step === STEPS.length - 1} onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}>
          <Plus size={17} aria-hidden="true" />
        </button>
        <button type="button" className="icon-btn" aria-label={full ? "Leave full screen" : "Full screen"} title="Full screen (F)" onClick={toggleFull}>
          {full ? <Shrink size={17} aria-hidden="true" /> : <Expand size={17} aria-hidden="true" />}
        </button>
      </div>
      <div className="pdf-page">
        <iframe
          src={`${src}#view=FitH&toolbar=0&navpanes=0`}
          title={title}
          loading="lazy"
          style={{ transform: `scale(${zoom})`, width: `${100 / zoom}%`, height: `${100 / zoom}%` }}
        />
      </div>
    </div>
  );
}
