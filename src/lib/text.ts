/** "Full-stack developer" mid-sentence, but "DSA" and "Android" stay as they are. */
export const inSentence = (s: string) => (/^([A-Z]{2,}|Android|Sony|Java|Flutter|Python)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
