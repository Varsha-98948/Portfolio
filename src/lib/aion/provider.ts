import { answer } from "./engine";
import type { AionProvider, AionReply } from "./types";

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const id = window.setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      window.clearTimeout(id);
      reject(new DOMException("Stopped", "AbortError"));
    });
  });

/** Answers in the browser from the portfolio's own data. */
export const localProvider: AionProvider = {
  async ask(question, history, signal) {
    const last = [...history].reverse().find((m) => m.reply?.project)?.reply?.project;
    const reply = answer(question, last);
    // A beat to read your own question before the answer lands.
    await wait(Math.min(900, 380 + reply.text.length * 1.6), signal);
    return reply;
  },
};

/**
 * For later: a server you control that holds the API key and returns an
 * AionReply as JSON. If it fails, the local provider answers instead.
 */
export function remoteProvider(endpoint: string): AionProvider {
  return {
    async ask(question, history, signal) {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ question, history: history.slice(-8).map(({ from, text }) => ({ from, text })) }),
          signal,
        });
        if (!res.ok) throw new Error(String(res.status));
        const reply = (await res.json()) as AionReply;
        if (typeof reply?.text !== "string") throw new Error("Unexpected reply");
        return reply;
      } catch (error) {
        if (signal.aborted) throw error;
        return localProvider.ask(question, history, signal);
      }
    },
  };
}

const endpoint = import.meta.env.VITE_AION_ENDPOINT;
export const aion: AionProvider = endpoint ? remoteProvider(endpoint) : localProvider;
