import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine } from "lucide-react";
import { CheckmarkDraw } from "./CheckmarkDraw";

interface DownloadButtonProps {
  href: string;
  filename: string;
  label: string;
}

/**
 * Button to Progress: the fill follows the bytes that have actually arrived.
 * It stays an ordinary link, so it still works if the fetch can't.
 */
export function DownloadButton({ href, filename, label }: DownloadButtonProps) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const fill = useRef<HTMLSpanElement>(null);
  const abort = useRef<AbortController | null>(null);
  const timer = useRef(0);
  useEffect(
    () => () => {
      abort.current?.abort();
      window.clearTimeout(timer.current);
    },
    []
  );

  const save = (url: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
  };

  const run = async () => {
    abort.current = new AbortController();
    setState("busy");
    try {
      const res = await fetch(href, { signal: abort.current.signal });
      if (!res.ok || !res.body) throw new Error("unavailable");
      const total = Number(res.headers.get("content-length")) || 0;
      const reader = res.body.getReader();
      const parts: BlobPart[] = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value as BlobPart);
        got += value.length;
        if (fill.current && total) fill.current.style.transform = `scaleX(${Math.min(1, got / total)})`;
      }
      const url = URL.createObjectURL(new Blob(parts, { type: "application/pdf" }));
      save(url);
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      if (abort.current?.signal.aborted) return;
      save(href);
    }
    if (fill.current) fill.current.style.transform = "scaleX(1)";
    setState("done");
    timer.current = window.setTimeout(() => setState("idle"), 3000);
  };

  return (
    <a
      className={`btn btn-solid download is-${state}`}
      href={href}
      download={filename}
      aria-busy={state === "busy"}
      onClick={(e) => {
        e.preventDefault();
        if (state !== "busy") void run();
      }}
    >
      <span ref={fill} className="download-fill" aria-hidden="true" key={state === "idle" ? "idle" : "run"} />
      {state === "done" ? <CheckmarkDraw size={19} /> : <ArrowDownToLine size={18} aria-hidden="true" />}
      <span aria-live="polite">{state === "done" ? "Downloaded" : state === "busy" ? "Downloading" : label}</span>
    </a>
  );
}
