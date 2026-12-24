import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Code2, Github, Linkedin } from "lucide-react";
import { AionFace } from "../components/aion/AionFace";
import { CopyButton } from "../components/motion/CopyButton";
import { FloatingField } from "../components/motion/FloatingField";
import { VenomButton } from "../components/motion/VenomButton";
import { SITE } from "../data/portfolio";
import { useReducedMotionPref } from "../hooks/useCapabilities";
import { useTitle } from "../hooks/useTitle";
import { flyAway, printSheet } from "../lib/paperPlane";

const LIMIT = 1200;

/** The browser accepts spaces and "a@b", so those are caught here, in the browser's own message bubble. */
const MISSING: Record<string, string> = { name: "Please add your name", email: "Please add an email I can reply to", subject: "Please add a subject", message: "Please write a message" };

const REPLIES_TO = /@[^@\s]+\.[^@\s.]{2,}$/;

/** Aion, on a stamp. It is cancelled as soon as there is an address to answer to. */
function Stamp({ used }: { used: boolean }) {
  const today = new Date();
  return (
    <div className={`stamp ${used ? "is-used" : ""}`} aria-hidden="true">
      <span data-stamp>
        <AionFace size={56} />
      </span>
      <svg viewBox="0 0 150 90">
        <path id="postmark-ring" d="M45 75.5a30.5 30.5 0 1 1 .1 0" fill="none" stroke="none" />
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="45" cy="45" r="42" />
          <circle cx="45" cy="45" r="26" />
          <path d="M88 24q8-6 16 0t16 0 16 0 12-1M90 38q8-6 16 0t16 0 16 0 10-1M90 52q8-6 16 0t16 0 16 0 10-1M88 66q8-6 16 0t16 0 16 0 12-1" />
        </g>
        <text className="stamp-ring">
          <textPath href="#postmark-ring" textLength="186">
            BY EMAIL • BY EMAIL •
          </textPath>
        </text>
        <text x="45" y="43" textAnchor="middle" className="stamp-day">
          {today.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
        </text>
        <text x="45" y="57" textAnchor="middle" className="stamp-day">
          {today.getFullYear()}
        </text>
      </svg>
    </div>
  );
}

/**
 * A sheet of paper on a desk. The draft opens in the visitor's own email app at once,
 * and here the sheet folds itself into a plane and leaves.
 */
export function ContactPage() {
  useTitle("Contact");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  // Other pages can suggest a subject, such as the one for finding everything on the wall.
  const suggested = (useLocation().state as { subject?: string } | null)?.subject ?? "";
  const [subject, setSubject] = useState(suggested);
  const [message, setMessage] = useState("");
  const [drafted, setDrafted] = useState(false);
  /** The plane is still in the way of what is written under it. */
  const [folding, setFolding] = useState(false);
  /** A new sheet has been asked for. */
  const [again, setAgain] = useState(false);
  const still = useReducedMotionPref();
  const sky = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<HTMLFormElement>(null);
  const after = useRef<HTMLDivElement>(null);
  const stop = useRef(() => {});
  useEffect(() => () => stop.current(), []);

  // The button that was pressed has left with the sheet.
  useEffect(() => {
    if (drafted) after.current?.focus({ preventScroll: true });
    else if (again) (sheet.current?.elements.namedItem("subject") as HTMLElement | null)?.focus({ preventScroll: true });
  }, [drafted, again]);

  const body = `${message.trim()}\n\n${name.trim()}\n${email.trim()}`;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    for (const [key, say] of Object.entries(MISSING)) {
      const field = e.currentTarget.elements.namedItem(key) as HTMLInputElement;
      const value = field.value.trim();
      if (value && (key !== "email" || REPLIES_TO.test(value))) continue;
      field.setCustomValidity(say);
      field.reportValidity();
      return;
    }
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(body)}`;
    setDrafted(true);
    if (still) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const paper = getComputedStyle(e.currentTarget).getPropertyValue("--paper").split(",").map(Number) as [number, number, number];
    setFolding(true);
    stop.current();
    stop.current = flyAway({
      canvas: sky.current!,
      print: printSheet(e.currentTarget),
      sheet: { left, top, width, height },
      paper,
      onLeave: () => setFolding(false),
      onGone: () => stop.current(),
    });
  };

  const another = () => {
    stop.current();
    setSubject("");
    setMessage("");
    setDrafted(false);
    setAgain(true);
  };

  return (
    <div className="contact">
      <div className="wrap contact-grid">
        <header>
          <h1>
            Let's start a <em>conversation.</em>
          </h1>
          <p className="lead">
            I'm looking for places where I can learn, contribute and build software that matters to somebody.
          </p>
          <div className="contact-mail">
            <a href={`mailto:${SITE.email}`} className="sweep">
              {SITE.email}
            </a>
            <CopyButton text={SITE.email} label="Copy" className="btn btn-line btn-sm" />
          </div>
          <ul>
            <li>
              <a href={SITE.github} target="_blank" rel="noreferrer" className="link">
                <Github size={18} aria-hidden="true" />
                <span className="sweep">GitHub</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </li>
            <li>
              <a href={SITE.linkedin} target="_blank" rel="noreferrer" className="link">
                <Linkedin size={18} aria-hidden="true" />
                <span className="sweep">LinkedIn</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </li>
            {SITE.leetcode && (
              <li>
                <a href={SITE.leetcode} target="_blank" rel="noreferrer" className="link">
                  <Code2 size={18} aria-hidden="true" />
                  <span className="sweep">LeetCode</span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              </li>
            )}
          </ul>
          <dl className="contact-facts">
            <div>
              <dt>Based in</dt>
              <dd>{SITE.location}</dd>
            </div>
            <div>
              <dt>Time zone</dt>
              <dd>{SITE.timeZone}</dd>
            </div>
            <div>
              <dt>Working</dt>
              <dd>{SITE.working}</dd>
            </div>
            <div>
              <dt>I reply</dt>
              <dd>{SITE.replies}</dd>
            </div>
          </dl>
        </header>

        <div className="contact-mat">
          <form
            ref={sheet}
            onSubmit={submit}
            onInput={(e) => (e.target as HTMLInputElement).setCustomValidity("")}
            aria-label="Write an email"
            className={`contact-form ${drafted ? "is-gone" : again ? "is-new" : ""}`}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") e.currentTarget.requestSubmit();
            }}
          >
            <div className="contact-top" aria-hidden="true">
              <p>
                <span data-print="">To</span>
                <b data-print="">{SITE.name}</b>
              </p>
              <p>
                <span data-print="">From</span>
                <b data-print="" className={name.trim() ? "is-named" : ""}>
                  {name.trim() || "you"}
                </b>
              </p>
              <Stamp used={REPLIES_TO.test(email.trim())} />
            </div>
            <div className="contact-two">
              <FloatingField label="Your name" name="name" autoComplete="name" required value={name} onChange={setName} />
              <FloatingField label="Your email" name="email" type="email" autoComplete="email" required value={email} onChange={setEmail} />
            </div>
            <FloatingField label="Subject" name="subject" required value={subject} onChange={setSubject} />
            <FloatingField label="Message" name="message" multiline rows={5} maxLength={LIMIT} required value={message} onChange={setMessage} />
            <p className="contact-count" aria-hidden="true">
              {message.length > LIMIT * 0.7 ? `${LIMIT - message.length} characters left` : ""}
            </p>
            <div className="contact-send">
              <VenomButton type="submit">
                Open the draft in email <ArrowRight size={18} className="nudge" aria-hidden="true" />
              </VenomButton>
              <p>This opens a draft in your own email app. Nothing is sent or stored from this page.</p>
            </div>
          </form>
          <div ref={after} className={`contact-after ${drafted ? "is-on" : ""} ${folding ? "is-under" : ""}`} role="status" tabIndex={-1}>
            {drafted && (
              <div>
                <h2>There it goes.</h2>
                <p>
                  Your email app should be open with this draft, ready to send. If nothing happened, copy the message and
                  email it to me instead.
                </p>
                <CopyButton text={`Subject: ${subject}\n\n${body}`} label="Copy the message" className="btn btn-line btn-sm" />
                <button type="button" className="btn btn-line btn-sm" onClick={another}>
                  Write another
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <canvas ref={sky} className="contact-sky" width={0} height={0} aria-hidden="true" />
    </div>
  );
}
