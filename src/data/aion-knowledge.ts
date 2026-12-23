/**
 * What Aion Lite knows beyond the structured data.
 *
 * Projects, skills, education, experience and certificates are read straight
 * from the other files in this folder, so updating those updates Aion Lite.
 * Add a topic here when a question needs an answer written in plain words.
 * Topics are checked from top to bottom; the first match wins.
 */
import type { AionReply } from "../lib/aion/types";
import { CERTIFICATES, EDUCATION, EXPERIENCE, LEADERSHIP, PROJECTS, SELECTED_PROJECTS, SITE, SKILL_GROUPS } from "./portfolio";
import { inSentence } from "../lib/text";

export interface AionTopic {
  id: string;
  match: RegExp[];
  answer: () => Omit<AionReply, "known">;
}

export const AION_STARTERS = [
  "What does Varsha build?",
  "Which projects are live?",
  "What makes BraviaBoost different?",
  "Where has Varsha interned?",
];

export const AION_FALLBACK: Omit<AionReply, "known"> = {
  text: "I don't know that one. I only answer from what's in this portfolio, and I'd rather say so than guess. Varsha can tell you directly.",
  links: [{ label: "Ask Varsha", to: "/contact" }],
};

const group = (title: string) => SKILL_GROUPS.find((g) => g.title === title)!.items.join(", ");
const [now] = EXPERIENCE;
const [degree, diploma, school] = EDUCATION;
const wins = CERTIFICATES.filter((c) => /first place|rank|percentile|outstanding/i.test(c.title));

export const AION_TOPICS: AionTopic[] = [
  {
    id: "aion",
    match: [/\b(are you|r u) (an? )?(ai|bot|human|real|chatgpt|gpt|claude|robot)/, /\b(who|what) are you\b/, /how do you work/, /\baion( lite)?\b/, /\byour (name|model)\b/],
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
  { id: "thanks", match: [/^(thanks|thank you|thx|great|cool|nice|ok|okay|awesome|perfect)\b[\s\w]{0,14}$/], answer: () => ({ text: "Happy to help. Ask away if anything else comes up." }) },
  {
    id: "bmc",
    match: [/\bbmc\b/, /\bhelix\b/, /current (job|role|internship|work)/, /(where|what).*(work|do)(ing)? (now|currently)/],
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
    id: "experience",
    match: [/\bintern(s|ed|ship|ships)?\b/, /\bexperience\b(?! (with|in|of|using))/, /\b(work|job) history\b/, /\bwork(s|ed|ing)? (at|for)\b/, /\bcareer\b/],
    answer: () => ({
      text: "Three internships so far:",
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
  { id: "school", match: [/\bssc\b/, /\bindira\b/, /\b(high|secondary) school\b/], answer: () => ({ text: `${school.degree} at ${school.institution}, ${school.period}, with ${school.score}.` }) },
  {
    id: "education",
    match: [/\beducation\b/, /\bstud(y|ies|ying|ied|ent)\b/, /\bcollege\b/, /\buniversity\b/, /\bdegree\b/, /\bpccoe/, /\bengineering\b.*\b(where|which)\b/, /\bqualification/, /\b(which|what) (year|semester|sem)\b/, /\bacademic/],
    answer: () => ({
      text: `Varsha is studying ${degree.degree} at ${degree.institution}, currently on ${degree.score}. Before that:`,
      list: [`${diploma.degree}, ${diploma.institution}, ${diploma.score}`, `${school.degree}, ${school.institution}, ${school.score}`],
      links: [{ label: "Education", to: "/about#path" }],
    }),
  },
  {
    id: "awards",
    match: [/\baward/, /\bachievement/, /\bprizes?\b/, /\bwon\b/, /\bwins?\b/, /\brank/, /\bcompetition/, /\bhackathon/],
    answer: () => ({ text: "These are the recognitions with a certificate behind them:", list: wins.map((c) => `${c.title}, ${c.issuer}`), links: [{ label: "Certificate gallery", to: "/about#certificates" }] }),
  },
  {
    id: "certificates",
    match: [/\bcertificat/, /\bcertified\b/, /\bcourses?\b/],
    answer: () => ({ text: `There are ${CERTIFICATES.length} certificates in the gallery, covering internships, competitions, recognition, academics, volunteering and courses.`, links: [{ label: "Certificate gallery", to: "/about#certificates" }] }),
  },
  {
    id: "leadership",
    match: [/\bleader/, /\bvolunteer/, /\bclub\b/, /\btedx?\b/, /\bextracurricular/, /\bcommunity\b/],
    answer: () => ({ text: "Outside coursework:", list: LEADERSHIP.map((l) => `${l.role}, ${l.organization}`), links: [{ label: "More about this", to: "/about#path" }] }),
  },
  {
    id: "full-stack",
    match: [/\bfull ?-?stack\b/, /\bfront ?-?end\b.*\bback ?-?end\b/, /\bback ?-?end\b.*\bfront ?-?end\b/],
    answer: () => ({
      text: `Both. On the interface side: ${group("Interface")}. Behind it: ${group("Behind it")}.`,
      links: [{ label: "Skills and projects", to: "/about#skills" }],
    }),
  },
  {
    id: "frontend",
    match: [/\bfront ?-?end\b/, /\binterface\b.*\bskill/],
    answer: () => ({ text: `On the interface side: ${group("Interface")}.`, links: [{ label: "Skills and projects", to: "/about#skills" }] }),
  },
  { id: "backend", match: [/\bback ?-?end\b/, /\bdatabases?\b/, /\bserver ?side\b/], answer: () => ({ text: `Behind the interface: ${group("Behind it")}.`, links: [{ label: "Skills and projects", to: "/about#skills" }] }) },
  {
    id: "languages",
    match: [/\b(programming|coding) languages?\b/, /\bwhat languages?\b/, /\bwhich languages?\b/, /^languages?$/],
    answer: () => ({ text: `Programming languages: ${group("Languages")}.`, links: [{ label: "Skills and projects", to: "/about#skills" }] }),
  },
  {
    id: "skills",
    match: [/\bskills?\b/, /\btech(nolog(y|ies)|nical)? ?(stack|skills?)?\b/, /\btool(s|kit)?\b/, /\bstack\b/],
    answer: () => ({ text: "The toolkit, grouped the way the site does it:", list: SKILL_GROUPS.map((g) => `${g.title}: ${g.items.join(", ")}`), links: [{ label: "See what each one built", to: "/about#skills" }] }),
  },
  {
    id: "design",
    match: [/\bui\b/, /\bux\b/, /\bdesign(er|ing|s)?\b/, /\bproduct (thinking|sense)\b/],
    answer: () => ({
      text: "Design is half the reason Varsha builds things. The habit is to start with who needs something and why, design an experience that makes sense, and keep refining small details. In Varsha's words: “Building is exciting. Making it feel right is my favorite part.”",
      links: [{ label: "The story", to: "/about#story" }],
    }),
  },
  {
    id: "interests",
    match: [/\binterest(s|ed)?\b/, /\bpassion/, /\benjoys?\b/, /\blikes? to\b/, /what kind of (software|work|things)/, /\bgoals?\b/],
    answer: () => ({ text: "Full-stack web development, Android apps, developer tools, and the product and UI/UX side of making software. The projects range from a coding tracker to a lunar rover simulator to tuning an actual television.", links: [{ label: "All projects", to: "/work" }] }),
  },
  {
    id: "hire",
    match: [/\bhir(e|ing)\b/, /\bavailab/, /\bopen to\b/, /\bfreelance/, /\bopportunit/, /\bcollaborat/, /\brecruit/],
    answer: () => ({ text: "Varsha is open to software opportunities, collaborations and good conversations. The contact page is the quickest way to start one.", links: [{ label: "Contact", to: "/contact" }, { label: "Resume", to: "/resume" }] }),
  },
  {
    id: "contact",
    match: [/\bcontact\b/, /\be-?mail\b/, /\breach\b/, /\blinkedin\b/, /\bgithub\b/, /\bget in touch\b/, /\bmessage (her|him|them|varsha)\b/, /\btalk to varsha\b/],
    answer: () => ({ text: `Email works best: ${SITE.email}. GitHub and LinkedIn are linked on the contact page.`, links: [{ label: "Contact", to: "/contact" }] }),
  },
  { id: "resume", match: [/\bresume\b/, /\br[eé]sum[eé]\b/, /\bcv\b/], answer: () => ({ text: "You can read it on the site or download the PDF.", links: [{ label: "Resume", to: "/resume" }] }) },
  { id: "location", match: [/\bwhere\b.*\b(live|lives|based|located|from)\b/, /\bvarsha (live|based|located)\b/, /\blocation\b/, /\bcity\b/, /\bcountry\b/, /\btime ?zone\b/], answer: () => ({ text: `Varsha is based in ${SITE.location}.` }) },
  {
    id: "site",
    match: [/\b(this|the|your) (web ?site|site|portfolio)\b/, /\bportfolio\b.*\b(built|made|work)/, /\bhow was this (built|made)\b/],
    answer: () => ({ text: "This portfolio is built with React, TypeScript and Vite, with Motion for the interaction. The colours come from the sweater in Varsha's photo, and every project is written in its own lettering.", links: [{ label: "Homepage", to: "/" }] }),
  },
  {
    id: "best",
    match: [/\b(best|favou?rite|top|strongest|proudest|important|selected|main|featured)\b.*\b(project|work)/, /\bproject\b.*\bproud/, /where should i start/],
    answer: () => ({ text: "These are the ones Varsha puts forward:", list: SELECTED_PROJECTS.map((p) => `${p.name}: ${inSentence(p.noun)}`), links: [{ label: "Selected projects", to: "/work?view=selected" }] }),
  },
  {
    id: "projects",
    match: [/\bprojects?\b/, /\bwhat\b.*\b(build|built|builds|made|make|makes)\b/, /\bapps?\b/, /\bwork\b/],
    answer: () => ({
      text: `Useful software, across web, Android, simulation and even a television. There are ${PROJECTS.length} projects here:`,
      list: PROJECTS.map((p) => `${p.name}: ${inSentence(p.noun)}`),
      links: [{ label: "Open the spiral", to: "/work" }],
    }),
  },
  {
    id: "identity",
    match: [/^(so )?(who|what)('?s| is| s)? (varsha|she|he|they)( jairam)?( do| does)?$/, /\babout (varsha|yourself|her|him|them)\b/, /\bintroduc/, /\bwho is varsha\b/, /\bwhat does varsha do\b/, /\b(background|bio|summary)\b/],
    answer: () => ({
      text: `Varsha Jairam is a computer engineering student and software developer in ${SITE.location.split(",")[0]} who cares as much about how a product feels as how it works. Varsha builds web apps, Android apps and the odd thing that runs on a television.`,
      links: [{ label: "About Varsha", to: "/about" }, { label: "Projects", to: "/work" }],
    }),
  },
];
