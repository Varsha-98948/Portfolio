import { AION_FALLBACK, AION_TOPICS } from "../../data/aion-knowledge";
import { ALL_PROJECTS, CERTIFICATES, EXPERIENCE, PROJECTS, SKILL_GROUPS, projectsUsing, type Certificate, type Project } from "../../data/portfolio";
import { inSentence } from "../text";
import type { AionReply } from "./types";

const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}+#.'\s-]/gu, " ")
    .replace(/\.(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Edit distance, stopping early once it's clearly too far. */
function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const NICKNAMES: Record<string, string> = { reroute: "pravaaha", nivara: "nivaara", bravia: "braviaboost", television: "braviaboost", tv: "braviaboost", rover: "lunaops" };

function findProjects(q: string): Project[] {
  const words = q.split(" ");
  const joined = [...words, ...words.slice(1).map((w, i) => words[i] + w)];
  const found = new Set<Project>();
  // "Aion" on its own means this assistant, unless the question is about the project.
  if (/\bsecond brain\b|\baion\b.*\bproject\b|\bproject\b.*\baion\b/.test(q)) found.add(ALL_PROJECTS.find((x) => x.slug === "aion")!);
  for (const p of ALL_PROJECTS.filter((x) => x.slug !== "aion")) {
    // "medicine" is not MediCore.
    const max = p.slug.length > 7 && p.slug !== "medicore" ? 2 : p.slug.length > 5 ? 1 : 0;
    if (joined.some((w) => NICKNAMES[w] === p.slug || distance(w.replace(/'s$/, ""), p.slug, max) <= max)) found.add(p);
  }
  return [...found];
}

const TOOLS = [...new Set([...SKILL_GROUPS.flatMap((g) => g.items), ...PROJECTS.flatMap((p) => p.stack)])];
/** Other ways people write a tool's name. */
const TOOL_WORDS: Record<string, string> = {
  js: "JavaScript", ts: "TypeScript", nextjs: "Next.js", "next js": "Next.js", postgres: "PostgreSQL", tailwind: "Tailwind CSS", "spring boot": "Spring Boot",
  spring: "Spring Boot", springboot: "Spring Boot", threejs: "Three.js", "three js": "Three.js", android: "Android (Java and XML)", node: "Node.js", nodejs: "Node.js",
  "node js": "Node.js", reactjs: "React", "react.js": "React", "react js": "React", html5: "HTML", css3: "CSS", cpp: "C++", "rest api": "REST APIs", "restful apis": "REST APIs",
};
/** These are also ordinary words, so they only count when the question is about using something. */
const COMMON_WORDS = new Set(["Git", "Render", "C", "Dart"]);
const USING = "(?:know|use|used|uses|using|code in|coded in|program in|work with|worked with|working with|good at|good with|experience with|experience in|familiar with|host on|hosted on|deploy on|deployed on)";

/** The tool a question names, and the words it was named with. */
function findTool(q: string): { tool: string; said: string } | undefined {
  if (/\breact native\b/.test(q)) return undefined;
  const padded = ` ${q} `;
  const names = [...TOOLS.map((t) => [t.toLowerCase(), t]), ...Object.entries(TOOL_WORDS)].sort((a, b) => b[0].length - a[0].length);
  const hit = names.find(([said, tool]) => padded.includes(` ${said} `) && (!COMMON_WORDS.has(tool) || new RegExp(`\\b${USING}\\b|\\blanguage\\b`).test(q)));
  return hit && { said: hit[0], tool: hit[1] };
}

const escape = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = (text: string, words: string) => ` ${clean(text)} `.includes(` ${words} `);

/** Certificates by name, such as "Render Day" or "Brainathon". Internships have their own topics. */
function findCertificates(q: string): Certificate[] {
  return CERTIFICATES.filter(
    (c) =>
      c.category !== "internship" &&
      c.title
        .split(/[,:]/)
        .map((part) => clean(part).replace(/ (volunteer|student coordinator)$/, ""))
        .some((part) => part.length > 5 && !/^(first|third|top|outstanding|ethics)\b/.test(part) && ` ${q} `.includes(` ${part} `))
  );
}

const certificateReply = (found: Certificate[]): AionReply => ({
  text: found.length > 1 ? "These certificates match:" : `${found[0].title}, ${found[0].issuer}, ${found[0].time}. ${found[0].description}`,
  list: found.length > 1 ? found.map((c) => `${c.title}, ${c.issuer}, ${c.time}`) : undefined,
  links: [found.length > 1 ? { label: "Certificate gallery", to: "/about#certificates" } : { label: "See the certificate", to: `/about?certificate=${found[0].id}#certificates` }],
  known: true,
});

const LONG_FORM: Record<string, string> = { ai: "artificial intelligence", cybersecurity: "cyber security", security: "cyber security", "data analysis": "data analytics" };

/** Something that isn't in the toolkit may still be on a certificate, an internship or an unlisted project. */
function elsewhere(raw: string): AionReply | null {
  const words = LONG_FORM[raw] ?? raw;
  if (words.length < 3) return null;
  const jobs = EXPERIENCE.filter((x) => has(`${x.role} ${x.detail ?? ""}`, words));
  const papers = CERTIFICATES.filter((c) => c.category !== "internship" && has(`${c.title} ${c.description}`, words));
  const projects = ALL_PROJECTS.filter((p) => p.stack.some((t) => has(t, words)));
  const list = [
    ...jobs.map((x) => `Internship: ${x.role} at ${x.organization}, ${x.period}`),
    ...papers.map((c) => `Certificate: ${c.title}, ${c.issuer}, ${c.time}`),
    ...projects.map((p) => `Project: ${p.name}, ${inSentence(p.noun)}`),
  ];
  if (!list.length) return null;
  return {
    text: `It isn't in the main toolkit, but “${raw}” does come up here:`,
    list: list.slice(0, 5),
    links: [papers.length || jobs.length ? { label: "Certificate gallery", to: "/about#certificates" } : page(projects[0])],
    known: true,
  };
}

/** What this site itself is made with. */
const SITE_TOOLS = /\b(react|typescript|vite|motion|three\.?js)\b/;

const lower = (p: Project) => inSentence(p.noun);
const page = (p: Project) => ({ label: `Open ${p.name}`, to: `/work/${p.slug}` });

/** Case studies are written in the first person, so quote them rather than borrow the voice. */
const quote = (s: string) => (/\b(I|I'm|[Mm]y|mine|me)\b/.test(s) ? `In Varsha's words: “${s}”` : s);

type Intent = [RegExp, (p: Project) => Omit<AionReply, "known" | "project"> | null];

/** Checked in order, so the more specific questions come first. */
const PROJECT_INTENTS: Intent[] = [
  [/\b(hard|hardest|challeng\w*|difficult\w*|tricky|struggl\w*)\b/, (p) => ({ text: `The hard parts of ${p.name}:`, list: p.challenges })],
  [/\b(learn\w*|lessons?|taught|teach)\b/, (p) => (p.lessons.length ? { text: `What ${p.name} taught Varsha:`, list: p.lessons } : { text: `The case study for ${p.name} doesn't list lessons yet, so I can't say.` })],
  [/\b(different|special|unique|interesting|stand out|cool)\b/, (p) => ({ text: quote(p.whatMakesDifferent) })],
  [/\b(why|motivat\w*|inspir\w*|reason)\b/, (p) => ({ text: quote(p.whyBuilt) })],
  [/\b(who|role|team|teammates?|contribut\w*|alone|solo|part)\b/, (p) => ({ text: [`Varsha's role on ${p.name}: ${inSentence(p.role)}.`, p.team && quote(p.team), p.credit?.text.split(". ")[0].concat(".")].filter(Boolean).join(" ") })],
  [
    /\b(source|repo\w*|github|open source|code)\b/,
    (p) => (p.githubUrl ? { text: `The source for ${p.name} is on GitHub. The project page has the link.` } : { text: `There's no public repository listed for ${p.name}.` }),
  ],
  [
    /\b(live|deploy\w*|hosted|status|online|finished|complete\w*|running|url|link|demo|try|visit|working|done)\b/,
    (p) => ({
      text: [`${p.name}: ${p.status}.`, p.statusNote, p.liveUrl ? "The live link is on its page." : p.statusKind === "device" ? "" : "There's no live link for it."].filter(Boolean).join(" "),
    }),
  ],
  [/\b(stack|tech\w*|built with|made with|made of|languages?|frameworks?|tools?|uses?|using)\b/, (p) => ({ text: `${p.name} is built with ${p.stack.join(", ")}.` })],
  [/\b(features?|functions?|capab\w*|does it do|can it do|what can|how (does|do) (it|this one|that one) work)\b/, (p) => ({ text: `What ${p.name} does:`, list: p.highlights })],
];

function aboutProject(p: Project, q: string): AionReply {
  for (const [test, make] of PROJECT_INTENTS) {
    const hit = test.test(q) && make(p);
    if (hit) return { ...hit, links: [page(p)], known: true, project: p.slug };
  }
  return { text: `${p.name}: ${lower(p)}. ${p.description} Status: ${inSentence(p.status)}.`, links: [page(p)], known: true, project: p.slug };
}

function aboutTool(tool: string, said: string, q: string): AionReply {
  // "Yes" only answers a yes-or-no question about using exactly this.
  const yes = new RegExp(`^(does|is|can|has|do|did)\\b.*\\b${USING} ${escape(said)}( \\w+)?$`).test(q) ? "Yes, " : "";
  const inToolkit = SKILL_GROUPS.some((g) => g.items.includes(tool));
  const used = projectsUsing(tool);
  const list = used.map((p) => `${p.name}: ${lower(p)}`);
  return {
    text: used.length ? `${yes}${tool} went into ${used.length} project${used.length > 1 ? "s" : ""} here:` : `${yes}${tool} is listed in the toolkit, but no project on this site lists it yet.`,
    list,
    links: [inToolkit ? { label: `See ${tool} in the skills section`, to: `/about?skill=${encodeURIComponent(tool)}#skills` } : { label: "All projects", to: "/work" }],
    known: true,
  };
}

/** The projects that match a question about their state, worded either way round. */
function aboutStatus(q: string): AionReply | null {
  const list = (text: string, found: Project[]): AionReply => ({
    text,
    list: found.map((p) => `${p.name}: ${inSentence(p.status)}`),
    links: found.slice(0, 4).map(page),
    known: true,
  });
  const no = String.raw`\b(?:not|never|without|isn't|isnt|aren't|arent|hasn't|haven't)\b.*`;
  const wip = PROJECTS.filter((p) => p.statusKind === "working");
  if (/\b(unfinished|incomplete|in progress|in development|(varsha|currently) working on|still (building|being built))\b/.test(q) || new RegExp(`${no}\\b(finished|complete|completed|done|ready)\\b`).test(q))
    return list("These are still being built:", wip);
  if (/\b(offline|undeployed)\b/.test(q) || new RegExp(`${no}\\b(live|deployed|online|hosted)\\b`).test(q))
    return list("These don't have a live version on the web:", PROJECTS.filter((p) => p.statusKind !== "live"));
  if (/\b(archived?|abandoned|retired)\b/.test(q)) return list("Archived, but still here to read about:", PROJECTS.filter((p) => p.chapter === "archived"));
  if (/\b(finished|completed?)\b/.test(q) && /\bprojects?\b|\bapps?\b|^(which|what)( ones)? (are|is)\b/.test(q))
    return list("These are finished:", PROJECTS.filter((p) => p.chapter === "completed"));
  if (/\b(live|deployed|online|hosted)\b/.test(q) && !/\b(where|varsha live)\b/.test(q)) {
    const live = PROJECTS.filter((p) => p.statusKind === "live");
    return {
      text: `${live.length} projects are live on the web. BraviaBoost runs too, just on a television instead of a URL.`,
      list: live.map((p) => `${p.name}: ${lower(p)}`),
      links: live.map(page),
      known: true,
    };
  }
  return null;
}

/** Questions about how this site was made, which are not questions about the projects on it. */
function aboutSite(q: string): AionReply | null {
  if (!/\b(this|your) (web ?site|site|portfolio|page)\b|\bthe (web ?site|portfolio)\b/.test(q) || /\bprojects?\b|\b(in|on) (this|the|your) (web ?site|site|portfolio)\b/.test(q)) return null;
  if (!/\b(built|build|made|make|created?|coded|written|developed|stack|tech\w*|use[sd]?|using|powered|runs?|design\w*|framework)\b/.test(q)) return null;
  const site = AION_TOPICS.find((t) => t.id === "site")!.answer();
  const named = q.match(/\b(?:with|in|using|use|uses|on) ([\w.+#]+(?: \w+)?)$/)?.[1];
  const asked = /^(is|was|does|did|do)\b/.test(q) && named;
  return { ...site, text: `${asked ? (SITE_TOOLS.test(named) ? "Yes. " : "No. ") : ""}${site.text}`, known: true };
}

/** Rule-based: the same question always gets the same answer, and it comes from the data. */
export function answer(question: string, lastProject?: string): AionReply {
  const full = clean(question);
  if (!full) return { text: "Ask me something about Varsha's work.", known: true };
  // "That's great. What is…" is a question about whatever comes after.
  const q = full.replace(/^(that's|thats|it's|this is) (so |really |very )?(great|cool|nice|good|awesome|amazing|impressive) ?/, "");
  if (!q) return { ...AION_TOPICS.find((t) => t.id === "thanks")!.answer(), known: true };

  const named = findProjects(q);
  // Personal details that aren't on the site never get a guess.
  const personal = /\b(age|how old|birthday|phone|(contact|mobile) number|address|salary|married|boyfriend|girlfriend|religion|caste|password|weight|height|family|parents)\b/;
  if (personal.test(q) && !/\b(e-?mail|web|site) address\b/.test(q) && !/\bphone (apps?|projects?)\b/.test(q) && !named.length) return { ...AION_FALLBACK, known: false };

  if (named.length > 1)
    return {
      text: "Here's how they compare:",
      list: named.slice(0, 3).map((p) => `${p.name}: ${lower(p)}. ${p.status}. ${p.stack.slice(0, 3).join(", ")}.`),
      links: named.slice(0, 3).map(page),
      known: true,
    };
  if (named.length) return aboutProject(named[0], q);

  const site = aboutSite(q);
  if (site) return site;

  const topic = AION_TOPICS.find((t) => t.match.some((m) => m.test(q)));
  // "Are you Claude?" is about this assistant, not about the toolkit.
  if (topic?.id === "aion") return { ...topic.answer(), known: true };
  const found = findTool(q);
  const papers = findCertificates(q);

  // "Is it live?" after talking about a project.
  const last = ALL_PROJECTS.find((p) => p.slug === lastProject);
  if (last && /\b(it|its|it's|this one|that one)\b/.test(q) && !/\b(site|portfolio)\b/.test(q) && !papers.length) {
    const fits = PROJECT_INTENTS.some(([test]) => test.test(q));
    if (fits || (!topic && !found && !/\bvarsha\b/.test(q))) return aboutProject(last, q);
  }

  if (papers.length) return certificateReply(papers);
  // "Hosted on Render" is about Render, not about what is live.
  const status = found && /\b(live|hosted|deployed|running) on\b/.test(q) ? null : aboutStatus(q);
  if (status) return status;
  if (/\b(android|mobile|phone) (apps?|projects?|development)\b/.test(q)) return aboutTool("Android (Java and XML)", "android", q);
  // "GitHub" alone usually means the profile, which is a contact question.
  if (found && !(found.tool === "GitHub" && !/\b(know|use[sd]?|using)\b/.test(q))) return aboutTool(found.tool, found.said, q);

  // Asked about something named that isn't in the toolkit.
  const claimed = q.match(new RegExp(`\\b(?:does|do|can|has|is) (?:varsha|she|he|they|you) (?:have |ever )?${USING} ([\\p{L}\\p{N}+#. ]{1,30}?)(?: yet| at all| or not| well)?$`, "u"))?.[1];
  if (claimed)
    return (
      elsewhere(claimed) ?? {
        text: `“${claimed}” isn't in the toolkit, the projects or the certificates here, so I can't say yes. It's worth asking Varsha.`,
        links: [{ label: "Ask Varsha", to: "/contact" }],
        known: false,
      }
    );

  if (topic) return { ...topic.answer(), known: true };
  const about = q.match(/\b(?:about|with|in|on|learn|learned|studied) ([\p{L}\p{N}+#. ]{2,30})$/u)?.[1] ?? q;
  return elsewhere(about) ?? { ...AION_FALLBACK, known: false };
}
