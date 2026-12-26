import { useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { CheckmarkDraw } from "./CheckmarkDraw";

/** Copies text and draws a tick, or says plainly that the browser refused. */
export function CopyButton({ text, label, className = "btn btn-line" }: { text: string; label: string; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2400);
  };
  return (
    <button type="button" className={className} onClick={copy}>
      {state === "copied" ? <CheckmarkDraw size={18} /> : <Copy size={17} aria-hidden="true" />}
      {/* Room for both words, so nothing around the button moves. */}
      <span className="copy-word">
        <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? text : label}</span>
        <span aria-hidden="true">{label.length < 6 ? "Copied" : label}</span>
      </span>
    </button>
  );
}
