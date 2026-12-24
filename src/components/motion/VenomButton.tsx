import { useRef, type PointerEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";

interface VenomButtonProps {
  children: ReactNode;
  to?: string;
  /** Passed along with `to`, such as where to go back to. */
  state?: unknown;
  href?: string;
  external?: boolean;
  onClick?: () => void;
  className?: string;
  /** For when the visible words are not the whole name. */
  label?: string;
  type?: "button" | "submit";
}

/** The primary action. Colour spreads from where the pointer lands. */
export function VenomButton({ children, to, state, href, external, onClick, className = "", label, type = "button" }: VenomButtonProps) {
  const drop = useRef<HTMLSpanElement>(null);
  const aim = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    drop.current?.style.setProperty("--x", `${e.clientX - r.left}px`);
    drop.current?.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  const shared = {
    className: `btn btn-solid ${className}`,
    onPointerEnter: aim,
    onPointerLeave: aim,
    onClick,
    "aria-label": label,
  };
  const inner = (
    <>
      <span ref={drop} className="drop-fill" aria-hidden="true" />
      {children}
    </>
  );
  if (to) return <Link to={to} state={state} {...shared}>{inner}</Link>;
  if (href)
    return (
      <a href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})} {...shared}>
        {inner}
      </a>
    );
  return <button type={type} {...shared}>{inner}</button>;
}
