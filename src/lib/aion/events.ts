/** Lets any part of the site open Aion Lite, optionally with a question. */
export const AION_EVENT = "aion:open";

export function openAion(question?: string) {
  window.dispatchEvent(new CustomEvent<string | undefined>(AION_EVENT, { detail: question }));
}
