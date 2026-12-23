import { useState, type FormEvent } from "react";
import { ArrowRight, ArrowUpRight, Github, Linkedin, Mail } from "lucide-react";
import { AionFace } from "../components/aion/AionFace";
import { Penned } from "../components/Pen";
import { CheckmarkDraw } from "../components/motion/CheckmarkDraw";
import { CopyButton } from "../components/motion/CopyButton";
import { FloatingField } from "../components/motion/FloatingField";
import { VenomButton } from "../components/motion/VenomButton";
import { SITE } from "../data/portfolio";
import { openAion } from "../lib/aion/events";
import { useTitle } from "../hooks/useTitle";

const LIMIT = 1200;

export function ContactPage() {
  useTitle("Contact");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [drafted, setDrafted] = useState(false);

  const body = `${message.trim()}\n\n${name.trim()}\n${email.trim()}`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(body)}`;
    setDrafted(true);
  };

  return (
    <div className="contact">
      <div className="wrap contact-grid">
        <header>
          <h1>
            Let's start a <Penned>conversation.</Penned>
          </h1>
          <p className="lead">
            I'm looking for opportunities where I can learn, contribute and build meaningful software. Open to
            internships, collaborations, and conversations with people working on interesting ideas.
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
              <a href={`https://mail.google.com/mail/?view=cm&to=${SITE.email}`} target="_blank" rel="noreferrer" className="link">
                <Mail size={18} aria-hidden="true" />
                <span className="sweep">Gmail</span>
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
          </ul>
          <dl className="contact-facts">
            <div>
              <dt>Based in</dt>
              <dd>{SITE.location}</dd>
            </div>
            <div>
              <dt>Time zone</dt>
              <dd>IST, UTC+5:30</dd>
            </div>
            <div>
              <dt>Working</dt>
              <dd>Remote or hybrid</dd>
            </div>
            <div>
              <dt>I reply</dt>
              <dd>Within a day</dd>
            </div>
          </dl>
          <button type="button" className="contact-aion" onClick={() => openAion()}>
            <AionFace size={64} />
            <span>
              <strong>Curious first?</strong>
              <span className="sweep">Ask Aion Lite anything about my work</span>
            </span>
          </button>
        </header>

        <form
          onSubmit={submit}
          aria-label="Write an email"
          className="contact-form"
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") e.currentTarget.requestSubmit();
          }}
        >
          <p className="hand contact-hand">always happy to connect</p>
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
              <p>This opens a draft in your own email app. Nothing is sent or stored from this page. Ctrl and Enter works too.</p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
