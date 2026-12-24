import type { ExperienceItem } from "../data/portfolio";

/** "Role | Place". When it wraps, the bar stays with the role and the place moves down whole. */
export function RoleAt({ item }: { item: Pick<ExperienceItem, "role" | "organization"> }) {
  const words = item.role.split(" ");
  const last = words.pop();
  return (
    <>
      {words.length > 0 && `${words.join(" ")} `}
      <span className="keep">{last} |</span> <span className="keep">{item.organization}</span>
    </>
  );
}
