/**
 * What Aion Lite knows beyond the structured data.
 *
 * Projects, skills, education, experience and certificates are read straight
 * from the other files in this folder, so updating those updates Aion Lite.
 * Add a topic here when a question needs an answer written in plain words.
 * Topics are checked from top to bottom; the first match wins. Before the
 * patterns run, "she", "he" and "her" become "varsha" and slips in spelling are evened out.
 */
import type { AionReply } from "../lib/aion/types";
import { MODELS, projectsWith } from "../lib/aion/match";
import { inSentence, quote } from "../lib/text";
import { CERTIFICATES, EDUCATION, EXPERIENCE, LEADERSHIP, PROJECTS, SELECTED_PROJECTS, SITE, SKILL_GROUPS, type Project } from "./portfolio";

interface AionTopic {
  id: string;
  match: RegExp[];
  /** Gets the question too, for the few answers that depend on how it was put. */
  answer: (q: string) => Omit<AionReply, "known"> & { known?: boolean };
}

export const AION_STARTERS = [
  "What does Varsha build?",
  "Which projects are live?",
  "What is still being built?",
  "Where has Varsha interned?",
];

export const AION_FALLBACK: Omit<AionReply, "known"> = {
  text: "I don't know that one. I only answer from what's in this portfolio, and I'd rather say so than guess. Varsha can tell you directly.",
  links: [{ label: "Ask Varsha", to: "/contact" }],
};

const group = (title: string) => SKILL_GROUPS.find((g) => g.title === title)!.items.join(", ");
const [now] = EXPERIENCE;
const [degree, diploma, school] = EDUCATION;
const line = (p: Project) => `${p.name}: ${inSentence(p.noun)}`;
const open = (p: Project) => ({ label: `Open ${p.name}`, to: `/work/${p.slug}` });
const all = { label: "All projects", to: "/work" };
const skills = { label: "Skills and projects", to: "/about#skills" };
const ask = { label: "Ask Varsha", to: "/contact" };
const team = PROJECTS.filter((p) => p.team);
const solo = PROJECTS.filter((p) => /\bsolo\b/i.test(p.role));
const live = PROJECTS.filter((p) => p.statusKind === "live");
const wins = CERTIFICATES.filter((c) => /first place|rank|percentile|outstanding/i.test(c.title));

export const AION_TOPICS: AionTopic[] = [
  {
    id: "aion",
    match: [/\b(are you|r u) (an? )?(ai|bot|human|real|chatgpt|gpt|claude|robot)/, /\b(who|what) are you\b/, /\bwho (built|made|created) you\b/, /how do you work/, /\baion( lite)?\b/, /\byour (name|model)\b/],
    answer: () => ({
      text: "I'm Aion Lite, a small assistant that lives in this page. There's no language model behind me: I look answers up in the same data the site is built from. Nothing you type leaves your browser. The bigger Aion, a second brain for notes and projects, is something Varsha is still building.",
      links: [{ label: "The Aion project", to: "/work/aion" }],
    }),
  },
  {
    id: "hello",
    match: [/^(hi|hii+|hey|hello|namaste|yo|good (morning|afternoon|evening))\b[\s\w]{0,12}$/],
    answer: () => ({ text: "Hello! Ask me about Varsha's projects, skills, studies or internships." }),
  },
  {
    id: "help",
    match: [/^(help|help me|menu|start)$/, /\bwhat (can|should|could) (you|i) (do|ask|help|answer)\b/, /\bwhat do you know\b/, /\bhow can you help\b/],
    answer: () => ({
      text: "Ask me about anything on this site. For example:",
      list: ["A project by name, such as what was hard about LunaOps", "A tool, such as which projects use React", "Internships, studies, certificates or awards", "How to reach Varsha"],
    }),
  },
  { id: "thanks", match: [/^(thanks|thank you|thx|great|cool|nice|ok|okay|awesome|perfect|bye|goodbye)\b[\s\w]{0,14}$/], answer: () => ({ text: "Happy to help. Ask away if anything else comes up." }) },
  {
    id: "bmc",
    match: [
      /\bbmc\b/,
      /\bwhere (is|are|does|do) (varsha|they|you) (work|intern)(s|ing)?\b/,
      /\bhelix\b/,
      /\b(current|present) (job|role|internship|work|position|company|employer)/,
      /\b(work|do)(s|ing)? (right |just )?(now|currently|at present|at the moment|these days)\b/,
      /\b(currently|now) (work(ing)?|employed|interning)\b(?! on)/,
      /\b(is|are) (varsha|they|you) (working|employed)( anywhere)?$/,
      /\b(does|do) (varsha|they|you) have a job\b/,
    ],
    answer: () => ({ text: `${now.role} | ${now.organization}, ${now.period}. That's all the detail the portfolio gives about it so far.`, links: [{ label: "See the full path", to: "/about#path" }] }),
  },
  {
    id: "codeopdia",
    match: [/code ?op(e)?dia/, /web dev(elopment)? intern/],
    answer: () => ({ text: `${EXPERIENCE[1].role} at ${EXPERIENCE[1].organization}, ${EXPERIENCE[1].period}. ${EXPERIENCE[1].detail}`, links: [{ label: "See the certificate", to: "/about?certificate=codeopdia-intern#certificates" }] }),
  },
  {
    id: "academor",
    match: [/academor/, /\b(ai|artificial intelligence) intern/],
    answer: () => ({ text: `${EXPERIENCE[2].role} at ${EXPERIENCE[2].organization}, ${EXPERIENCE[2].period}. ${EXPERIENCE[2].detail}`, links: [{ label: "See the certificate", to: "/about?certificate=academor-intern#certificates" }] }),
  },
  {
    id: "source",
    match: [/\bsource( code)?\b/, /\brepos?(itory|itories)?\b/, /\bopen.?source\b/, /\b(see|show|read|view|find|look at|share)\b.*\bcode\b/],
    answer: () => ({
      text: `${projectsWith("GitHub").length} of the ${PROJECTS.length} projects have their source on GitHub, and each project page links to its own repository. Varsha's profile is ${SITE.github.replace("https://", "")}.`,
      links: [all, { label: "Contact", to: "/contact" }],
    }),
  },
  {
    id: "working",
    match: [/\bremote(ly)?\b/, /\bhybrid\b/, /\bon-?site\b/, /\bwork from (home|anywhere)\b/, /\bin.?office\b/],
    answer: () => ({ text: `${SITE.working}, going by the contact page. Varsha is based in ${SITE.location} (${SITE.timeZone}).`, links: [ask] }),
  },
  {
    id: "replies",
    match: [/\b(how (fast|soon|quick|quickly|long)|when)\b.*\b(reply|replies|respond|response|answer|hear back|write back)\b/, /\b(reply|response) time\b/],
    answer: () => ({ text: `${SITE.replies}, going by the contact page. Email works best: ${SITE.email}.`, links: [{ label: "Contact", to: "/contact" }] }),
  },
  {
    id: "lights",
    match: [/\b(lights?|torch|lamp|switch)\b.*\b(on|off|wall|find|hidden|work|do|for)\b/, /\bturn (on|off)\b.*\blights?\b/, /\bhidden\b/, /\beaster ?eggs?\b/, /\bdark (mode|theme)\b/],
    answer: () => ({ text: "Press the light switch on the homepage wall. The whole site goes dark and your pointer, or your finger, becomes a torch. Try it on the gold letters and the three signs.", links: [{ label: "To the wall", to: "/" }] }),
  },
  {
    id: "song",
    match: [/^(?!.*\bfavou?rite\b).*\b(play|make|record|the|this|your) (a |some )?(song|music|tune|sounds?|melody)\b/, /\bplay (this|the) (page|site|website)\b/, /\basleep\b/],
    answer: () => ({ text: "Press “Play this page” on the homepage or at the bottom of most pages. Then the headlines, frames, bulbs and blocks each play a note, and you can record a tune. Leave the site alone for 45 seconds and it falls asleep, humming your tune." }),
  },
  {
    id: "throw",
    match: [/\b(throw|toss|catch|juggle|bounce|pick) (you|aion|this|it)\b/, /\b(can|do) (you|we) play\b/, /\b(play|game|games)\b.*\b(you|here|this site)\b/, /\bwhat (else )?can you do\b/],
    answer: () => ({ text: "Besides answering questions about Varsha's work, I can be thrown. Close this chat, drag me and let go. Tap me before I land and I'll keep count, or aim me at a light switch." }),
  },
  {
    id: "outside",
    match: [/\b(outside|besides|apart from|other than|away from|beyond) (of )?(the )?(cod(e|ing)|work|class(es|room)?|college|studies|programming)\b/, /\bhobb(y|ies)\b/, /\b(free|spare) time\b/, /\bfor fun\b/, /\bevents?\b/, /\banimat(e|es|ion|ions|or)\b/, /\brender ?day\b/],
    answer: (q) => {
      const render = CERTIFICATES.find((c) => c.id === "render-day-1st")!;
      const first = `${render.title}, ${render.issuer}, ${render.time}. ${render.description}`;
      if (/animat|render/.test(q)) return { text: first, links: [{ label: "See the certificate", to: `/about?certificate=${render.id}#certificates` }] };
      return {
        text: `The site doesn't list hobbies, but it does say what Varsha does with people and events. Also: ${first}`,
        list: LEADERSHIP.map((l) => `${l.role}, ${l.organization}${l.period ? `, ${l.period}` : ""}`),
        links: [{ label: "More about this", to: "/about#path" }],
      };
    },
  },
  {
    id: "process",
    match: [/\bhow (does|do|would) (varsha|they|you) (usually )?(work|build|design|approach|start)\b(?! with\b)/, /\b(design|work|working|development) (process|style|approach)\b/, /\bworkflow\b/],
    answer: () => ({ text: "By understanding the problem, designing something that makes sense, and then refining the small details that make people want to keep using it.", links: [{ label: "About Varsha", to: "/about" }] }),
  },
  {
    id: "terms",
    match: [/\bnotice period\b/, /\bimmediate(ly)?\b/, /\brelocat/, /\b(start|joining) date\b/, /\bwhen can\b.*\b(start|join)\b/, /\bvisa\b/],
    answer: () => ({
      text: `Start dates, notice and relocating aren't covered on this site, so that's one to ask directly. What it does say: Varsha is based in ${SITE.location}, and is open to software opportunities.`,
      links: [ask],
      known: false,
    }),
  },
  {
    id: "why",
    match: [/\bwhy (should|would|do|hire|varsha)\b.*\b(hire|choose|pick|varsha|interview)\b/, /\bstrengths?\b/, /\bvarsha\b.*\b(stand out|different|unique|special|fit)\b/, /\b(better than|compared to) (the )?(other|others|another)\b/, /\b(sell|convince) me\b/, /\bselling points?\b/],
    answer: () => ({
      text: "I can't judge that for you, but this is what the site can show:",
      list: [
        `${live.length} projects live on the web: ${live.map((p) => p.name).join(", ")}`,
        `Both ends of an app: ${group("Frontend").split(", ").slice(0, 2).join(" and ")} in front, ${group("Backend and data").split(", ")[0]} and databases behind`,
        `Internships: ${EXPERIENCE.map((x) => `${x.role} | ${x.organization}`).join("; ")}`,
        `${degree.score} in ${degree.degree}`,
        ...wins.slice(0, 2).map((c) => `${c.title}, ${c.issuer}`),
      ],
      links: [all, { label: "Resume", to: "/resume" }],
    }),
  },
  {
    id: "weaknesses",
    match: [/\bweak(ness|nesses|est)?\b/, /\bbad at\b/, /\bneeds? to improve\b/],
    answer: () => ({ text: "The site doesn't list weaknesses. The closest thing is in the case studies, which say what was hard about each project.", links: [all, ask] }),
  },
  {
    id: "hire",
    match: [
      /\bhir(e|ing)\b/, /\bavailab/, /\bopen (to|for)\b/, /\bfreelanc/, /\bopportunit/, /\brecruit/, /\bfull ?-?time\b/, /\bpart ?-?time\b/,
      /\b(looking|searching|seeking) (for )?.*\b(work|jobs?|roles?|internships?|positions?|projects?)\b/,
      /\b(can|could|may|want to|like to|let's)\b.*\b(collaborat\w*|work with)\b/,
      /\b(roles?|jobs?|work|positions?)\b.*\blooking for\b/, /\bwork together\b/, /\bjoin (us|our|my)\b/, /\b(internship|job|role) (opening|offer)\b/,
      /\b(we|i|i've|we've)\b.*\b(have|got) an? (opening|position|role|job|offer|internship)\b/,
    ],
    answer: (q) => ({
      text: `${/^(is|are|would|will|can|could)\b/.test(q) ? "Yes. " : ""}Varsha is open to ${/\bintern/.test(q) ? "internships and other " : ""}software opportunities, collaborations and good conversations. The contact page is the quickest way to start one.${
        /\bfull ?-?time|\bpart ?-?time|\bavailab/.test(q) ? ` Two things to know: the degree is still under way, and the most recent role listed is ${now.role} | ${now.organization}, ${now.period}.` : ""
      }`,
      links: [{ label: "Contact", to: "/contact" }, { label: "Resume", to: "/resume" }],
    }),
  },
  {
    id: "hackathon",
    match: [/\bhack(athon|athons| ?fest)?\b/],
    answer: (q) => {
      const built = PROJECTS.filter((p) => /hackathon/i.test(p.team ?? ""));
      const prize = /\b(won|win|wins|winner|prizes?|awards?|place)\b/.test(q) ? " No hackathon prize is listed here." : "";
      return {
        text: `${built.map((p) => `${p.name}, ${inSentence(p.noun)}, was a hackathon project. ${quote(p.team!)}`).join(" ")}${prize}`,
        links: [...built.map(open), { label: "Competition certificates", to: "/about#certificates" }],
        project: built[0]?.slug,
      };
    },
  },
  {
    id: "led",
    match: [/\b(led|lead|leads|leading|managed|manager|management)\b/, /\bleader/, /\bvolunteer/, /\bclubs?\b/, /\brobohawk\b/, /\btedx?\b/, /\bextra ?-?curricular/, /\bcommunity\b/],
    answer: (q) => ({
      text: /\b(lea?d|manag)/.test(q) ? "The leadership on record is outside coursework, with Secretary of the Computer Club at the top:" : "Outside coursework:",
      list: LEADERSHIP.map((l) => `${l.role}, ${l.organization}${l.detail ? `. ${l.detail}` : ""}`),
      links: [{ label: "More about this", to: "/about#path" }],
    }),
  },
  {
    id: "solo",
    match: [/^(?!.*\bteams?\b).*\b(alone|solo|individual(ly)?|independent(ly)?|single-?handed(ly)?)\b/, /\b(by|on) (varsha|varsha's|their) (own|self)\b/, /\bby (themself|themselves|herself|himself)\b/],
    answer: () => ({
      text: `${solo.length} projects are marked as solo work. The ones with a teammate say so on their page.`,
      list: solo.map((p) => `${line(p)}. ${p.role}`),
      links: solo.map(open),
    }),
  },
  {
    id: "atharva",
    match: [/\batharva\b/, /\bdeshmukh\b/],
    answer: () => {
      const p = PROJECTS.find((x) => /Atharva/.test(x.team ?? ""))!;
      return { text: `Varsha's teammate on ${p.name}. ${quote(p.team!)}`, links: [open(p)], project: p.slug };
    },
  },
  {
    id: "team",
    match: [/\bteams?\b/, /\bteam ?-?(mates?|work|player)\b/, /\bcollaborat/, /\bwork(s|ed|ing)? with (other|others|people|someone|anyone)\b/, /\bgroup (projects?|work)\b/],
    answer: () => ({
      text: `${team.length} projects here were built with other people. Varsha's notes on who did what:`,
      list: team.map((p) => `${p.name}: ${p.team}`),
      links: team.slice(0, 3).map(open),
    }),
  },
  {
    id: "design-or-code",
    match: [/\bdesigner or\b/, /\bdeveloper or (a )?designer\b/],
    answer: () => ({
      text: "Both, in a way. Varsha is a software developer who also cares about product and UI/UX. These list design as part of the role:",
      list: PROJECTS.filter((p) => /design/i.test(p.role)).map((p) => `${p.name}: ${inSentence(p.role)}`),
      links: [{ label: "About Varsha", to: "/about" }, all],
    }),
  },
  {
    id: "design",
    match: [/\bui\b/, /\bux\b/, /(?<!\b(system|database|schema|api|software) )\bdesign(er|ing|s)?\b/, /\bfigma\b.*\bdesign/, /\bproduct (thinking|sense)\b/],
    answer: () => ({
      text: "Design is half the reason Varsha builds things. The habit is to start with who needs something and why, design an experience that makes sense, and keep refining small details. In Varsha's words: “Building is exciting. Making it feel right is my favorite part.” Screens get worked out in Figma first, and design was part of the role on these:",
      list: PROJECTS.filter((p) => /design/i.test(p.role)).map(line),
      links: [{ label: "About Varsha", to: "/about" }],
    }),
  },
  {
    id: "ai",
    match: [/\b(ai|genai|llms?|ml|nlp|chatbots?)\b/, /\bartificial intelligence\b/, /\bmachine learning\b/, /\bdeep learning\b/, /\blanguage models?\b/, /\bprompt engineering\b/],
    answer: (q) => ({
      text: /\b(ml|machine learning|deep learning|nlp)\b/.test(q)
        ? "Not that this site lists: no project here trains a model of its own. The closest things are:"
        : "Here's where AI comes up:",
      list: [
        ...PROJECTS.filter((p) => p.stack.some((t) => MODELS.test(t))).map((p) => `${line(p)}, with ${p.stack.filter((t) => MODELS.test(t)).join(" and ")}`),
        ...EXPERIENCE.filter((x) => /artificial intelligence/i.test(x.role)).map((x) => `${x.role} | ${x.organization}, ${x.period}`),
        `AI-assisted development with ${group("Design and AI").replace("Figma, ", "")}`,
      ],
      links: [all, skills],
    }),
  },
  {
    id: "next",
    match: [/\b(learn\w*|study\w*|pick\w* up|explor\w*)\b.*\b(next|now|currently|at the moment|these days)\b/, /\bcurrently (learning|studying|exploring) (?!at|in)/, /\b(want|wants|plan|plans|planning|trying|hoping) to learn\b/, /\b(is|are) (varsha|they) learning\b/, /\blearning next\b/],
    answer: () => ({ text: `${group("Learning next").replace(", ", " and ")} are next on Varsha's list to learn. No project here uses them yet.`, links: [skills] }),
  },
  {
    id: "cloud",
    match: [/\bcloud\b/, /\bdev ?-?ops\b/, /\bdeployments?\b/, /\bdeploy(s|ing)?\b/, /\bhosting\b/, /\binfrastructure\b/],
    answer: () => ({
      text: `Projects here ship with ${SKILL_GROUPS.find((g) => g.title === "Tools")!.items.filter((s) => /Docker|Vercel|Render|Pages/.test(s)).join(", ")}. The bigger cloud tools, ${group("Learning next").replace(", ", " and ")}, are still on the list to learn next.`,
      links: [skills],
    }),
  },
  {
    id: "testing",
    match: [/\b(unit |automated )?tests?\b(?! score)/, /\btesting\b/, /\bqa\b/, /\btdd\b/],
    answer: () => {
      const tested = PROJECTS.filter((p) => p.stack.some((t) => /test$/i.test(t)));
      return { text: "Automated tests are part of these projects:", list: tested.map((p) => `${p.name}: ${p.stack.filter((t) => /test$/i.test(t)).join(", ")}`), links: tested.map(open) };
    },
  },
  {
    id: "problem-solving",
    match: [/\bdsa\b/, /\bdata structures?\b/, /\balgorithms?\b/, /\bproblem.?solv/, /\bcompetitive programming\b/],
    answer: () => ({
      text: "There's no score or ranking for that here. The closest evidence is GreenGrid, which began as a personal system for logging every solved coding problem by topic, and a letter of recommendation from Academor that notes a proactive approach to learning and problem-solving.",
      links: [{ label: "Open GreenGrid", to: "/work/greengrid" }, { label: "The letter", to: "/about?certificate=lor-academor#certificates" }],
    }),
  },
  {
    id: "references",
    match: [/\breferences?\b/, /\breferees?\b/, /\brecommendations?\b/, /\brecommendation letter\b/, /\b(quick|fast) learner\b/],
    answer: () => ({
      text: "There's a letter of recommendation from Academor, written after the AI internship. It notes a proactive approach to learning and problem-solving.",
      links: [{ label: "See the letter", to: "/about?certificate=lor-academor#certificates" }],
    }),
  },
  {
    id: "elsewhere",
    match: [/\bwork(s|ed|ing)? (at|for) (?!a\b|an\b|the\b|any)[\w.& ]+$/],
    answer: (q) => {
      const where = q.match(/\bwork(?:s|ed|ing)? (?:at|for) (.+)$/)![1];
      return {
        text: `“${where}” isn't among the places listed here. These are:`,
        list: EXPERIENCE.map((x) => `${x.role} | ${x.organization}, ${x.period}`),
        links: [{ label: "See the full path", to: "/about#path" }],
      };
    },
  },
  {
    id: "experience",
    match: [/\bintern(s|ed|ship|ships)?\b/, /\bexperience\b(?! (with|in|of|using))/, /\b(work|job) history\b/, /\bwork(s|ed|ing)? (at|for)\b/, /\bcareer\b(?! goals?)/, /\bjobs?\b/, /\b(fresher|junior|senior|entry.?level)\b/, /\bcompan(y|ies)\b/, /\bwhere (did|has|have) (varsha|they|you) (work|intern)(ed)?\b/],
    answer: () => ({
      text: `${EXPERIENCE.length === 3 ? "Three" : EXPERIENCE.length} internships:`,
      list: EXPERIENCE.map((x) => `${x.role} | ${x.organization}, ${x.period}`),
      links: [{ label: "See the full path", to: "/about#path" }],
    }),
  },
  {
    id: "grades",
    match: [/\bcgpa\b/, /\bgpa\b/, /\bgrades?\b/, /\bmarks\b/, /\bpercentage\b/, /\bscores?\b/],
    answer: () => ({ text: "Here are the scores from each stage:", list: EDUCATION.map((e) => `${e.degree}: ${e.score}`), links: [{ label: "Education", to: "/about#path" }] }),
  },
  {
    id: "diploma",
    match: [/\bdiploma\b/, /polytechnic/, /y ?b ?patil/],
    answer: () => ({ text: `${diploma.degree} at ${diploma.institution}, ${diploma.period}, finished with ${diploma.score}.` }),
  },
  { id: "school", match: [/\b(which|what) school\b/, /\bschooling\b/, /\bssc\b/, /\bindira\b/, /\b(high|secondary) school\b/], answer: () => ({ text: `${school.degree} at ${school.institution}, ${school.period}, with ${school.score}.` }) },
  {
    id: "origin",
    match: [/\bwhy\b.*\b(engineering|coding|programming|computers?|software|developer|tech)\b/, /\bmotivat/, /\bhow did (varsha|they|you) (start|begin|get into)\b/],
    answer: () => ({ text: `It goes back to the diploma. In Varsha's words: “${diploma.note}”`, links: [{ label: "About Varsha", to: "/about" }] }),
  },
  {
    id: "how-long",
    match: [/\bhow (long|many years)\b.*\b(cod(e|ing)|program(ming)?|develop(er|ing)?|build(ing)?)\b/],
    answer: () => {
      const years = PROJECTS.map((p) => p.year).sort();
      return { text: `There's no number for that here. The diploma in computer engineering started in ${diploma.period.split(" ")[0]}, and the earliest project on the site is from ${years[0]}.`, links: [{ label: "See the full path", to: "/about#path" }] };
    },
  },
  {
    id: "graduation",
    match: [/\bgraduat/, /\b(which|what) (year|semester|sem)\b.*\b(varsha|they|studying|college|degree)\b/, /\bvarsha\b.*\bfinal year\b/, /\bfinish\w*\b.*\b(degree|college|studies)\b/, /\bpassing year\b/],
    answer: () => ({
      text: `${degree.degree} at ${degree.institution}, ${degree.period}, after a diploma that ran ${diploma.period}. The current year of study and a graduation date aren't given here.`,
      links: [{ label: "Education", to: "/about#path" }, ask],
    }),
  },
  {
    id: "education",
    match: [/\beducation\b/, /\bstud(y|ies|ying|ied|ent)\b/, /\bcollege\b/, /\buniversity\b/, /\bdegree\b/, /\bpccoe/, /\bengineering\b.*\b(where|which)\b/, /\bqualification/, /\bacademic/],
    answer: () => ({
      text: `Varsha has been studying ${degree.degree} at ${degree.institution} since ${degree.period.split(" ")[0]}, currently on ${degree.score}. Before that:`,
      list: [`${diploma.degree}, ${diploma.institution}, ${diploma.score}`, `${school.degree}, ${school.institution}, ${school.score}`],
      links: [{ label: "Education", to: "/about#path" }],
    }),
  },
  {
    id: "awards",
    match: [/\baward/, /\bachievement/, /\bprizes?\b/, /\bwon\b/, /\bwins?\b/, /\brank/, /\bcompetition/, /\brecogni[sz]/, /\btopper\b/],
    answer: (q) => ({ text: "These are the recognitions with a certificate behind them:", list: wins.filter((c) => c.time.includes(q.match(/\b20\d\d\b/)?.[0] ?? "")).map((c) => `${c.title}, ${c.issuer}`), links: [{ label: "Certificate gallery", to: "/about#certificates" }] }),
  },
  {
    id: "certificates",
    match: [/\bcertificat/, /\bcertified\b/, /\bcourses?\b/],
    answer: () => ({ text: `There are ${CERTIFICATES.length} certificates in the gallery, covering internships, competitions, recognition, academics, volunteering and courses.`, links: [{ label: "Certificate gallery", to: "/about#certificates" }] }),
  },
  {
    id: "full-stack",
    match: [/\bfull ?-?stack\b/, /\bfront ?-?end\b.*\bback ?-?end\b/, /\bback ?-?end\b.*\bfront ?-?end\b/],
    answer: () => ({
      text: `Both. On the interface side: ${group("Frontend")}. Behind it: ${group("Backend and data")}.`,
      links: [{ label: "Skills and projects", to: "/about#skills" }],
    }),
  },
  {
    id: "frontend",
    match: [/\bfront ?-?end\b/, /\binterface\b.*\bskill/],
    answer: () => ({ text: `On the interface side: ${group("Frontend")}.`, links: [{ label: "Skills and projects", to: "/about#skills" }] }),
  },
  {
    id: "databases",
    match: [/\bdatabases?\b/, /\bno ?-?sql\b/, /\bdbms\b/],
    answer: () => ({
      text: `${group("Backend and data").split(", ").filter((s) => /SQL/.test(s)).join(", ")}, plus Firebase and Supabase. There's also a MongoDB skill badge for CRUD operations.`,
      list: ["PostgreSQL", "Firebase", "Supabase", "SQLite"].map((s) => `${s}: ${projectsWith(s).map((p) => p.name).join(", ")}`),
      links: [skills],
    }),
  },
  { id: "backend", match: [/\bback ?-?end\b/, /\bserver ?side\b/], answer: () => ({ text: `Behind the interface: ${group("Backend and data")}.`, links: [{ label: "Skills and projects", to: "/about#skills" }] }) },
  {
    id: "strongest",
    match: [/^(?!.*\b(strongest|best|favou?rite|main|top)\s+(\w+\s+)?projects?\b).*\b(strongest|best|favou?rite|main|primary|preferred|go-?to|most used|most comfortable|top)\b.*\b(languages?|skills?|tools?|stack|framework|tech\w*)\b/, /\b(languages?|skills?|tools?|stack|framework)\b.*\b(best|strongest|the most|prefers?)\b/],
    answer: (q) => ({
      text: "The site doesn't rank them. Going by how many projects here each one went into, these lead:",
      list: SKILL_GROUPS.slice(0, /\blanguages?\b/.test(q) ? 1 : 3)
        .flatMap((g) => g.items)
        .filter((s) => s !== "SQL" && s !== "REST APIs")
        .map((s) => [s, projectsWith(s).length] as const)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([s, n]) => `${s}: ${n} project${n > 1 ? "s" : ""}`),
      links: [skills],
    }),
  },
  {
    id: "editor",
    match: [/\bides?\b/, /\b(code|text) editors?\b/, /\bwhich editor\b/],
    answer: () => ({ text: "VS Code, Android Studio for the Android apps, and Cursor.", links: [skills] }),
  },
  {
    id: "languages",
    match: [/\b(programming|coding) languages?\b/, /\bwhat languages?\b/, /\bwhich languages?\b/, /^languages?$/],
    answer: () => ({ text: `Programming languages: ${group("Languages")}.`, links: [{ label: "Skills and projects", to: "/about#skills" }] }),
  },
  {
    id: "skills",
    match: [/^(?!.*\b(strongest|best|favou?rite|main|top)\s+(\w+\s+)?projects?\b).*\b(skills?|tech(nolog(y|ies)|nical)?|tool(s|kit)?|stack)\b/],
    answer: () => ({ text: "The toolkit, grouped the way the site does it:", list: SKILL_GROUPS.map((g) => `${g.title}: ${g.items.join(", ")}`), links: [{ label: "See what each one built", to: "/about#skills" }] }),
  },
  {
    id: "interests",
    match: [/\binterest(s|ed)?\b/, /\bpassion/, /\benjoys?\b/, /\blikes? to\b/, /what kind of (software|work|things)/, /\bgoals?\b/],
    answer: () => ({ text: "Full-stack web development, Android apps, developer tools, and the product and UI/UX side of making software. The projects range from a coding tracker to a neighbourhood market to a lunar rover simulator.", links: [{ label: "All projects", to: "/work" }] }),
  },
  {
    id: "contact",
    match: [/\bcontact\b/, /\be-?mail\b/, /\breach\b/, /\blinkedin\b/, /\bgithub\b/, /\bget in touch\b/, /\bmessage (them|varsha)\b/, /\b(schedule|arrange|book|set up)\b/, /\binterview\b/, /\bcall (them|varsha)\b/, /\bmeet (them|varsha)\b/, /\btalk (to|with) (varsha|them)\b/, /\b(instagram|twitter|facebook|whatsapp|telegram|discord|blog|youtube|socials?|social media)\b/],
    answer: (q) => ({
      text: `${
        /\blinkedin\b/.test(q) ? `Varsha is on LinkedIn at ${SITE.linkedin.replace("https://www.", "")}. ` : /\bgithub\b/.test(q) ? `Varsha is on GitHub at ${SITE.github.replace("https://", "")}. ` : /\b(instagram|twitter|facebook|whatsapp|telegram|discord|blog|youtube)\b/.test(q) ? "That one isn't linked here. " : ""
      }Email works best: ${SITE.email}. GitHub${SITE.leetcode ? ", LeetCode" : ""} and LinkedIn are linked on the contact page.`, links: [{ label: "Contact", to: "/contact" }] }),
  },
  {
    id: "extension",
    match: [/\bextension\b/],
    answer: () => ({
      text: "GreenGrid has a Chrome extension, built by teammate Atharva Deshmukh. It notices accepted LeetCode solutions and saves them as commits. It isn't on the Chrome Web Store yet.",
      links: [{ label: "See the extension", to: "/work/greengrid#extension" }],
    }),
  },
  {
    id: "leetcode",
    match: [/\bleet ?code\b/],
    answer: () => ({
      text: `${SITE.leetcode ? "Yes, Varsha is on LeetCode." : "There's no LeetCode profile linked here yet."} GreenGrid is the related project: it turns solved problems into commits, and its extension does that straight from LeetCode.`,
      links: [...(SITE.leetcode ? [{ label: "LeetCode profile", to: SITE.leetcode }] : []), { label: "Open GreenGrid", to: "/work/greengrid" }],
    }),
  },
  {
    id: "saving",
    match: [/^(saved?|likes?|liked|hearts?|bookmarks?|favou?rites)$/, /\b(save|saved|saving|like|liked|heart|hearts|bookmark|favou?rites)\b.*\bprojects?\b/, /\bprojects?\b.*\b(saved?|liked|bookmark)/],
    answer: () => ({ text: "Tap the heart on any project and it's kept in this browser, so you can come back to all the ones you liked together.", links: [{ label: "Your saved projects", to: "/work?view=saved" }] }),
  },
  { id: "resume", match: [/\bresume\b/, /\br[eé]sum[eé]\b/, /\bcv\b/], answer: () => ({ text: "You can read it on the site or download the PDF.", links: [{ label: "Resume", to: "/resume" }] }) },
  { id: "location", match: [/\bwhere\b.*\b(live|lives|based|located|from)\b/, /\b(varsha|they) (live|lives|based|located|from|in)\b/, /\bvarsha\b.*\b(pune|india)\b/, /\blocation\b/, /\bcity\b/, /\bcountry\b/, /\btime ?zone\b/], answer: () => ({ text: `Varsha is based in ${SITE.location}. Time zone: ${SITE.timeZone}.` }) },
  {
    id: "site",
    match: [/\b(this|the|your) (web ?site|site|portfolio)\b/, /\bhave an? (portfolio|web ?site)\b/, /\bportfolio\b.*\b(built|made|work)/, /\bhow was this (built|made)\b/, /^who (made|built|created|designed|coded) this\b/],
    answer: () => ({ text: "This portfolio is built with React, TypeScript and Vite. Motion moves things, Three.js draws the letters on the homepage wall, the shelf on About and the brass stand on Work, and Matter.js makes the blocks on About fall. The switch on the homepage wall really turns the lights off.", links: [{ label: "Homepage", to: "/" }] }),
  },
  {
    id: "hard",
    match: [/\bchalleng/, /\b(hard|hardest|difficult|difficulties|toughest|struggl\w*|obstacles?|complex)\b/, /\bproblems?\b.*\b(face|faced|solved?)\b/],
    answer: () => ({
      text: "The site doesn't rank projects by difficulty, but every case study says what was hard. One from each of the projects to start with:",
      list: SELECTED_PROJECTS.map((p) => `${p.name}: ${inSentence(p.challenges[0])}`),
      links: [all],
    }),
  },
  {
    id: "lessons",
    match: [/\blessons?\b/, /\bwhat\b.*\b(learn|learned|learnt|taught)\b/, /\b(mistakes?|failures?|failed)\b/],
    answer: () => ({
      text: "A few of the lessons written down in the case studies:",
      list: PROJECTS.filter((p) => p.lessons.length).slice(0, 5).map((p) => `${p.name}: ${inSentence(p.lessons[0])}`),
      links: [all],
    }),
  },
  {
    id: "users",
    match: [/\b(users|downloads|customers|traffic)\b/],
    answer: () => ({ text: "There are no user or download numbers on this site.", links: [all, ask] }),
  },
  {
    id: "screens",
    match: [/\bscreen ?shots?\b/, /\bscreens\b/, /\b(pictures|images|photos) of\b.*\b(projects?|apps?|work)\b/],
    answer: () => {
      const shown = PROJECTS.filter((p) => p.gallery.length || p.compare);
      return { text: `${shown.length} of the ${PROJECTS.length} projects have screens on their page:`, list: shown.map(line), links: [all] };
    },
  },
  {
    id: "years",
    match: [/\b(first|earliest|oldest|latest|newest|recent|recently|last)\b.*\b(projects?|apps?|build|built|made|work)\b/, /\b(projects?|build|built|make|made|do|did)\b.*\b20\d\d\b/, /\b20\d\d\b.*\bprojects?\b/],
    answer: (q) => {
      const years = PROJECTS.map((p) => p.year).sort();
      const early = /\b(first|earliest|oldest)\b/.test(q);
      const year = q.match(/\b20\d\d\b/)?.[0] ?? (early ? years[0] : years[years.length - 1]);
      const from = PROJECTS.filter((p) => p.year === year);
      return {
        text: from.length ? `${early ? "The earliest here is from" : /20\d\d/.test(q) ? "From" : "The newest ones are all from"} ${year}. The site gives years, not exact dates.` : `No project here is from ${year}.`,
        list: from.map(line),
        links: from.length === 1 ? [open(from[0])] : [all],
      };
    },
  },
  {
    id: "best",
    match: [/\b(best|favou?rite|top|strongest|proudest|important|selected|main|featured|biggest|impressive|coolest|interesting|recommend)\b.*\b(projects?|work)/, /\bproject\b.*\b(proud|recommend)/, /where (should|do) i (start|begin)/, /\bprojects?\b.*\b(look at|see|open|try|start with|check out|read)\b.*\bfirst\b/],
    answer: (q) => ({
      text: /favou?rite|proud/.test(q) ? "The site doesn't name a single favourite. These are the ones Varsha suggests starting with:" : "These are the ones to start with:", 
      // Asked for what they are made of too, it answers both at once.
      list: SELECTED_PROJECTS.map((p) => `${p.name}: ${/\b(tech\w*|stack|tools?|languages?|built with)\b/.test(q) ? p.stack.slice(0, 4).join(", ") : inSentence(p.noun)}`), links: [{ label: "All projects", to: "/work" }] }),
  },
  {
    id: "web",
    match: [/\bweb ?-?(sites?|apps?|projects?|applications?|dev(elopment|eloper)?|work)\b/],
    answer: () => {
      const web = PROJECTS.filter((p) => p.platform === "Web");
      return { text: `${web.length} of the projects here are for the web:`, list: web.map(line), links: [all] };
    },
  },
  {
    id: "mobile",
    match: [/\b(mobile|phone|ios|iphone|cross.?platform) ?(apps?|projects?|development|developer)?\b/],
    answer: (q) => {
      const mobile = PROJECTS.filter((p) => /^Android$|Mobile/.test(p.platform));
      return {
        text: `${/\b(ios|iphone)\b/.test(q) ? "No iOS app is listed here. The" : "The"} mobile work is on Android, in Java, and one app in Flutter:`,
        list: mobile.map(line),
        links: mobile.map(open),
      };
    },
  },
  {
    id: "games",
    match: [/\bgam(e|es|ing)\b/],
    answer: () => ({ text: "There's no big game here, but there are things to play with: the whole site as an instrument, the letters on the homepage wall, which can be pulled off and thrown, the shelf and the blocks on About, the toy at the top of every project page, and the old television on the page for wrong addresses. You can throw me too. The closest project is LunaOps, a lunar rover you drive across 3D terrain in the browser, built with Three.js.", links: [{ label: "Open LunaOps", to: "/work/lunaops" }] }),
  },
  {
    id: "projects",
    match: [/\bprojects?\b/, /\bwhat\b.*\b(build|built|builds|made|make|makes)\b/, /\bapps?\b/, /\bwork\b/],
    answer: () => ({
      text: `Useful software, across web, Android and simulation. There are ${PROJECTS.length} projects here:`,
      list: PROJECTS.map((p) => `${p.name}: ${inSentence(p.noun)}`),
      links: [{ label: "See all projects", to: "/work" }],
    }),
  },
  {
    id: "identity",
    match: [/^(so )?(who|what)('?s| is| s)? (varsha|she|he|they)( jairam)?( do| does)?$/, /\babout (varsha( jairam)?|yourself|them)$/, /\bintroduc/, /\bwho is varsha( jairam)?$/, /\bwhat does varsha do( for a living)?$/, /^(varsha|jairam|varsha jairam|their|they|them)$/, /\b(background|bio|summary|elevator pitch)\b/],
    answer: () => ({
      text: `Varsha Jairam is a computer engineering student and software developer in ${SITE.location.split(",")[0]} who cares as much about how a product feels as how it works. Varsha builds web apps, Android apps and tools for other developers.`,
      links: [{ label: "About Varsha", to: "/about" }, { label: "Projects", to: "/work" }],
    }),
  },
];
