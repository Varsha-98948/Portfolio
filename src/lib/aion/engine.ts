import { AION_FALLBACK, AION_TOPICS } from "../../data/aion-knowledge";
import { ALL_PROJECTS, CERTIFICATES, EXPERIENCE, PROJECTS, SKILL_GROUPS, SKILL_NOTES, type Certificate, type Project } from "../../data/portfolio";
import { inSentence, quote } from "../text";
import { LEARNING_NEXT, MODELS, NICKNAMES, TOOL_WORDS, distance, misspelt, projectsWith } from "./match";
import type { AionReply } from "./types";

const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}+#.'\s-]/gu, " ")
    .replace(/\.(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Words worth reading through a typing slip. Short ones are left out: "reach" is not "React". */
const SPELLING =
  "project projects internship internships experience certificate certificates education contact skills resume github linkedin hackathon available deployed finished college portfolio languages database android python javascript typescript kubernetes firebase supabase postgresql".split(" ");
const SLANG: Record<string, string> = { wat: "what", abt: "about", pls: "please", plz: "please", ur: "your", hers: "varsha" };
const REAL_WORDS = new Set(["contract", "contacts", "skill", "resumes", "certified"]);

/** Evens out spelling, and "she", "he" or "her" into the name, so the patterns only need one of each. */
const plain = (q: string) =>
  q
    .split(" ")
    .map((w) => SLANG[w] ?? (REAL_WORDS.has(w) || SPELLING.includes(w) ? w : (SPELLING.find((s) => misspelt(w, s)) ?? w)))
    .join(" ")
    .replace(/\b(she|he|her|him|his)\b('s)?/g, "varsha$2")
    // "Does she have cloud experience?" asks the same as "experience with cloud".
    .replace(
      /\b(have|has|had|any|varsha|varsha's|their|about|much) (?!\d|years |have |has |had |with |experience |work |professional |production |commercial |corporate |industry |industrial |job |real |past |previous |prior |relevant |any |much |more |the )([\p{L}\p{N}+#./ -]{2,30}?) experience\b/u,
      (_, before: string, what: string) => `${before} experience with ${what.replace(/^(any|some|good|much) /, "")}`
    );

function findProjects(q: string): Project[] {
  const words = q.split(" ");
  const joined = [...words, ...words.slice(1).map((w, i) => words[i] + w)];
  const found = new Set<Project>();
  // "Aion" on its own means this assistant, unless the question is about the project.
  const status = "(live|deployed|stack|github|source|built with|made with|finished|done|hard|challenges?|different|status|features?)";
  if (new RegExp(`\\bsecond brain\\b|\\baion\\b(?! lite).*\\b(project|${status})\\b|\\bproject\\b.*\\baion\\b|\\b${status}\\b.*\\baion\\b(?! lite)`).test(q)) found.add(ALL_PROJECTS.find((x) => x.slug === "aion")!);
  for (const p of ALL_PROJECTS.filter((x) => x.slug !== "aion")) {
    // "medicine" is not MediCore.
    const max = p.slug.length > 7 && p.slug !== "medicore" ? 2 : p.slug.length > 5 ? 1 : 0;
    if (joined.some((w) => NICKNAMES[w] === p.slug || distance(w.replace(/'s$/, ""), p.slug, max) <= max)) found.add(p);
  }
  // Next to another project, "Aion" is the project too.
  if (found.size && /\baion\b(?! lite)/.test(q)) found.add(ALL_PROJECTS.find((x) => x.slug === "aion")!);
  return [...found];
}

const TOOLS = [...new Set([...SKILL_GROUPS.flatMap((g) => g.items), ...PROJECTS.flatMap((p) => p.stack)])];
/** These are also ordinary words, so they only count when the question is about using something. */
const COMMON_WORDS = new Set(["Git", "Render", "C", "Dart"]);
const USING = "(?:know|use|used|uses|using|code in|coded in|program in|work with|worked with|working with|good at|good with|experience with|experience in|experience of|experienced in|experienced with|familiar with|skilled in|proficient in|fluent in|comfortable with|write|host on|hosted on|deploy on|deployed on)";

/** The tool a question names, and the words it was named with. */
function findTool(q: string): { tool: string; said: string } | undefined {
  if (/\breact native\b/.test(q)) return undefined;
  const padded = ` ${q} `;
  const names = [...Object.entries(TOOL_WORDS), ...TOOLS.map((t) => [t.toLowerCase(), t])].sort((a, b) => b[0].length - a[0].length);
  const hit = names.find(([said, tool]) => padded.includes(` ${said} `) && (!COMMON_WORDS.has(tool) || q === said || q.endsWith(` in ${said}`) || new RegExp(`\\b${USING}\\b|\\blanguage\\b`).test(q)));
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

/** What a project says about itself, for questions that name a subject instead of a tool. */
const says = (p: Project) => [p.noun, p.category, p.description, ...p.highlights].join(" ");

/** Something that isn't in the toolkit may still be on a certificate, an internship or in a project. */
function elsewhere(raw: string): AionReply | null {
  const words = LONG_FORM[raw] ?? raw;
  if (words.length < 3 || NOT_SUBJECTS.test(words)) return null;
  const jobs = EXPERIENCE.filter((x) => has(`${x.role} ${x.detail ?? ""}`, words));
  const papers = CERTIFICATES.filter((c) => c.category !== "internship" && has(`${c.title} ${c.description}`, words));
  const notes = Object.entries(SKILL_NOTES).filter(([tool, note]) => !LEARNING_NEXT.includes(tool) && has(note, words));
  const projects = ALL_PROJECTS.filter((p) => p.stack.some((t) => has(t, words)) || has(says(p), words));
  const list = [
    ...jobs.map((x) => `Internship: ${x.role} at ${x.organization}, ${x.period}`),
    ...papers.map((c) => `Certificate: ${c.title}, ${c.issuer}, ${c.time}`),
    ...projects.map((p) => `Project: ${p.name}, ${inSentence(p.noun)}`),
    ...notes.map(([tool, note]) => `Toolkit: ${tool}, ${inSentence(note)}`),
  ];
  if (!list.length) return null;
  return {
    text: `“${raw}” isn't a toolkit entry of its own, but it does come up here:`,
    list: list.slice(0, 5),
    links: [papers.length || jobs.length ? { label: "Certificate gallery", to: "/about#certificates" } : projects.length ? page(projects[0]) : { label: "Skills and projects", to: "/about#skills" }],
    known: true,
  };
}

/** Words that shape a question about the projects without naming a subject. */
const NOT_SUBJECTS =
  /^(a|an|all|and|any|are|as|at|app|apps|application|applications|been|big|build|built|can|cool|could|count|did|do|does|done|else|ever|far|find|for|from|give|good|great|has|have|here|how|i|in|interesting|is|it|kind|know|list|made|make|makes|making|many|me|more|most|much|nice|number|of|on|one|ones|or|other|our|personal|please|project|projects|real|rest|see|show|side|site|so|software|some|something|stuff|tell|that|the|their|them|there|these|they|things?|this|to|total|type|types|use|used|uses|using|varsha|varsha's|was|website|were|what|what's|when|where|which|who|why|with|work|worked|works|you|your|about)$/;

/** What people call a field, next to what the projects call it. */
const SAME_SUBJECT: Record<string, string> = { fintech: "finance", money: "finance", banking: "bank", healthcare: "health", medical: "health", ecommerce: "commerce", "e-commerce": "commerce", shopping: "commerce", chat: "messenger", messaging: "messenger" };

/** "Which projects deal with healthcare?" names a subject, so look for it before listing everything. */
function aboutSubject(q: string): AionReply | null {
  const words = q.split(" ").filter((w) => w.length > 1 && !NOT_SUBJECTS.test(w));
  if (!words.length || words.length > 3 || words.some((w) => /^(first|next|should|look|start)$/.test(w))) return null;
  const mentions = (p: Project) => {
    const text = clean(`${says(p)} ${p.stack.join(" ")}`).replace(/-/g, " ").split(" ");
    return words.every((w) => (SAME_SUBJECT[w] ?? w).split("-").every((part) => text.some((t) => t.startsWith(part.replace(/s$/, "")))));
  };
  const found = PROJECTS.filter(mentions);
  const said = words.join(" ");
  // "Has Varsha presented any work?" isn't asking for a project.
  if (!found.length && !/\b(projects?|apps?)\b|\bany\b.*\bwork$/.test(q)) return { ...AION_FALLBACK, known: false };
  return {
    text: found.length ? `${found.length > 1 ? "These mention" : "This one mentions"} “${said}”:` : `I can't find “${said}” in any project here. The full list is on the work page.`,
    list: found.map((p) => `${p.name}: ${lower(p)}`),
    links: found.length ? found.slice(0, 3).map(page) : [{ label: "All projects", to: "/work" }],
    known: found.length > 0,
  };
}

/** What this site itself is made with. */
const SITE_TOOLS = /\b(react|typescript|vite|motion|three(\.?js| js)?|matter(-?js| js|\.js)?)\b/;

const lower = (p: Project) => inSentence(p.noun);
const page = (p: Project) => ({ label: `Open ${p.name}`, to: `/work/${p.slug}` });

type Intent = [RegExp, (p: Project) => Omit<AionReply, "known" | "project"> | null];

/** Checked in order, so the more specific questions come first. */
const PROJECT_INTENTS: Intent[] = [
  [/\b(diagnos\w*|doctors?|medical|prescri\w*|treatment|safe|accurate|trust)\b/, (p) => (/diagnos/.test(p.whyBuilt) ? { text: `${p.name} is a guide, not a medical service. ${p.whyBuilt}` } : null)],
  [/\b(play ?store|app ?store|download|install)\b/, (p) => ({ text: `No app store or download link is listed for ${p.name}. Its status is ${inSentence(p.status)}.${p.githubUrl ? " The source is on GitHub." : ""}` })],
  [
    /\b(privacy|private|secure|security|safe|stores?|stored)\b/,
    (p) => {
      const list = [p.whatMakesDifferent, ...p.highlights].filter((s) => /privacy|private|redact|encrypt|enforced/i.test(s));
      return list.length ? { text: `On privacy and safety, ${p.name}'s case study says:`, list } : null;
    },
  ],
  [
    /\bhow (many|much) (users?|people(?! (work|worked|built|made|were|are))|downloads?|stars?|traffic)\b|\b(users|downloads|customers|clients)\b|\bused by\b|\breal (users|people|hospitals|shops|data|patients)\b/,
    (p) => ({ text: [`This site lists no user numbers or customers for ${p.name}. Its status is ${inSentence(p.status)}.`, /sample|not real|made-up/.test(p.galleryNote ?? "") && p.galleryNote].filter(Boolean).join(" ") }),
  ],
  [
    /\b(ai|llms?|language models?)\b/,
    (p) => {
      const parts = p.stack.filter((t) => MODELS.test(t));
      return { text: parts.length ? `Yes, ${p.name} works with a language model, through ${parts.join(" and ")}.` : `No AI service is listed for ${p.name}. It's built with ${p.stack.join(", ")}.` };
    },
  ],
  [/\b(on|for) (a )?(mobile|phones?|ios|iphone|android|desktop|windows|browsers?)\b|\bplatforms?\b/, (p) => ({ text: `The platform listed for ${p.name} is ${p.platform}. The site doesn't cover other devices.` })],
  [
    /\b(improv\w*|future|roadmap|planned|plans?|next steps?|what's next|comes next)\b/,
    (p) => ({ text: p.statusNote && /\bnext\b|\byet\b/.test(p.statusNote) ? quote(p.statusNote) : `The case study for ${p.name} doesn't list what comes next. It does list what was hard:`, list: p.statusNote && /\bnext\b|\byet\b/.test(p.statusNote) ? undefined : p.challenges }),
  ],
  [/\bhow long\b|\bwhen\b|\bwhat year\b|\bwhich year\b/, (p) => ({ text: `${p.name} is listed under ${p.year}. The site doesn't say how long it took.` })],
  [/\b(hard|hardest|challeng\w*|difficult\w*|tricky|struggl\w*|went wrong|bugs?|issues?)\b/, (p) => ({ text: `The hard parts of ${p.name}:`, list: p.challenges })],
  [/\b(learn\w*|lessons?|taught|teach)\b/, (p) => (p.lessons.length ? { text: `What ${p.name} taught Varsha:`, list: p.lessons } : { text: `The case study for ${p.name} doesn't list lessons yet, so I can't say.` })],
  [/\b(different|special|unique|interesting|stand out|cool)\b/, (p) => ({ text: quote(p.whatMakesDifferent) })],
  [/\b(why|motivat\w*|inspir\w*|reason|purpose|idea)\b|\bproblems?\b.*\bsolv\w*|\bsolv\w*.*\bproblems?\b/, (p) => ({ text: quote(p.whyBuilt) })],
  [/\b(who|people|role|team|teammates?|contribut\w*|responsib\w*|alone|solo|part)\b|\bwhat did (varsha|they|you) (do|build|make|work)\b/, (p) => ({ text: [`Varsha's role on ${p.name}: ${inSentence(p.role)}.`, p.team && quote(p.team), p.credit?.text.split(". ")[0].concat(".")].filter(Boolean).join(" ") })],
  [
    /\b(source|repo\w*|github|open source|code)\b/,
    (p) => (p.githubUrl ? { text: `The source for ${p.name} is on GitHub. The project page has the link.` } : { text: `There's no public repository listed for ${p.name}.` }),
  ],
  [
    /\b(live|deploy\w*|hosted|status|online|finished|complete\w*|running|url|link|demo|try|visit|working|done)\b/,
    (p) => ({
      text: [`${p.name}: ${p.status}.`, p.statusNote && quote(p.statusNote), p.liveUrl ? "The live link is on its page." : p.statusKind === "device" ? "" : "There's no live link for it."].filter(Boolean).join(" "),
    }),
  ],
  [/\b(stack|tech\w*|built with|made with|made of|languages?|frameworks?|tools?|uses?|using)\b/, (p) => ({ text: `${p.name} is built with ${p.stack.join(", ")}.` })],
  [/\bhow (does|do|did)\b.*\bworks?\b/, (p) => ({ text: quote(p.overview), list: p.highlights })],
  [/\b(features?|functions?|capab\w*|does it do|can it do|what can)\b/, (p) => ({ text: `What ${p.name} does:`, list: p.highlights })],
];

/** "Does Orbyt use React?" wants a yes or a no before the list. */
function aboutProjectTool(p: Project, q: string): AionReply | null {
  if (!/^(does|do|did|is|was|has)\b.*\b(use|using|used|in|with|on)\b/.test(q)) return null;
  const named = findTool(q);
  // Being on GitHub is a question about the source.
  if (!named || named.tool === "GitHub") return null;
  const uses = p.stack.includes(named.tool) || projectsWith(named.tool).includes(p);
  const tool = named.tool.startsWith("Android (") ? "Android" : named.tool;
  return { text: `${uses ? `Yes, ${tool} is part of ${p.name}.` : `No, ${tool} isn't listed for ${p.name}.`} It's built with ${p.stack.join(", ")}.`, links: [page(p)], known: true, project: p.slug };
}

function aboutProject(p: Project, q: string): AionReply {
  const tool = aboutProjectTool(p, q);
  if (tool) return tool;
  for (const [test, make] of PROJECT_INTENTS) {
    const hit = test.test(q) && make(p);
    if (hit) return { ...hit, links: [page(p)], known: true, project: p.slug };
  }
  return { text: `${p.name}: ${lower(p)}. ${quote(p.description)} Status: ${inSentence(p.status)}.`, links: [page(p)], known: true, project: p.slug };
}

/** One tool, in a sentence that makes sense on its own or in a list. */
function toolLine(tool: string, yes = "", colon = ""): string {
  const used = projectsWith(tool).length;
  if (LEARNING_NEXT.includes(tool)) return `${yes ? "Not yet. " : ""}${tool} is on Varsha's list to learn next.`;
  if (tool === "GitHub") return `${yes}${used} projects here have their source on GitHub${colon || "."}`;
  if (used) return `${yes}${tool} went into ${used} project${used > 1 ? "s" : ""} here${colon || "."}`;
  const note = SKILL_NOTES[tool];
  // An editor or a design tool supports every project, so only the rest need to say that none lists them.
  const everyday = SKILL_GROUPS.some((g) => /^(Shipping|Design)/.test(g.title) && g.items.includes(tool));
  return `${yes}${tool} is in the toolkit${note ? `, noted as “${inSentence(note)}”` : ""}.${everyday ? "" : " No project on this site is built with it."}`;
}

function aboutTool(tool: string, said: string, q: string): AionReply {
  // "Yes" only answers a yes-or-no question about using exactly this.
  const yes = new RegExp(`^(does|is|can|has|do|did)\\b.*\\b(?:${USING}|build|make|develop) ${escape(said)}( \\w+)?$`).test(q) ? "Yes, " : "";
  const inToolkit = SKILL_GROUPS.some((g) => g.items.includes(tool));
  const used = projectsWith(tool);
  const list = used.map((p) => `${p.name}: ${lower(p)}`);
  const level = /\b(rate|level|how (good|well|strong|long|many years)|years|expert|proficiency)\b/.test(q) ? "The site doesn't put a level or a number of years on skills. " : "";
  return {
    text: level + toolLine(tool, yes, ":"),
    list,
    links: [inToolkit ? { label: `See ${tool} in the skills section`, to: `/about?skill=${encodeURIComponent(tool)}#skills` } : { label: "All projects", to: "/work" }],
    known: true,
  };
}

/** "Does Varsha know React, Angular and Vue?" gets a line for each. */
function aboutSeveral(question: string): AionReply | null {
  const q = plain(clean(question.replace(/[,&/]/g, " and ")));
  const said = q.match(new RegExp(`\\b${USING} (.+)$`))?.[1]?.split(/ (?:and|or|and or|vs|versus) /).map((s) => s.replace(/^(and|or|also|either|both) /, "").trim()).filter((s) => s.split(" ").some((w) => !NOT_SUBJECTS.test(w)));
  if (!said || said.length < 2 || said.length > 6) return null;
  // Only whole names count, so "React and other things" is still a question about React.
  const each = said.map((s) => [s, TOOL_WORDS[s] ?? TOOLS.find((t) => t.toLowerCase() === s)] as const);
  if (!each.some(([, tool]) => tool)) return null;
  if (/\bprojects?\b/.test(q) && !/ or /.test(q) && each.every(([, tool]) => tool)) {
    const both = PROJECTS.filter((p) => each.every(([, tool]) => projectsWith(tool!).includes(p) || p.stack.includes(tool!)));
    const names = each.map(([, tool]) => tool).join(" and ");
    return { text: both.length ? `These use ${names}:` : `No project here uses ${names} together.`, list: both.map((p) => `${p.name}: ${lower(p)}`), links: both.length ? both.slice(0, 3).map(page) : [{ label: "All projects", to: "/work" }], known: true };
  }
  return {
    text: "One at a time:",
    list: [...new Set(each.map(([s, tool]) => (tool ? toolLine(tool) : `“${s}” ${elsewhere(s) ? "isn't in the main toolkit, but it does come up on this site." : "isn't listed anywhere here."}`)))],
    links: [{ label: "Skills and projects", to: "/about#skills" }],
    known: true,
  };
}

/** "Is Varsha certified in Java?" */
function aboutCertificate(q: string): Certificate[] {
  if (!/\bcertif|\bcourses?\b|\bbadges?\b/.test(q)) return [];
  const words = q.split(" ").filter((w) => w.length > 1 && !NOT_SUBJECTS.test(w) && !/^(certif\w*|courses?|badges?|taken|completed?|earned|got|get|online)$/.test(w));
  return words.length ? CERTIFICATES.filter((c) => words.every((w) => has(`${c.title} ${c.issuer} ${c.category} ${c.description}`, LONG_FORM[w] ?? w))) : [];
}

/** "Any certificates from Google?" deserves a no when there are none. */
function noCertificate(q: string): AionReply | null {
  const about = q.match(/\bcertif\w* (?:from|in|for|by|on|about) (.+)$/)?.[1];
  if (!about || about.split(" ").every((w) => NOT_SUBJECTS.test(w) || w === "gallery")) return null;
  return { text: `None of the ${CERTIFICATES.length} certificates here mention “${about}”.`, links: [{ label: "Certificate gallery", to: "/about#certificates" }], known: true };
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
  if (/\b(unfinished|incomplete|ongoing|wip|current projects?|in progress|in development|(varsha|currently|now) working on|working on (right |just )?now|still (building|being built))\b/.test(q) || new RegExp(`${no}\\b(finished|complete|completed|done|ready)\\b`).test(q))
    return list("These are still being built:", wip);
  if (/\b(offline|undeployed)\b/.test(q) || new RegExp(`${no}\\b(live|deployed|online|hosted)\\b`).test(q))
    return list("These don't have a live version on the web:", PROJECTS.filter((p) => p.statusKind !== "live"));
  if (/\b(archived?|abandoned|retired)\b/.test(q)) return list("Archived, but still here to read about:", PROJECTS.filter((p) => p.chapter === "archived"));
  if (/\b(finished|completed?)\b/.test(q) && /\bprojects?\b|\bapps?\b|^(which|what)( ones)? (are|is)\b/.test(q))
    return list("These are finished:", PROJECTS.filter((p) => p.chapter === "completed"));
  if (/\b(live|deployed|online|hosted)\b/.test(q) && !/\b(where|varsha live)\b/.test(q)) {
    const live = PROJECTS.filter((p) => p.statusKind === "live");
    return {
      text: `${live.length} projects are live on the web.`,
      list: live.map((p) => `${p.name}: ${lower(p)}${p.gated ? ", behind a sign-in" : ""}`),
      links: live.map(page),
      known: true,
    };
  }
  return null;
}

/** Questions about how this site was made, which are not questions about the projects on it. */
function aboutSite(q: string): AionReply | null {
  if (/\b(this|the|varsha's) (web ?site|site|portfolio|page)\b/.test(q) && /\b(ai|chatgpt|gpt|claude|gemini|cursor|copilot|vibe.?coded|template)\b/.test(q))
    return {
      text: "The site doesn't say how it was put together beyond its tools: React, TypeScript, Vite and Motion. The toolkit does list ChatGPT, Claude, Gemini and Cursor for AI-assisted development, so it's a fair question for Varsha.",
      links: [{ label: "Ask Varsha", to: "/contact" }],
      known: false,
    };
  if (!/\b(this|your) (web ?site|site|portfolio|page)\b|\bthe (web ?site|portfolio)\b/.test(q) || /\bprojects?\b|\b(in|on) (this|the|your) (web ?site|site|portfolio)\b/.test(q)) return null;
  if (!/\b(built|build|made|make|created?|coded|written|developed|stack|tech\w*|use[sd]?|using|powered|runs?|design\w*|framework)\b/.test(q)) return null;
  const site = AION_TOPICS.find((t) => t.id === "site")!.answer(q);
  const named = q.match(/\b(?:with|in|using|use|uses|on) ([\w.+#]+(?: \w+)?)$/)?.[1];
  const asked = /^(is|was|does|did|do)\b/.test(q) && named;
  return { ...site, text: `${asked ? (SITE_TOOLS.test(named) ? "Yes. " : "No. ") : ""}${site.text}`, known: true };
}

const GENERAL = new Set(["experience", "skills", "interests", "projects", "identity"]);

/** Rule-based: the same question always gets the same answer, and it comes from the data. */
export function answer(question: string, lastProject?: string): AionReply {
  const full = clean(question);
  if (!full) return { text: "Ask me something about Varsha's work.", known: true };
  // "That's great. What is…" is a question about whatever comes after.
  const q = plain(full.replace(/^(that's|thats|it's|this is) (so |really |very )?(great|cool|nice|good|awesome|amazing|impressive) ?/, ""));
  if (!q) return { ...AION_TOPICS.find((t) => t.id === "thanks")!.answer(q), known: true };

  const named = findProjects(q);
  // Personal details that aren't on the site never get a guess.
  const personal = /\b(age|how old|birthday|phone|(contact|mobile) number|address|salary|ctc|pay|married|gender|pronouns|boyfriend|girlfriend|religion|caste|password|weight|height|family|parents)\b/;
  if (personal.test(q) && !/\b(e-?mail|web|site) address\b/.test(q) && !/\bphone (apps?|projects?)\b/.test(q) && !named.length) return { ...AION_FALLBACK, known: false };

  if (named.length > 1)
    return {
      text: "Here's how they compare:",
      list: named.slice(0, 3).map((p) => `${p.name}: ${lower(p)}. ${p.status}. ${p.stack.slice(0, 3).join(", ")}.`),
      links: named.slice(0, 3).map(page),
      known: true,
    };
  // The extension belongs to GreenGrid but has an answer of its own.
  if (/\bextension\b/.test(q) && (!named.length || named[0].slug === "greengrid")) return { ...AION_TOPICS.find((t) => t.id === "extension")!.answer(q), known: true };
  if (named.length) return aboutProject(named[0], q);

  const site = aboutSite(q);
  if (site) return site;

  const topic = AION_TOPICS.find((t) => t.match.some((m) => m.test(q)));
  // "Are you Claude?" is about this assistant, not about the toolkit.
  if (topic?.id === "aion") return { known: true, ...topic.answer(q) };
  const several = aboutSeveral(question);
  if (several) return several;
  const found = findTool(q);
  const papers = [...new Set([...findCertificates(q), ...aboutCertificate(q)])];

  // "Is it live?" after talking about a project.
  const last = ALL_PROJECTS.find((p) => p.slug === lastProject);
  if (last && /\b(it|its|it's|this one|that one)\b/.test(q) && !/\b(site|portfolio)\b/.test(q) && !papers.length) {
    const fits = PROJECT_INTENTS.some(([test]) => test.test(q));
    if (fits || (!topic && !found && !/\bvarsha\b/.test(q))) return aboutProject(last, q);
  }

  if (papers.length) return certificateReply(papers);
  if (found && /\bcertified\b|\bcertificat/.test(q)) return { text: `There's no ${found.tool} certificate here. ${toolLine(found.tool)}`, links: [{ label: "Certificate gallery", to: "/about#certificates" }], known: true };
  const none = noCertificate(q);
  if (none) return none;
  // "Hosted on Render" is about Render, not about what is live.
  const status = found && /\b(live|hosted|deployed|running) on\b/.test(q) ? null : aboutStatus(q);
  if (status) return status;
  if (/\bandroid (apps?|projects?|development|developer)\b/.test(q)) return aboutTool("Android (Java and XML)", "android", q);
  // "GitHub" alone usually means the profile, which is a contact question.
  const github = found?.tool === "GitHub" && !/\b(know|use[sd]?|using)\b/.test(q);
  if (found && !github && topic?.id !== "strongest" && topic?.id !== "hire" && !(topic?.id === "next" && !LEARNING_NEXT.includes(found.tool))) return aboutTool(found.tool, found.said, q);

  // A topic about one thing beats the general ones, which only answer when nothing closer does.
  if (topic && !GENERAL.has(topic.id)) return { known: true, ...topic.answer(q) };

  // Asked about something named that isn't in the toolkit.
  const claimed = q.match(new RegExp(`\\b(?:does|do|can|has|is) (?:varsha|they|you) (?:have |ever |an? |any )*${USING} ([\\p{L}\\p{N}+#. ]{1,30}?)(?: yet| at all| or not| well)?$`, "u"))?.[1];
  if (claimed)
    return (
      elsewhere(claimed) ?? {
        text: `“${claimed}” isn't in the toolkit, the projects or the certificates here, so I can't say yes. It's worth asking Varsha.`,
        links: [{ label: "Ask Varsha", to: "/contact" }],
        known: false,
      }
    );

  const subject = topic?.id === "projects" && aboutSubject(q);
  if (subject) return subject;
  if (topic) return { known: true, ...topic.answer(q) };
  const about = q.match(/\b(?:about|with|in|on|done|made|built|learn|learned|studied) (?:with |in |on )?(?:any |some |varsha's |varsha |the )?([\p{L}\p{N}+#. ]{2,30})$/u)?.[1] ?? q;
  return elsewhere(about) ?? { ...AION_FALLBACK, known: false };
}
