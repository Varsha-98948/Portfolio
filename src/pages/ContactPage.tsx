import { useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Code2, Github, Linkedin } from "lucide-react";
import { CheckmarkDraw } from "../components/motion/CheckmarkDraw";
import { CopyButton } from "../components/motion/CopyButton";
import { FloatingField } from "../components/motion/FloatingField";
import { VenomButton } from "../components/motion/VenomButton";
import { SITE } from "../data/portfolio";
import { useTitle } from "../hooks/useTitle";

const LIMIT = 1200;

/** The browser accepts spaces and "a@b", so those are caught here, in the browser's own message bubble. */
const MISSING: Record<string, string> = { name: "Please add your name", email: "Please add an email I can reply to", subject: "Please add a subject", message: "Please write a message" };

export function ContactPage() {
  useTitle("Contact");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  // Other pages can suggest a subject, such as the one for finding everything on the wall.
  const suggested = (useLocation().state as { subject?: string } | null)?.subject ?? "";
  const [subject, setSubject] = useState(suggested);
  const [message, setMessage] = useState("");
  const [drafted, setDrafted] = useState(false);

  const body = `${message.trim()}\n\n${name.trim()}\n${email.trim()}`;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    for (const [key, say] of Object.entries(MISSING)) {
      const field = e.currentTarget.elements.namedItem(key) as HTMLInputElement;
      const value = field.value.trim();
      if (value && (key !== "email" || /@[^@\s]+\.[^@\s.]{2,}$/.test(value))) continue;
      field.setCustomValidity(say);
      field.reportValidity();
      return;
    }
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(body)}`;
    setDrafted(true);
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

        <form
          onSubmit={submit}
          onInput={(e) => (e.target as HTMLInputElement).setCustomValidity("")}
          aria-label="Write an email"
          className="contact-form"
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") e.currentTarget.requestSubmit();
          }}
        >
          <div className="contact-two">
            <FloatingField label="Your name" name="name" autoComplete="name" required value={name} onChange={setName} />
            <FloatingField label="Your email" name="email" type="email" autoComplete="email" required value={email} onChange={setEmail} />
          </div>
          <FloatingField label="Subject" name="subject" required value={subject} onChange={setSubject} />
          <FloatingField label="Message" name="message" multiline rows={5} maxLength={LIMIT} required value={message} onChange={setMessage} />
          <p className="contact-count" aria-hidden="true">
            {message.length > LIMIT * 0.7 ? `${LIMIT - message.length} characters left` : ""}
          </p>
          <VenomButton type="submit">
            Open the draft in email <ArrowRight size={18} className="nudge" aria-hidden="true" />
          </VenomButton>
          <div className="contact-after" role="status">
            {drafted ? (
              <>
                <CheckmarkDraw size={26} />
                <p>
                  Your email app should be open with this draft, ready to send. If nothing happened, copy the message and
                  email it to me instead.
                </p>
                <CopyButton text={`Subject: ${subject}\n\n${body}`} label="Copy the message" className="btn btn-line btn-sm" />
              </>
            ) : (
              <p>This opens a draft in your own email app. Nothing is sent or stored from this page.</p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
