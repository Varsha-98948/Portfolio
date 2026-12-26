/** Name matching shared by the search panel and Aion Lite. */
import { PROJECTS, SKILL_GROUPS, projectsUsing, type Project } from "../../data/portfolio";

/** Other names a project goes by: a working title, a repository spelling, what it is. */
export const NICKNAMES: Record<string, string> = { reroute: "pravaaha", nivara: "nivaara", bravia: "braviaboost", television: "braviaboost", tv: "braviaboost", rover: "lunaops", cleanyourtv: "braviaboost" };

/** Other ways people write a tool's name. */
export const TOOL_WORDS: Record<string, string> = {
  js: "JavaScript", ts: "TypeScript", nextjs: "Next.js", "next js": "Next.js", postgres: "PostgreSQL", tailwind: "Tailwind CSS", "spring boot": "Spring Boot",
  spring: "Spring Boot", springboot: "Spring Boot", threejs: "Three.js", "three js": "Three.js", android: "Android (Java and XML)", node: "Node.js", nodejs: "Node.js",
  "node js": "Node.js", reactjs: "React", "react.js": "React", "react js": "React", html5: "HTML", css3: "CSS", cpp: "C++", "rest api": "REST APIs", "restful apis": "REST APIs",
  apis: "REST APIs", vscode: "VS Code", "vs code": "VS Code", k8s: "Kubernetes", "amazon web services": "AWS",
};

/** Real words that sit one slip away from a project's name. */
const NOT_A_SLIP = new Set(["mediocre"]);

/** Edit distance, with swapped neighbours as one step, stopping early once it's clearly too far. */
export function distance(a: string, b: string, max: number) {
  if (NOT_A_SLIP.has(a)) return max + 1;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row;
    row = next;
  }
  return row[b.length];
}

/** A likely misspelling: the same first letter, and close enough for its length. */
export function misspelt(typed: string, word: string) {
  if (typed.length < 5 || typed[0] !== word[0]) return false;
  const max = typed.length > 8 ? 2 : 1;
  return distance(typed, word, max) <= max;
}

/** Tools Varsha hasn't learned yet, so nothing should answer "yes" for them. */
export const LEARNING_NEXT = SKILL_GROUPS.find((g) => g.title === "Learning next")!.items;

/** The parts of a project's stack that bring in a language model. */
export const MODELS = /OpenRouter|OpenAI|Ollama|Sentence Transformers/;

/** GitHub holds the source of nearly everything, which a project's stack doesn't say. */
export const projectsWith = (tool: string): Project[] => (tool === "GitHub" ? PROJECTS.filter((p) => p.githubUrl) : projectsUsing(tool));
