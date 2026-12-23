import { CERTIFICATES, PROJECTS, SKILL_GROUPS, projectsUsing } from "../data/portfolio";
import { inSentence } from "./text";

export interface SearchHit {
  id: string;
  kind: "Page" | "Project" | "Certificate" | "Skill";
  title: string;
  meta: string;
  to: string;
}

const PAGES: Array<[string, string, string]> = [
  ["Work", `All ${PROJECTS.length} projects in the spiral gallery`, "/work"],
  ["About", "Story, skills, education and experience", "/about"],
  ["Certificates", `${CERTIFICATES.length} certificates in the gallery`, "/about#certificates"],
  ["Resume", "Preview and download the PDF", "/resume"],
  ["Contact", "Write to Varsha", "/contact"],
];

const has = (q: string, ...parts: string[]) => parts.some((p) => p.toLowerCase().includes(q));

/** Title matches first, then everything else. */
export function searchPortfolio(query: string, limit = 9): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: SearchHit[] = [
    ...PROJECTS.filter((p) => has(q, p.name, p.noun, p.category, p.description, p.platform, ...p.stack)).map((p) => ({
      id: `p-${p.slug}`,
      kind: "Project" as const,
      title: p.name,
      meta: `${p.noun}, ${inSentence(p.status)}`,
      to: `/work/${p.slug}`,
    })),
    ...PAGES.filter(([title, meta]) => has(q, title, meta)).map(([title, meta, to]) => ({
      id: `g-${title}`,
      kind: "Page" as const,
      title,
      meta,
      to,
    })),
    ...SKILL_GROUPS.flatMap((g) => g.items)
      .filter((s) => has(q, s))
      .map((s) => {
        const n = projectsUsing(s).length;
        return {
          id: `s-${s}`,
          kind: "Skill" as const,
          title: s,
          meta: n ? `Used in ${n} project${n > 1 ? "s" : ""}` : "In the toolkit",
          to: `/about?skill=${encodeURIComponent(s)}#skills`,
        };
      }),
    ...CERTIFICATES.filter((c) => has(q, c.title, c.issuer, c.category)).map((c) => ({
      id: `c-${c.id}`,
      kind: "Certificate" as const,
      title: c.title,
      meta: `${c.issuer}, ${c.time}`,
      to: `/about?certificate=${c.id}#certificates`,
    })),
  ];
  const rank = (h: SearchHit) => {
    const t = h.title.toLowerCase();
    return t === q ? 0 : t.startsWith(q) ? 1 : t.includes(q) ? 2 : 3;
  };
  return hits
    .map((h, i) => [h, rank(h) * 100 + i] as const)
    .sort((a, b) => a[1] - b[1])
    .slice(0, limit)
    .map(([h]) => h);
}
