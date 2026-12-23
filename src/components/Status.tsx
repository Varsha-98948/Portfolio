import type { Project } from "../data/portfolio";

/** A dot: full when it runs, half when it's being built, empty when it's finished or archived. */
export function Status({ project }: { project: Project }) {
  return (
    <span className="status" data-kind={project.statusKind ?? "complete"}>
      <i aria-hidden="true" />
      {project.status}
    </span>
  );
}
