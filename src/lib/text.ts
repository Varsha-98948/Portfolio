/** "Full-stack developer" mid-sentence, but "DSA" and "Android" stay as they are. */
export const inSentence = (s: string) => (/^([A-Z]{2,}|Android|Sony|Java|Flutter|Python)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

/** Projects are written in the first person, so quote them rather than borrow the voice. */
export const quote = (s: string) => (/\b(I|I'm|[Mm]y|mine|me)\b/.test(s) ? `In Varsha's words: “${s}”` : s);
