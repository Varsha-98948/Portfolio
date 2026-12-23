import { useEffect } from "react";
import { SITE } from "../data/portfolio";

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE.name}` : `${SITE.name}, software developer`;
  }, [title]);
}
