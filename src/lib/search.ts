import { CERTIFICATES, EDUCATION, EXPERIENCE, LEADERSHIP, PROJECTS, SKILL_GROUPS, SKILL_NOTES } from "../data/portfolio";
import { LEARNING_NEXT, NICKNAMES, TOOL_WORDS, misspelt, projectsWith } from "./aion/match";
import { inSentence } from "./text";

export interface SearchHit {
  id: string;
  kind: "Page" | "Project" | "Certificate" | "Skill" | "Experience" | "Education";
  title: string;
  meta: string;
  to: string;
}

interface Entry extends SearchHit {
  /** Other names for it, which count almost as much as the title. */
  also: string;
  /** Everything else worth finding it by. */
  text: string;
}

const PAGES: Array<[title: string, meta: string, to: string, also: string]> = [
  ["Work", `All ${PROJECTS.length} projects in the spiral gallery`, "/work", "projects portfolio gallery case studies"],
  ["About", "Story, skills, education and experience", "/about", "varsha jairam who she her they their them bio"],
  ["Skills", "Every tool, and what it was used for", "/about#skills", "tech stack toolkit technologies"],
  ["Certificates", `${CERTIFICATES.length} certificates in the gallery`, "/about#certificates", "certifications awards achievements courses"],
  ["Resume", "Preview and download the PDF", "/resume", "cv résumé download"],
  ["Contact", "Write to Varsha", "/contact", "email mail linkedin github message hire reach"],
];

const GROUP_WORDS: Record<string, string> = { Languages: "programming language", Interface: "frontend", "Behind it": "backend" };

const aliases = (tool: string) => Object.keys(TOOL_WORDS).filter((k) => TOOL_WORDS[k] === tool).join(" ");
const nicknames = (slug: string) => Object.keys(NICKNAMES).filter((k) => NICKNAMES[k] === slug).join(" ");

const ENTRIES: Entry[] = [
  ...PROJECTS.map((p) => ({
    id: `p-${p.slug}`,
    kind: "Project" as const,
    title: p.name,
    meta: `${p.noun}, ${inSentence(p.status)}`,
    to: `/work/${p.slug}`,
    also: `${nicknames(p.slug)} ${p.statusKind === "device" ? "" : `${p.platform} app`}`,
    text: [
      p.noun, p.category, p.status.replace(/not deployed/, ""), p.role, p.platform, p.year, p.description, ...p.highlights,
      p.statusKind === "live" ? "deployed online" : "",
      p.team ? `team ${p.team}` : "",
      ...p.stack.flatMap((t) => [t, aliases(t)]),
    ].join(" "),
  })),
  ...PAGES.map(([title, meta, to, also]) => ({ id: `g-${title}`, kind: "Page" as const, title, meta, to, also, text: meta })),
  ...SKILL_GROUPS.flatMap((g) => g.items.map((s) => {
    const n = projectsWith(s).length;
    return {
      id: `s-${s}`,
      kind: "Skill" as const,
      title: s,
      meta: LEARNING_NEXT.includes(s) ? "On the list to learn next" : n ? `Used in ${n} project${n > 1 ? "s" : ""}` : "In the toolkit",
      to: `/about?skill=${encodeURIComponent(s)}#skills`,
      also: aliases(s),
      text: `${SKILL_NOTES[s] ?? ""} ${GROUP_WORDS[g.title] ?? ""} ${/SQL|base$/.test(s) ? "database" : ""} ${s === "Figma" ? "design ui ux" : ""}`,
    };
  })),
  ...EXPERIENCE.map((x) => ({
    id: `e-${x.organization}`,
    kind: "Experience" as const,
    title: `${x.role} | ${x.organization}`,
    meta: x.period,
    to: "/about#path",
    also: `internship experience job ${/artificial intelligence/i.test(x.role) ? "ai" : ""}`,
    text: `${x.period} ${x.detail ?? ""}`,
  })),
  ...EDUCATION.map((x) => ({
    id: `d-${x.degree}`,
    kind: "Education" as const,
    title: x.degree,
    meta: `${x.institution}, ${x.score}`,
    to: "/about#path",
    also: "education marks grades score percentage",
    text: `${x.period} ${x.institution} ${x.score} ${/CGPA/.test(x.score) ? "gpa degree college pccoer" : ""}`,
  })),
  // The dated ones have certificates, which come up on their own.
  ...LEADERSHIP.filter((x) => !x.period).map((x) => ({
    id: `l-${x.organization}`,
    kind: "Experience" as const,
    title: `${x.role} | ${x.organization}`,
    meta: x.detail ?? "Outside the classroom",
    to: "/about#path",
    also: "leadership",
    text: "",
  })),
  ...CERTIFICATES.map((c) => ({
    id: `c-${c.id}`,
    kind: "Certificate" as const,
    title: c.title,
    meta: `${c.issuer}, ${c.time}`,
    to: `/about?certificate=${c.id}#certificates`,
    also: "",
    text: `${c.issuer} ${c.time} ${c.category} ${c.description} ${/first place|rank|percentile|outstanding/i.test(c.title) ? "award prize won" : ""}`,
  })),
];

/** "full-stack" can be typed as full, stack or fullstack, and "Next.js" as next, js or nextjs. */
const tokens = (s: string) =>
  s
    .toLowerCase()
    .split(/[\s,;:|/&()"“”?!]+/)
    .map((w) => w.replace(/\.+$/, ""))
    .filter(Boolean)
    .flatMap((w) => (/[^.-][.'’-]/.test(w) ? [w, w.replace(/[.'’-]/g, ""), ...w.split(/[.'’-]/)] : [w]))
    .filter(Boolean);

const INDEX = ENTRIES.map((e) => ({ hit: e, title: tokens(e.title), also: tokens(e.also), text: tokens(e.text) }));

/** Words that say how the question is put, not what it is about. */
const FILLER = new Set("what which how where when tell a an the in of on with for and or to by is are was at about do does did can has have i me my her his their she he they varsha varsha's using used use uses made built know knows any all show find project projects".split(" "));

const PROJECT = /^projects?$/;

const singular = (w: string) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
type Test = (word: string, token: string) => boolean;
const starts: Test = (word, token) => token.startsWith(word) || token.startsWith(singular(word));
const same: Test = (word, token) => token === word || singular(token) === singular(word);
/** One or two letters only count as a whole word, or half the site matches "ai". */
const inText: Test = (word, token) => (word.length > 2 ? starts(word, token) : token === word);

function rank({ hit, title, also, text }: (typeof INDEX)[number], q: string, words: string[], fuzzy: boolean) {
  const name = hit.title.toLowerCase();
  if (name === q) return 0;
  const every = (test: Test, ...sets: string[][]) => words.every((w) => sets.some((set) => set.some((t) => test(w, t))));
  if (fuzzy) {
    const near: Test = (w, t) => inText(w, t) || misspelt(w, t);
    return every(near, title) ? 5 : every(near, title, also, text) ? 6 : -1;
  }
  if (name.startsWith(q) || every(same, also)) return 1;
  if (every(starts, title)) return 2;
  if (every(same, title, also, text)) return 3;
  // Part of a project's name is enough: "grid", "mart", "zone".
  if (every(inText, title, also, text) || (hit.kind === "Project" && q.length > 2 && name.includes(q))) return 4;
  return -1;
}

/** Title matches first, then everything else. Misspellings are only tried when nothing matches. */
export function searchPortfolio(query: string, limit = 9): SearchHit[] {
  const q = query.trim().toLowerCase().replace(/\s+/g, " ").replace(/[?!,.]+$/, "");
  const all = [...new Set(q.split(/[\s,;:|/&()"“”?!]+/).filter(Boolean))];
  const kept = all.filter((w) => !FILLER.has(w));
  const words = kept.length ? kept : all.some((w) => PROJECT.test(w)) ? ["projects"] : all;
  if (!words.length) return [];
  const find = (fuzzy: boolean) =>
    INDEX.map((entry, i) => [entry.hit, rank(entry, q, words, fuzzy), i] as const)
      .filter(([, r]) => r >= 0)
      .sort((a, b) => a[1] - b[1] || a[2] - b[2])
      .slice(0, limit)
      .map(([{ id, kind, title, meta, to }]) => ({ id, kind, title, meta, to }));
  const exact = find(false);
  return exact.length ? exact : find(true);
}
