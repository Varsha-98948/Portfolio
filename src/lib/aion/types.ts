export interface AionLink {
  label: string;
  to: string;
}

export interface AionReply {
  text: string;
  list?: string[];
  links?: AionLink[];
  /** False when the answer isn't in the portfolio. */
  known: boolean;
  /** The project being talked about, so "is it live?" makes sense next. */
  project?: string;
}

export interface AionMessage {
  id: number;
  from: "visitor" | "aion";
  text: string;
  reply?: AionReply;
}

/** Anything that can answer. Swap the local one for a server without touching the interface. */
export interface AionProvider {
  ask(question: string, history: AionMessage[], signal: AbortSignal): Promise<AionReply>;
}
