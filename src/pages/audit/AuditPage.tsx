import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Pause, Play, Star, Volume2, VolumeX } from "lucide-react";
import SEO from "../../components/common/SEO";
import PlatformIcon from "../../components/common/PlatformIcon";
import { TESTIMONIALS } from "../../data/testimonials";
import { TESTIMONIAL_FILMS } from "../../data/testimonialFilms";
import { routeLead } from "../../services/leadRouter";
import { trackEvent } from "../../utils/analytics";
import { getFirstTouch, WEBSITE_CALENDLY_URL } from "../../utils/attribution";

/*
 * /audit — the page behind the link in Zia's Instagram bio.
 *
 * Built like a product landing page, not a brochure: one short headline at
 * a very large size with a single pill-highlighted word, white space, and
 * then one big, detailed, real-looking artefact that does the convincing.
 * Here the artefact is the audit document itself, rendered as the page
 * someone actually receives, with Zia's vertical film floating over it.
 *
 * Order: hero → the document → reviewed-on strip → "sound familiar?" →
 * Josh's result → three steps → the 60-second check (answers before it
 * asks; then a two-field ask; then Calendly on the same card) → who I am →
 * reviews → FAQ → final ask.
 *
 * Own shell (no site nav/footer/copper). Brand: ink on white, cream bands,
 * ONE Signal Orange highlight per section, Funnel Display / Funnel Sans.
 * Noindex by design — everyone here came from Zia, so the numbers mean
 * something.
 */

// ---------- brand tokens (scoped) ----------
const WHITE = "#FFFFFF";
const CREAM = "#F6F3EE";
const INK = "#141210";
const ORANGE = "#EC5B2B";
const ORANGE_SOFT = "rgba(236,91,43,0.12)";
const STONE = "#6B655D";
const LINE = "rgba(20,18,16,0.08)";
const GREEN = "#2FB36B";
const DISPLAY = '"Funnel Display", ui-sans-serif, system-ui, -apple-system, sans-serif';
const SANS = '"Funnel Sans", ui-sans-serif, system-ui, -apple-system, sans-serif';
const EASE = [0.22, 1, 0.36, 1] as const;

// Claims. "countries" must be counted from real order history before it
// goes public; the bio and this page say the same number.
const PROOF = { countries: "20+", reviews: "80+", upwork: "5.0", projects: "60+", clients: "50+" };

// Zia's 40-second vertical: drop the file at this path and the floating
// card swaps from the portrait to the film automatically. Until then, the
// portrait.
const HERO_VIDEO = { src: "/videos/zia-audit-intro.mp4", poster: "/images/video-posters/zia-audit-intro.jpg", captions: "/captions/zia-audit-intro.vtt" };

const ZIA_CALENDLY_URL: string =
  (import.meta.env.VITE_ZIA_CALENDLY_URL as string | undefined) || WEBSITE_CALENDLY_URL;

// ---------- the 60-second check ----------
const RUNS_ON = [
  { id: "chat-sheets", label: "WhatsApp and spreadsheets" },
  { id: "tools", label: "Tools that don't talk to each other" },
  { id: "custom", label: "Software someone built for us" },
  { id: "mix", label: "A bit of everything" },
] as const;

const LEAKS = [
  { id: "manual", label: "People doing by hand what software should do" },
  { id: "stuck", label: "Software we have, but nobody trusts it" },
  { id: "none", label: "Nothing is written down. It lives in people's heads" },
  { id: "unsure", label: "Not sure. Things just take too long" },
] as const;

const TEAM = [
  { id: "s", label: "1–5 people", hours: "10–20" },
  { id: "m", label: "6–15 people", hours: "20–45" },
  { id: "l", label: "16–50 people", hours: "45–120" },
  { id: "xl", label: "50+ people", hours: "120+" },
] as const;

// Plain-English read of the three taps. Ranges, never a fake-precise number;
// every line is what Zia actually says on these calls.
const VERDICT: Record<string, { leak: string; why: string }> = {
  manual: {
    leak: "Handoffs and double entry",
    why: "The same job gets typed into two or three places, and the handoff between people is where it stalls. The most common leak I see, and usually the cheapest to close.",
  },
  stuck: {
    leak: "Software nobody trusts",
    why: "When a tool is half-finished or half-adopted, people quietly rebuild the process around it in spreadsheets. You pay for the tool and for the workaround.",
  },
  none: {
    leak: "The business lives in one head",
    why: "Nothing breaks until that person is off. Then everything does. The fix is rarely more software; it starts with getting the process out of their head.",
  },
  unsure: {
    leak: "Hidden handoffs",
    why: "When it's not obvious where the time goes, it's almost always the gaps between steps, not the steps themselves. That's exactly what the call finds.",
  },
};

const SITUATION_FOR_LEAK: Record<string, string> = {
  manual: "A workflow runs on people and spreadsheets",
  stuck: "A product exists (live, stuck, or inherited)",
  none: "Nothing is built yet",
  unsure: "Not sure",
};

const FAQ = [
  { q: "Is it really free?", a: "Yes. Thirty minutes, no invoice, no obligation. Some of these calls turn into work for Zumetrix. Most leave with the page and remember who gave it to them. That's the deal." },
  { q: "Who's on the call?", a: "Me. Not a sales rep, not a junior. If your biggest leak sits deep in automation, my co-founder Omer joins, because he builds that side." },
  { q: "We don't have any software yet. Is this still for us?", a: "Especially for you. Most of the businesses I talk to run on WhatsApp, spreadsheets and one person's memory. We find where that breaks first, and whether software is even the right fix. Sometimes it isn't." },
  { q: "What happens after?", a: "Within 24 hours you get the one-pager. If one of the leaks is worth fixing, I'll tell you what it takes: a fixed-scope sprint, a longer build, or nothing. No follow-up sequence. No chasing." },
  { q: "What do you need from me?", a: "Thirty minutes and honesty about how things really run, not how they're supposed to. Screens and numbers help. They're not required." },
];

type Phase = "check" | "verdict" | "submitting" | "booked" | "failed";
interface Answers { runsOn: string; leak: string; team: string }

// ---------- small pieces ----------
// Notion's trick: a single word in a soft pill with a dot. One per section.
const Pill: React.FC<{ children: React.ReactNode; dark?: boolean }> = ({ children, dark }) => (
  <span
    className="hlp inline-flex items-center gap-[0.28em] rounded-full px-[0.42em] py-[0.02em] align-baseline leading-[1.05]"
    style={{ background: dark ? "rgba(255,255,255,0.12)" : ORANGE_SOFT, color: dark ? "#fff" : INK }}
  >
    <span className="inline-block h-[0.34em] w-[0.34em] flex-none rounded-full" style={{ background: ORANGE }} />
    {children}
  </span>
);

const Tag: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="inline-flex items-center gap-2 rounded-full border bg-white px-3.5 py-1.5 text-[12.5px] font-semibold" style={{ borderColor: LINE, color: INK }}>
    <span className="dot relative block h-1.5 w-1.5 rounded-full" style={{ background: GREEN }} />
    {children}
  </span>
);

const Stars: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <span className="inline-flex gap-[2px]" aria-label="5 stars" style={{ color: ORANGE }}>
    {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} className="fill-current" strokeWidth={0} />)}
  </span>
);

const Btn: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  kind?: "ink" | "soft" | "white";
  size?: "md" | "lg";
  type?: "button" | "submit";
  disabled?: boolean;
  innerRef?: React.Ref<HTMLButtonElement>;
  tabIndex?: number;
  className?: string;
}> = ({ children, onClick, kind = "ink", size = "md", type = "button", disabled, innerRef, tabIndex, className = "" }) => {
  const style: React.CSSProperties =
    kind === "ink" ? { background: INK, color: "#fff" } : kind === "white" ? { background: "#fff", color: INK } : { background: ORANGE_SOFT, color: "#B8411B" };
  return (
    <button
      ref={innerRef}
      type={type}
      onClick={onClick}
      disabled={disabled}
      tabIndex={tabIndex}
      className={`btn btn-${kind} inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[12px] font-semibold disabled:cursor-wait disabled:opacity-80 ${size === "lg" ? "h-[52px] px-6 text-[16px]" : "h-[42px] px-4 text-[14.5px]"} ${className}`}
      style={style}
    >
      {children}
    </button>
  );
};

// ---------- the document: what the person actually receives ----------
// Rendered responsively (no scaling tricks) so it reads on a phone too.
const DOC = {
  client: "Northline Cleaning Ltd",
  meta: ["14 staff", "UK", "Runs on WhatsApp + Excel"],
  kpis: [
    { k: "≈ $3,500", u: "/ month", l: "leaking across three places" },
    { k: "35 hrs", u: "/ month", l: "of people's time, every month" },
    { k: "3 weeks", u: "", l: "to close all three" },
  ],
  leaks: [
    { n: "01", name: "Every job is typed in three places", cost: "$1,100 / mo", pct: 32, detail: "Intake on WhatsApp, re-typed into the schedule, re-typed again for the invoice. 26 hours a month of the office manager, plus the errors.", fix: "One intake form feeding schedule and invoice", time: "2 weeks" },
    { n: "02", name: "Invoices go out on Fridays, late", cost: "$2,400 / mo", pct: 68, detail: "One person batches them weekly. The average invoice leaves 6 days after the job and is paid 31 days after that.", fix: "Invoice generated the moment a job is marked done", time: "3 days" },
    { n: "03", name: "The owner is the dispatcher", cost: "9 hrs / mo", pct: 14, detail: "Clients call to ask where the team is, because nobody can see arrival times. The owner is the dashboard.", fix: "Automated 'on the way' message from the schedule", time: "1 day" },
  ],
};

const AuditDocument: React.FC = () => (
  <div className="doc overflow-hidden rounded-[18px] border bg-white sm:rounded-[22px]" style={{ borderColor: "rgba(20,18,16,0.10)", boxShadow: "0 1px 2px rgba(20,18,16,0.04), 0 40px 80px -30px rgba(20,18,16,0.28)" }}>
    {/* window chrome */}
    <div className="flex items-center gap-3 border-b px-4 py-3 sm:px-5" style={{ borderColor: LINE }}>
      <div className="flex gap-1.5">
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} className="block h-[11px] w-[11px] rounded-full" style={{ background: c }} />)}
      </div>
      <div className="mx-auto flex min-w-0 items-center gap-2 rounded-md px-3 py-1 text-[12px]" style={{ background: CREAM, color: STONE }}>
        <span className="hidden sm:inline">audit · </span><span className="truncate font-medium" style={{ color: INK }}>Where you lose money · {DOC.client}</span>
      </div>
      <div className="hidden text-[12px] sm:block" style={{ color: STONE }}>PDF · 1 page</div>
    </div>

    <div className="grid md:grid-cols-[212px_1fr]">
      {/* sidebar */}
      <aside className="hidden border-r px-4 py-5 md:block" style={{ borderColor: LINE, background: "#FBFAF8" }}>
        <div className="flex items-center gap-2 px-2">
          <span className="grid h-6 w-6 place-items-center rounded-md text-[11px] font-bold text-white" style={{ background: INK, fontFamily: DISPLAY }}>Z</span>
          <span className="text-[13px] font-semibold">Zia Hussain</span>
        </div>
        <div className="mt-5 px-2 text-[10.5px] font-bold uppercase tracking-[0.14em]" style={{ color: STONE }}>Audit</div>
        <ul className="mt-2 space-y-0.5 text-[13px]">
          {["Summary", "01 · Double entry", "02 · Late invoices", "03 · Owner as dispatcher", "Fix plan", "Next steps"].map((item, i) => (
            <li key={item} className="rounded-md px-2 py-1.5" style={i === 0 ? { background: "rgba(20,18,16,0.06)", fontWeight: 600 } : { color: STONE }}>{item}</li>
          ))}
        </ul>
        <div className="mt-8 px-2 text-[11.5px] leading-snug" style={{ color: STONE }}>Prepared 24 hours after the call.<br />Yours to keep.</div>
      </aside>

      {/* page */}
      <div className="relative px-5 py-6 sm:px-8 sm:py-8 lg:px-10">
        <div className="text-[12px]" style={{ color: STONE }}>Audits <span className="mx-1 opacity-50">/</span> {DOC.client}</div>
        <h3 style={{ fontFamily: DISPLAY }} className="mt-2 text-[28px] font-bold leading-[1] tracking-[-0.03em] sm:text-[36px]">Where you lose money</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {DOC.meta.map((m) => <span key={m} className="rounded-full px-2.5 py-1 text-[12px] font-medium" style={{ background: CREAM, color: INK }}>{m}</span>)}
        </div>

        <div className="mt-7 grid gap-3 sm:grid-cols-3">
          {DOC.kpis.map((k, i) => (
            <div key={k.l} className="rounded-[14px] border p-4" style={{ borderColor: LINE, background: i === 0 ? ORANGE_SOFT : "#fff" }}>
              <div style={{ fontFamily: DISPLAY }} className="text-[26px] font-bold leading-none tracking-[-0.03em]">{k.k}<span className="text-[14px] font-semibold" style={{ color: STONE }}> {k.u}</span></div>
              <div className="mt-2 text-[12.5px] leading-snug" style={{ color: STONE }}>{k.l}</div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex items-baseline justify-between">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: ORANGE }}>Three leaks</div>
          <div className="text-[11.5px]" style={{ color: STONE }}>share of monthly loss</div>
        </div>
        <ol className="mt-2 divide-y" style={{ borderColor: LINE }}>
          {DOC.leaks.map((l) => (
            <li key={l.n} className="py-4" style={{ borderColor: LINE }}>
              <div className="flex items-start gap-3 sm:gap-4">
                <span style={{ fontFamily: DISPLAY, color: ORANGE }} className="mt-[3px] w-6 flex-none text-[13px] font-bold">{l.n}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <div className="text-[15.5px] font-semibold leading-tight sm:text-[16px]">{l.name}</div>
                    <div style={{ fontFamily: DISPLAY }} className="text-[15px] font-bold tracking-[-0.02em]">{l.cost}</div>
                  </div>
                  <div className="mt-2 h-[6px] w-full overflow-hidden rounded-full" style={{ background: CREAM }}>
                    <motion.div initial={{ width: 0 }} whileInView={{ width: `${l.pct}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE, delay: 0.2 }} className="h-full rounded-full" style={{ background: ORANGE }} />
                  </div>
                  <p className="mt-2.5 text-[13px] leading-[1.55]" style={{ color: STONE }}>{l.detail}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]">
                    <span className="inline-flex items-center gap-1.5 font-medium"><Check size={12} strokeWidth={3} style={{ color: GREEN }} />Fix: {l.fix}</span>
                    <span className="rounded-full px-2 py-0.5 font-semibold" style={{ background: CREAM }}>{l.time}</span>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: STONE }}>Fix plan</div>
        <div className="mt-2 grid grid-cols-[72px_1fr] gap-x-3 gap-y-2 text-[12px]">
          {[["Week 1", 0, 34, "Intake form"], ["Week 1–2", 10, 55, "Invoice on completion"], ["Week 3", 68, 100, "On-the-way messages"]].map(([w, a, b, t]) => (
            <React.Fragment key={String(t)}>
              <div style={{ color: STONE }}>{w}</div>
              <div className="relative h-5 rounded-md" style={{ background: CREAM }}>
                <div className="absolute inset-y-0 flex items-center rounded-md px-2 text-[11px] font-semibold text-white" style={{ left: `${a}%`, right: `${100 - Number(b)}%`, background: INK }}>{t}</div>
              </div>
            </React.Fragment>
          ))}
        </div>
        <div className="mt-6 text-[11px]" style={{ color: STONE }}>Worked example. The business is a composite and the figures are typical, not a specific client's.</div>
      </div>
    </div>
  </div>
);

// Floating vertical card: Zia's film when the file exists, his portrait until then.
const ZiaCard: React.FC<{ className?: string }> = ({ className = "" }) => {
  const [hasVideo, setHasVideo] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(HERO_VIDEO.src, { method: "HEAD" })
      .then((r) => alive && setHasVideo(r.ok && (r.headers.get("content-type") || "").startsWith("video")))
      .catch(() => alive && setHasVideo(false));
    return () => { alive = false; };
  }, []);
  return (
    <div className={`relative overflow-hidden rounded-[26px] ${className}`} style={{ aspectRatio: "9 / 16", background: CREAM, boxShadow: "0 30px 60px -24px rgba(20,18,16,0.45), 0 0 0 1px rgba(20,18,16,0.06)" }}>
      {hasVideo ? (
        <>
          <video ref={ref} src={HERO_VIDEO.src} poster={HERO_VIDEO.poster} autoPlay muted={muted} loop playsInline preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} className="absolute inset-0 h-full w-full object-cover" crossOrigin="anonymous">
            <track kind="captions" srcLang="en" label="English" src={HERO_VIDEO.captions} default />
          </video>
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
            <button type="button" onClick={() => { setMuted((m) => !m); if (muted) trackEvent("audit_hero_unmute"); }} className="inline-flex items-center gap-2 rounded-full bg-white/95 py-1.5 pl-3 pr-1.5 text-[12.5px] font-semibold" style={{ color: INK }}>
              {muted ? "Tap for sound" : "Sound on"}
              <span className="grid h-6 w-6 place-items-center rounded-full text-white" style={{ background: muted ? ORANGE : INK }}>{muted ? <VolumeX size={12} /> : <Volume2 size={12} />}</span>
            </button>
            <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => (ref.current?.paused ? ref.current.play() : ref.current?.pause())} className="grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur">
              {playing ? <Pause size={13} className="fill-current" /> : <Play size={13} className="ml-0.5 fill-current" />}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="absolute inset-0" style={{ background: "radial-gradient(120% 70% at 50% 100%, rgba(236,91,43,0.28), transparent 60%)" }} />
          <img src="/profile_images/zia-cutout.webp" alt="Zia Hussain" width={900} height={809} loading="lazy" decoding="async" className="absolute inset-x-0 bottom-0 w-full object-contain object-bottom" style={{ height: "62%", filter: "drop-shadow(0 16px 24px rgba(20,18,16,0.25))" }} />
          <div className="absolute inset-x-5 top-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-semibold" style={{ color: INK }}>
              <span className="dot relative block h-1.5 w-1.5 rounded-full" style={{ background: GREEN }} />Zia · Co-founder
            </div>
            <p style={{ fontFamily: DISPLAY }} className="mt-4 text-[22px] font-bold leading-[1.05] tracking-[-0.03em]">Five questions. Thirty minutes. The three places you lose money, in writing.</p>
          </div>
        </>
      )}
    </div>
  );
};

// Josh's clip: native video, poster, a play state that reads in the brand.
const ProofFilm: React.FC = () => {
  const film = TESTIMONIAL_FILMS.josh;
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().then(() => { setPlaying(true); trackEvent("audit_proof_play"); }).catch(() => undefined);
    else { v.pause(); setPlaying(false); }
  };
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-black" style={{ aspectRatio: "16 / 9", boxShadow: "0 40px 80px -30px rgba(20,18,16,0.4)" }}>
      <video ref={ref} poster={film.poster} preload="metadata" playsInline muted={muted} onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} className="absolute inset-0 h-full w-full object-cover" crossOrigin="anonymous">
        <source src={film.src} type="video/mp4" />
        <track kind="captions" srcLang="en" label="English" src={film.captionsSrc} default />
      </video>
      {!playing && (
        <button type="button" onClick={toggle} aria-label="Play Josh's film" className="absolute inset-0 grid place-items-center">
          <span className="btn inline-flex items-center gap-3 rounded-full bg-white py-2 pl-5 pr-2 text-[15px] font-semibold" style={{ color: INK, boxShadow: "0 18px 40px -16px rgba(0,0,0,0.6)" }}>
            Watch Josh · 1:26
            <span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: ORANGE }}><Play size={14} className="ml-0.5 fill-current" strokeWidth={0} /></span>
          </span>
        </button>
      )}
      {playing && (
        <div className="absolute bottom-3 left-3 flex gap-2">
          <button type="button" onClick={toggle} aria-label="Pause" className="grid h-10 w-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur"><Pause size={16} className="fill-current" /></button>
          <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className="grid h-10 w-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur">{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
        </div>
      )}
    </div>
  );
};

const Choice: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode }> = ({ on, onClick, children }) => (
  <button type="button" onClick={onClick} aria-pressed={on} className="chip flex w-full items-center justify-between gap-3 rounded-[12px] border px-4 py-3.5 text-left text-[14.5px] font-medium leading-snug" style={{ borderColor: on ? INK : "rgba(20,18,16,0.12)", background: on ? INK : WHITE, color: on ? "#fff" : INK }}>
    {children}
    <span className="grid h-5 w-5 flex-none place-items-center rounded-full" style={{ background: on ? ORANGE : "rgba(20,18,16,0.06)", color: "#fff" }}>{on && <Check size={12} strokeWidth={3} />}</span>
  </button>
);

const revealProps = (reduceMotion: boolean | null, delay = 0) =>
  reduceMotion ? {} : { initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.2 }, transition: { duration: 0.6, delay, ease: EASE } };

const SectionHead: React.FC<{ kicker: string; children: React.ReactNode; sub?: React.ReactNode; center?: boolean; reduceMotion: boolean | null }> = ({ kicker, children, sub, center, reduceMotion }) => (
  <motion.div {...revealProps(reduceMotion)} className={`max-w-[760px] ${center ? "mx-auto text-center" : ""}`}>
    <div className="text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: STONE }}>{kicker}</div>
    <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[36px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[52px] lg:text-[60px]">{children}</h2>
    {sub && <p style={{ color: STONE }} className={`mt-5 text-[17px] leading-[1.55] sm:text-[18px] ${center ? "mx-auto" : ""} max-w-[56ch]`}>{sub}</p>}
  </motion.div>
);

// ---------- page ----------
const AuditPage: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const checkRef = useRef<HTMLDivElement>(null);
  const proofRef = useRef<HTMLDivElement>(null);
  const heroCtaRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const [answers, setAnswers] = useState<Answers>({ runsOn: "", leak: "", team: "" });
  const [phase, setPhase] = useState<Phase>("check");
  const [contact, setContact] = useState({ name: "", email: "", whatsapp: "", business: "", company_confirm: "" });
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [checkInView, setCheckInView] = useState(false);
  const [heroCtaInView, setHeroCtaInView] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => { trackEvent("audit_view", { source: getFirstTouch().utmSource || "direct" }); }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ios: IntersectionObserver[] = [];
    if (checkRef.current) { const io = new IntersectionObserver(([e]) => setCheckInView(e.isIntersecting), { threshold: 0.12 }); io.observe(checkRef.current); ios.push(io); }
    if (heroCtaRef.current) { const io = new IntersectionObserver(([e]) => setHeroCtaInView(e.isIntersecting), { threshold: 0.5 }); io.observe(heroCtaRef.current); ios.push(io); }
    return () => ios.forEach((io) => io.disconnect());
  }, []);

  const scrollTo = (el: HTMLElement | null, from: string) => {
    trackEvent("audit_cta_click", { from });
    el?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  const answer = useCallback((key: keyof Answers, value: string) => {
    if (!startedRef.current) { startedRef.current = true; trackEvent("audit_check_start"); }
    setAnswers((a) => ({ ...a, [key]: value }));
  }, []);

  const complete = answers.runsOn && answers.leak && answers.team;
  const verdict = answers.leak ? VERDICT[answers.leak] : null;
  const team = TEAM.find((t) => t.id === answers.team);

  useEffect(() => {
    if (complete && phase === "check") {
      setPhase("verdict");
      trackEvent("audit_check_complete", { leak: answers.leak, team: answers.team, runsOn: answers.runsOn });
      window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }), 60);
    }
  }, [complete, phase, answers, reduceMotion]);

  const missing = useMemo(() => {
    const m: string[] = [];
    if (!contact.name.trim()) m.push("name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) m.push("email");
    return m;
  }, [contact]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (phase === "submitting" || contact.company_confirm) return;
    if (missing.length) return;
    setPhase("submitting");
    setError(null);
    const label = (list: readonly { id: string; label: string }[], id: string) => list.find((o) => o.id === id)?.label || id;
    const message = [
      contact.business.trim() ? `Business: ${contact.business.trim()}` : null,
      `Runs on: ${label(RUNS_ON, answers.runsOn)}`,
      `Leak: ${label(LEAKS, answers.leak)}`,
      `Team: ${label(TEAM, answers.team)}`,
      `Verdict shown: ${verdict?.leak} (${team?.hours} h/month)`,
    ].filter(Boolean).join("\n");
    const result = await routeLead({
      name: contact.name.trim(),
      email: contact.email.trim(),
      phone: contact.whatsapp.trim() || undefined,
      message,
      source: "free_audit",
      leadType: "audit",
      metadata: {
        situation: SITUATION_FOR_LEAK[answers.leak] || "Not sure",
        projectType: "Free audit · where you lose money",
        audit: { ...answers, business: contact.business.trim(), verdict: verdict?.leak, hours: team?.hours },
        owner: "Zia",
        marketingConsent: false,
      },
    });
    if (!result.success) {
      setPhase("failed");
      setError(result.error || "Something went wrong on our side.");
      trackEvent("audit_submit_failed");
      return;
    }
    // routeLead fires generate_lead (method: lead_free_audit).
    trackEvent("audit_submitted", { leak: answers.leak, team: answers.team });
    setPhase("booked");
  };

  const calendlyUrl = useMemo(() => {
    const url = new URL(ZIA_CALENDLY_URL);
    const ft = getFirstTouch();
    url.searchParams.set("hide_gdpr_banner", "1");
    url.searchParams.set("hide_event_type_details", "1");
    url.searchParams.set("background_color", "ffffff");
    url.searchParams.set("text_color", "141210");
    url.searchParams.set("primary_color", "ec5b2b");
    url.searchParams.set("name", contact.name.trim());
    url.searchParams.set("email", contact.email.trim());
    url.searchParams.set("utm_source", ft.utmSource || "site");
    url.searchParams.set("utm_medium", ft.utmMedium || "website");
    url.searchParams.set("utm_content", "free-audit");
    if (ft.utmCampaign) url.searchParams.set("utm_campaign", ft.utmCampaign);
    return url.toString();
  }, [contact.name, contact.email]);

  useEffect(() => {
    if (phase !== "booked") return;
    const onMessage = (e: MessageEvent) => {
      const type = (e.data && (e.data as { event?: string }).event) || "";
      if (type === "calendly.event_scheduled") {
        trackEvent("audit_booked", { method: "calendly" });
        trackEvent("schedule_consultation", { method: "calendly", source: "free-audit" });
      }
    };
    window.addEventListener("message", onMessage);
    if (!document.getElementById("calendly-widget-script")) {
      const s = document.createElement("script");
      s.id = "calendly-widget-script";
      s.src = "https://assets.calendly.com/assets/external/widget.js";
      s.async = true;
      document.body.appendChild(s);
    }
    const t = window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }), 80);
    return () => { window.removeEventListener("message", onMessage); window.clearTimeout(t); };
  }, [phase, reduceMotion]);

  const reviews = useMemo(() => [...TESTIMONIALS.filter((t) => t.featured), ...TESTIMONIALS.filter((t) => !t.featured)], []);
  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 6);
  const stickyHidden = checkInView || heroCtaInView || phase === "booked";

  const reveal = (delay = 0) => revealProps(reduceMotion, delay);

  const field = "w-full rounded-[12px] border bg-white px-4 py-3.5 text-[15px] leading-snug outline-none transition-colors duration-150 placeholder:text-[#9A9289] focus:border-[#141210]";
  const fieldStyle = (bad: boolean): React.CSSProperties => ({ fontFamily: SANS, color: INK, borderColor: bad ? ORANGE : "rgba(20,18,16,0.14)" });

  return (
    <div className="zia-audit min-h-screen" style={{ background: WHITE, color: INK, fontFamily: SANS }}>
      <SEO
        title="Free audit: where your business loses money — Zia Hussain"
        description="A 30-minute audit with Zia Hussain, co-founder of Zumetrix Labs: the three places your business loses money to manual work, stuck software or no software at all. Free, in writing, no pitch."
        url="https://zumetrix.com/audit"
        noIndex
      />
      <Helmet>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@600;700;800&family=Funnel+Sans:wght@400;500;600;700&display=swap" />
        <meta name="theme-color" content={WHITE} />
        <style>{`
          .zia-audit ::selection { background: ${ORANGE}; color: #fff; }
          .zia-audit h1, .zia-audit h2, .zia-audit h3 { color: ${INK} !important; cursor: auto; scroll-margin-top: 24px; }
          .zia-audit .on-dark h2 { color: #fff !important; }
          .zia-audit .hlp { -webkit-box-decoration-break: clone; box-decoration-break: clone; }
          .zia-audit .btn { transition: transform .18s cubic-bezier(.22,1,.36,1), background-color .18s ease, box-shadow .25s ease; }
          .zia-audit .btn:hover { transform: translateY(-1px); }
          .zia-audit .btn:active { transform: translateY(0); }
          .zia-audit .btn-ink:hover { background: #000 !important; box-shadow: 0 14px 30px -14px rgba(20,18,16,.55); }
          .zia-audit .btn-soft:hover { background: rgba(236,91,43,.18) !important; }
          .zia-audit .btn-white:hover { background: #F6F3EE !important; }
          .zia-audit .chip { transition: border-color .15s ease, background-color .15s ease, color .15s ease, transform .15s ease; }
          .zia-audit .chip:hover { border-color: rgba(20,18,16,.4); }
          .zia-audit video::cue { background: rgba(0,0,0,.55); color: #fff; font-family: ${SANS}; font-size: 15px; }
          .zia-audit .card { background: #fff; border: 1px solid ${LINE}; }
          .zia-audit a.u { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1px; }
          @media (prefers-reduced-motion: no-preference) {
            .zia-audit .dot::after { content: ""; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid rgba(47,179,107,.35); animation: zia-pulse 2s ease-out infinite; }
            @keyframes zia-pulse { 0% { transform: scale(.7); opacity: 1 } 100% { transform: scale(1.6); opacity: 0 } }
          }
        `}</style>
      </Helmet>

      {/* ======================================================= NAV ==== */}
      <header className="sticky top-0 z-30 transition-[background-color,box-shadow,border-color] duration-300" style={{ background: scrolled ? "rgba(255,255,255,0.86)" : "transparent", backdropFilter: scrolled ? "saturate(180%) blur(14px)" : undefined, WebkitBackdropFilter: scrolled ? "saturate(180%) blur(14px)" : undefined, borderBottom: `1px solid ${scrolled ? LINE : "transparent"}` }}>
        <div className="mx-auto flex h-[64px] max-w-[1240px] items-center justify-between px-5 sm:px-8">
          <a href="#top" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-[9px] text-[14px] font-bold text-white" style={{ background: INK, fontFamily: DISPLAY }}>Z</span>
            <span style={{ fontFamily: DISPLAY }} className="text-[16px] font-bold tracking-[-0.02em]">Zia Hussain</span>
            <span className="hidden text-[13px] sm:inline" style={{ color: STONE }}>· Zumetrix Labs</span>
          </a>
          <div className="flex items-center gap-3">
            <a href="#faq" className="hidden text-[14px] font-medium sm:inline" style={{ color: INK }}>Questions</a>
            <Btn onClick={() => scrollTo(checkRef.current, "nav")}>Get my free audit</Btn>
          </div>
        </div>
      </header>

      {/* ====================================================== HERO ==== */}
      <section id="top" className="relative overflow-hidden">
        <div className="mx-auto max-w-[1240px] px-5 pb-10 pt-12 text-center sm:px-8 sm:pt-20 lg:pt-24">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
            <Tag>Free · 30 minutes · No pitch</Tag>
          </motion.div>
          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.05, ease: EASE }}
            style={{ fontFamily: DISPLAY }}
            className="mx-auto mt-7 max-w-[14ch] text-[48px] font-bold leading-[0.96] tracking-[-0.045em] sm:text-[76px] lg:text-[104px]"
          >
            Find where your business <Pill>leaks</Pill> money.
          </motion.h1>
          <motion.p initial={reduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.14, ease: EASE }} style={{ color: STONE }} className="mx-auto mt-7 max-w-[46ch] text-[18px] leading-[1.5] sm:text-[21px]">
            Thirty minutes with me. You leave with the three places it leaks, in writing, with a number on each.
          </motion.p>
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.22, ease: EASE }} className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Btn size="lg" innerRef={heroCtaRef} onClick={() => scrollTo(checkRef.current, "hero")}>Start the 60-second check<ArrowRight size={17} strokeWidth={2.5} /></Btn>
            <Btn size="lg" kind="soft" onClick={() => scrollTo(proofRef.current, "hero-proof")}><Play size={14} className="fill-current" strokeWidth={0} />Watch a client's story</Btn>
          </motion.div>
          <motion.ul initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.4 }} className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-[13.5px] font-medium" style={{ color: INK }}>
            <li className="flex items-center gap-2"><PlatformIcon platform="Upwork" size={14} />{PROOF.upwork} on Upwork</li>
            <li className="flex items-center gap-2"><Stars />{PROOF.reviews} five-star reviews</li>
            <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full" style={{ background: ORANGE }} />Owners in {PROOF.countries} countries</li>
          </motion.ul>
        </div>

        {/* the document + Zia floating over it */}
        <div className="relative mx-auto max-w-[1240px] px-5 pb-6 sm:px-8 lg:pb-10">
          <div className="pointer-events-none absolute inset-x-0 top-1/3 h-[60%] rounded-[40px]" style={{ background: "radial-gradient(60% 60% at 50% 50%, rgba(236,91,43,0.10), transparent 70%)" }} />
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 40, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.9, delay: 0.3, ease: EASE }} className="relative mx-auto mt-6 lg:mt-10">
            <div className="lg:pr-[236px]">
              <AuditDocument />
            </div>
            <motion.div initial={reduceMotion ? false : { opacity: 0, y: 30, rotate: 0 }} animate={{ opacity: 1, y: 0, rotate: 2.5 }} transition={{ duration: 0.9, delay: 0.6, ease: EASE }} className="absolute right-0 top-[64px] hidden w-[256px] lg:block xl:w-[272px]">
              <ZiaCard />
            </motion.div>
          </motion.div>
          <div className="mx-auto mt-8 w-[220px] lg:hidden">
            <ZiaCard />
          </div>
          <p className="mt-4 text-center text-[13px] lg:mt-6" style={{ color: STONE }}>The page you receive within 24 hours of the call. Yours to keep, whatever you decide.</p>
        </div>
      </section>

      {/* ============================================ REVIEWED ON ==== */}
      <section className="border-y" style={{ borderColor: LINE, background: CREAM }}>
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-center gap-x-10 gap-y-4 px-5 py-6 sm:px-8">
          <span className="text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: STONE }}>Reviewed on</span>
          {[["Upwork", "5.0"], ["Fiverr", ""], ["Trustpilot", ""], ["Clutch", ""], ["Google", ""]].map(([p, r]) => (
            <span key={p} className="inline-flex items-center gap-2 text-[15px] font-semibold" style={{ color: INK }}>
              <PlatformIcon platform={p as "Upwork"} size={16} />{p}{r && <span className="inline-flex items-center gap-1 text-[13px]" style={{ color: STONE }}><Stars size={11} />{r}</span>}
            </span>
          ))}
        </div>
      </section>

      {/* ========================================== SOUND FAMILIAR ==== */}
      <section className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <SectionHead reduceMotion={reduceMotion} kicker="Is this you?" center sub={<>If one of these makes you wince, keep reading. If none do, I'm probably not your guy, and that's fine.</>}>
          Sound <Pill>familiar</Pill>?
        </SectionHead>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:mt-16 lg:gap-5">
          {[
            ["Someone on your team retypes the same job into two or three places."],
            ["You're the only person who knows how the whole thing actually works."],
            ["Invoices go out late because one person does them all on Fridays."],
            ["You bought software last year. Nobody really uses it."],
          ].map(([line], i) => (
            <motion.div key={line} {...reveal(i * 0.06)} className="card flex items-start gap-5 rounded-[20px] p-6 sm:p-7">
              <span style={{ fontFamily: DISPLAY, color: ORANGE }} className="text-[34px] font-bold leading-none tracking-[-0.04em]">0{i + 1}</span>
              <p className="text-[18px] font-medium leading-[1.4] sm:text-[20px]">{line}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ================================================== PROOF ==== */}
      <section ref={proofRef} className="on-dark scroll-mt-16" style={{ background: INK, color: "#fff" }}>
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-28">
          <motion.div {...reveal()}><ProofFilm /></motion.div>
          <motion.div {...reveal(0.08)}>
            <div className="text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(255,255,255,0.6)" }}>One result, not a highlight reel</div>
            <h2 style={{ fontFamily: DISPLAY, color: "#fff" }} className="!text-white mt-3 text-[36px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[52px]">
              Two years stuck. <Pill dark>Live</Pill> in three weeks.
            </h2>
            <p className="mt-5 text-[17px] leading-[1.55]" style={{ color: "rgba(255,255,255,0.72)" }}>
              Josh runs Fast Track, a racing community app in the US. His previous team spent two years on it and never got it running. We had it live in three weeks. Those are his words, on camera, not a line I wrote.
            </p>
            <div className="mt-7 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full text-[15px] font-bold" style={{ background: "rgba(255,255,255,0.12)", fontFamily: DISPLAY }}>JN</span>
              <div>
                <div className="text-[14px] font-semibold">Josh Nyce</div>
                <div className="text-[13px]" style={{ color: "rgba(255,255,255,0.6)" }}>Founder, Fast Track · Verified on Trustpilot</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============================================ THREE STEPS ==== */}
      <section className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <SectionHead reduceMotion={reduceMotion} kicker="How it works" center>
          Three steps. <Pill>One</Pill> page.
        </SectionHead>
        <div className="mt-12 grid gap-4 md:grid-cols-3 lg:mt-16 lg:gap-5">
          {[
            ["01", "Three taps, right here", "The 60-second check below tells you where to look first. No email needed for that part."],
            ["02", "Thirty minutes with me", "We walk through how the business actually runs. I ask the awkward questions. No deck."],
            ["03", "The page, within 24 hours", "Three leaks, a number on each, the fix and how long it takes. Yours to keep, whatever you decide."],
          ].map(([n, t, d], i) => (
            <motion.div key={n} {...reveal(i * 0.07)} className="rounded-[20px] p-7" style={{ background: CREAM }}>
              <div style={{ fontFamily: DISPLAY, color: ORANGE }} className="text-[14px] font-bold">{n}</div>
              <h3 style={{ fontFamily: DISPLAY }} className="mt-5 text-[24px] font-bold leading-[1.05] tracking-[-0.03em]">{t}</h3>
              <p className="mt-3 text-[15.5px] leading-[1.55]" style={{ color: STONE }}>{d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ======================================= 60-SECOND CHECK ==== */}
      <section ref={checkRef} id="check" className="scroll-mt-16" style={{ background: CREAM }}>
        <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
          <SectionHead reduceMotion={reduceMotion} kicker="The 60-second check" center sub="No email needed for this part. Answer honestly and the page answers back.">
            Three taps. I'll tell you <Pill>where</Pill> to look first.
          </SectionHead>

          <div className="mx-auto mt-12 max-w-[820px] overflow-hidden rounded-[24px] bg-white lg:mt-16" style={{ boxShadow: "0 1px 2px rgba(20,18,16,0.04), 0 40px 80px -40px rgba(20,18,16,0.3), 0 0 0 1px rgba(20,18,16,0.06)" }}>
            <div className="p-6 sm:p-9">
              <div className="flex flex-col gap-8">
                {[
                  { q: "What does the business run on today?", k: "runsOn" as const, opts: RUNS_ON, n: 1 },
                  { q: "Where does it leak right now?", k: "leak" as const, opts: LEAKS, n: 2 },
                ].map(({ q, k, opts, n }) => (
                  <div key={k}>
                    <div className="flex items-baseline justify-between gap-4"><span className="text-[16px] font-semibold">{q}</span><span className="whitespace-nowrap text-[12px] font-semibold" style={{ color: answers[k] ? GREEN : STONE }}>{answers[k] ? "Done" : `${n} of 3`}</span></div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {opts.map((o) => <Choice key={o.id} on={answers[k] === o.id} onClick={() => answer(k, o.id)}>{o.label}</Choice>)}
                    </div>
                  </div>
                ))}
                <div>
                  <div className="flex items-baseline justify-between gap-4"><span className="text-[16px] font-semibold">How many people?</span><span className="whitespace-nowrap text-[12px] font-semibold" style={{ color: answers.team ? GREEN : STONE }}>{answers.team ? "Done" : "3 of 3"}</span></div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {TEAM.map((o) => { const on = answers.team === o.id; return (
                      <button key={o.id} type="button" onClick={() => answer("team", o.id)} aria-pressed={on} className="chip rounded-full border px-4 py-2.5 text-[14px] font-medium" style={{ borderColor: on ? INK : "rgba(20,18,16,0.12)", background: on ? INK : WHITE, color: on ? "#fff" : INK }}>{o.label}</button>
                    ); })}
                  </div>
                </div>
              </div>
            </div>

            {/* The answer, then the ask, then the calendar — one card, no page change. */}
            <div ref={resultRef} className="scroll-mt-20">
              <AnimatePresence initial={false}>
                {phase !== "check" && verdict && (
                  <motion.div key="verdict" initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="border-t" style={{ borderColor: LINE }}>
                    <div className="p-6 sm:p-9" style={{ background: "#FFF8F5" }}>
                      <div className="text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: ORANGE }}>My read, from three taps</div>
                      <h3 style={{ fontFamily: DISPLAY }} className="mt-3 text-[28px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[36px]">
                        Look first at <Pill>{verdict.leak}</Pill>
                      </h3>
                      <p className="mt-4 text-[16px] leading-[1.6]" style={{ color: STONE }}>{verdict.why}</p>
                      <p className="mt-3 text-[16px] leading-[1.6]">
                        At {team?.label.toLowerCase()}, this kind of leak typically costs <span className="font-semibold">{team?.hours} hours a month</span>. The full audit puts a number on it and finds the other two.
                      </p>
                    </div>

                    {phase !== "booked" ? (
                      <form onSubmit={submit} noValidate className="border-t p-6 sm:p-9" style={{ borderColor: LINE }}>
                        <div className="absolute -left-[9999px] top-0" aria-hidden="true">
                          <label htmlFor="audit_company_confirm">Leave this field empty</label>
                          <input id="audit_company_confirm" name="company_confirm" type="text" tabIndex={-1} autoComplete="off" value={contact.company_confirm} onChange={(e) => setContact((c) => ({ ...c, company_confirm: e.target.value }))} />
                        </div>
                        <div className="text-[16px] font-semibold">Want the full three-leak audit? Tell me where to send it, then pick a time.</div>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <input id="audit_name" className={field} style={fieldStyle(touched && missing.includes("name"))} placeholder="Your name" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} autoComplete="name" aria-label="Your name" />
                          <input id="audit_email" type="email" inputMode="email" className={field} style={fieldStyle(touched && missing.includes("email"))} placeholder="Email" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} autoComplete="email" aria-label="Email" />
                          <input id="audit_business" className={`${field} sm:col-span-2`} style={fieldStyle(false)} placeholder="What the business does, in a few words (optional)" value={contact.business} onChange={(e) => setContact((c) => ({ ...c, business: e.target.value }))} autoComplete="organization" aria-label="What the business does (optional)" />
                          <input id="audit_whatsapp" type="tel" inputMode="tel" className={`${field} sm:col-span-2`} style={fieldStyle(false)} placeholder="WhatsApp, if you'd rather I remind you there (optional)" value={contact.whatsapp} onChange={(e) => setContact((c) => ({ ...c, whatsapp: e.target.value }))} autoComplete="tel" aria-label="WhatsApp number (optional)" />
                        </div>
                        {touched && missing.length > 0 && (
                          <p role="alert" className="mt-3 text-[13.5px] font-medium" style={{ color: ORANGE }}>
                            {missing.includes("email") && contact.email ? "That email doesn't look right." : "I need a name and an email to send the audit to."}
                          </p>
                        )}
                        <div className="mt-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <Btn type="submit" size="lg" disabled={phase === "submitting"}>
                            {phase === "submitting" ? (<><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />One second…</>) : (<>Pick a time for the call<ArrowRight size={16} strokeWidth={2.5} /></>)}
                          </Btn>
                          <span style={{ color: STONE }} className="text-[12.5px]">Used to prepare and confirm your audit. Nothing else, ever.</span>
                        </div>
                      </form>
                    ) : (
                      <div className="border-t" style={{ borderColor: LINE }}>
                        <div className="p-6 pb-3 sm:p-9 sm:pb-4">
                          <div className="flex items-center gap-2" style={{ color: GREEN }}>
                            <span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ background: GREEN }}><Check size={12} strokeWidth={3} /></span>
                            <span className="text-[13px] font-semibold">Got it, {contact.name.trim().split(" ")[0]}. Last step.</span>
                          </div>
                          <h3 style={{ fontFamily: DISPLAY }} className="mt-3 text-[28px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[36px]">Pick a time that <Pill>suits</Pill> you.</h3>
                          <p style={{ color: STONE }} className="mt-2 text-[15px] leading-[1.55]">Thirty minutes, video. Times in your timezone. The link lands in your inbox the moment you choose.</p>
                        </div>
                        <div className="calendly-inline-widget" data-url={calendlyUrl} style={{ minWidth: "320px", height: "700px" }} />
                        <div className="px-6 pb-6 text-center text-[12.5px] sm:px-9" style={{ color: STONE }}>
                          Calendar not loading? <a href={calendlyUrl} target="_blank" rel="noopener" className="u font-semibold" style={{ color: INK }}>Open it in a new tab</a> or email <span className="font-semibold" style={{ color: INK }}>hello@zumetrix.com</span>.
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================ WHO I AM ==== */}
      <section className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <motion.div {...reveal()} className="relative mx-auto w-full max-w-[440px]">
            <div className="overflow-hidden rounded-[28px]" style={{ background: CREAM, aspectRatio: "4 / 4.4" }}>
              <div className="absolute inset-0" style={{ background: "radial-gradient(100% 60% at 50% 100%, rgba(236,91,43,0.22), transparent 60%)" }} />
              <img src="/profile_images/zia-cutout.webp" alt="Zia Hussain" width={900} height={809} loading="lazy" decoding="async" className="absolute inset-x-0 bottom-0 w-full object-contain object-bottom" style={{ height: "94%", filter: "drop-shadow(0 20px 30px rgba(20,18,16,0.25))" }} />
            </div>
            <div className="absolute -bottom-4 left-4 rounded-[14px] bg-white px-4 py-3 text-[13px] shadow-[0_20px_40px_-20px_rgba(20,18,16,0.4)] sm:left-6" style={{ border: `1px solid ${LINE}` }}>
              <div className="font-semibold">Zia Hussain</div>
              <div style={{ color: STONE }}>Co-founder, Zumetrix Labs · Karachi</div>
            </div>
          </motion.div>
          <motion.div {...reveal(0.08)}>
            <div className="text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: STONE }}>Why it's free, and who I am</div>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 max-w-[18ch] text-[36px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[52px]">
              Some of these calls turn into <Pill>work</Pill>. That's the deal.
            </h2>
            <p style={{ color: STONE }} className="mt-5 max-w-[56ch] text-[17px] leading-[1.55]">
              I co-founded Zumetrix Labs in Karachi in 2025 with my brother Omer. Since then we've shipped {PROOF.projects} projects for {PROOF.clients} clients in {PROOF.countries} countries: a ranch, a racing community, SaaS products, and a lot of service businesses that ran on WhatsApp and spreadsheets. The audit is how we meet people. Most leave with the page and nothing else, and that's fine. Some come back when the leak gets expensive enough.
            </p>
            <div className="mt-9 grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-4">
              {[[PROOF.projects, "projects shipped"], [PROOF.clients, "clients"], [PROOF.countries, "countries"], ["2025", "founded"]].map(([n, l]) => (
                <div key={l}>
                  <div style={{ fontFamily: DISPLAY }} className="text-[36px] font-bold leading-none tracking-[-0.04em] sm:text-[40px]">{n}</div>
                  <div className="mt-1.5 text-[13.5px]" style={{ color: STONE }}>{l}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================================================= REVIEWS ==== */}
      <section className="border-t" style={{ borderColor: LINE, background: CREAM }}>
        <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
          <SectionHead reduceMotion={reduceMotion} kicker="In their words" center sub="Every one is verified on the platform shown. Nothing rewritten, nothing merged.">
            {PROOF.reviews} reviews. <Pill>All</Pill> of them real.
          </SectionHead>
          <div className="mt-12 columns-1 gap-4 md:columns-2 lg:mt-16 lg:columns-3 [&>*]:mb-4">
            {visibleReviews.map((t, i) => (
              <motion.figure key={t.id} {...reveal(Math.min(i, 6) * 0.04)} className="card m-0 rounded-[20px] p-6" style={{ breakInside: "avoid" }}>
                {t.rating ? <Stars /> : null}
                <blockquote className="m-0 mt-3 text-[15.5px] leading-[1.6]">“{t.quote}”</blockquote>
                <figcaption className="mt-4 flex items-center justify-between gap-3 text-[13px]">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{t.author}</div>
                    <div className="truncate" style={{ color: STONE }}>{t.role}{t.repeatClient ? " · Repeat client" : ""}</div>
                  </div>
                  {t.platform && (<div className="flex flex-none items-center gap-1.5 font-medium" style={{ color: STONE }}><PlatformIcon platform={t.platform} size={13} />{t.platform}</div>)}
                </figcaption>
              </motion.figure>
            ))}
          </div>
          {!showAllReviews && reviews.length > 6 && (
            <div className="mt-6 flex justify-center">
              <Btn kind="white" onClick={() => { setShowAllReviews(true); trackEvent("audit_reviews_expand"); }}>Show all {reviews.length}<ChevronDown size={15} strokeWidth={2.5} /></Btn>
            </div>
          )}
        </div>
      </section>

      {/* ===================================================== FAQ ==== */}
      <section id="faq" className="mx-auto max-w-[1240px] scroll-mt-16 px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <SectionHead reduceMotion={reduceMotion} kicker="Before you book">
            The questions people ask <Pill>first</Pill>.
          </SectionHead>
          <motion.div {...reveal(0.06)} className="divide-y rounded-[20px] border" style={{ borderColor: LINE }}>
            {FAQ.map((item, i) => {
              const open = openFaq === i;
              return (
                <div key={item.q} style={{ borderColor: LINE }}>
                  <button type="button" onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-[16.5px] font-semibold">
                    {item.q}
                    <span className="grid h-7 w-7 flex-none place-items-center rounded-full transition-transform duration-200" style={{ background: open ? INK : CREAM, color: open ? "#fff" : INK, transform: open ? "rotate(45deg)" : "none" }}>
                      <span className="block text-[18px] leading-none" aria-hidden="true">+</span>
                    </span>
                  </button>
                  <div className="grid transition-[grid-template-rows] duration-300 ease-out" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}>
                    <div className="overflow-hidden"><p className="px-6 pb-6 text-[15.5px] leading-[1.65]" style={{ color: STONE }}>{item.a}</p></div>
              </div>
                </div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* =============================================== FINAL ASK ==== */}
      <section className="px-5 pb-5 sm:px-8">
        <div className="on-dark mx-auto max-w-[1240px] overflow-hidden rounded-[28px] px-6 py-16 text-center sm:py-24" style={{ background: INK, color: "#fff" }}>
          <motion.div {...reveal()}>
            <h2 style={{ fontFamily: DISPLAY }} className="!text-white mx-auto max-w-[16ch] text-[40px] font-bold leading-[0.96] tracking-[-0.045em] sm:text-[64px] lg:text-[80px]">
              Thirty minutes. <Pill dark>Three</Pill> leaks. In writing.
            </h2>
            <p className="mx-auto mt-6 max-w-[44ch] text-[17px] leading-[1.5]" style={{ color: "rgba(255,255,255,0.7)" }}>Free, no pitch, and the page is yours whatever you decide.</p>
            <div className="mt-9 flex justify-center"><Btn size="lg" kind="white" onClick={() => scrollTo(checkRef.current, "final")}>Start the 60-second check<ArrowRight size={17} strokeWidth={2.5} /></Btn></div>
          </motion.div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1240px] flex-col gap-3 px-5 py-8 text-[12.5px] sm:flex-row sm:items-center sm:justify-between sm:px-8" style={{ color: STONE }}>
        <div><span style={{ fontFamily: DISPLAY, color: INK }} className="font-bold">Zia Hussain</span> · Co-founder, Zumetrix Labs · Karachi, working worldwide</div>
        <div className="flex gap-5"><span>hello@zumetrix.com</span><a href="/privacy-policy" className="u">Privacy</a></div>
      </footer>

      {/* sticky CTA, phones only, only when no other CTA is on screen */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center px-5 pb-[max(14px,env(safe-area-inset-bottom))] transition-all duration-300 lg:hidden" style={{ opacity: stickyHidden ? 0 : 1, transform: stickyHidden ? "translateY(12px)" : "none", pointerEvents: stickyHidden ? "none" : "auto" }} aria-hidden={stickyHidden}>
        <Btn size="lg" className="w-full max-w-[420px] shadow-[0_18px_40px_-14px_rgba(20,18,16,0.6)]" onClick={() => scrollTo(checkRef.current, "sticky")} tabIndex={stickyHidden ? -1 : 0}>Start the 60-second check<ArrowRight size={17} strokeWidth={2.5} /></Btn>
      </div>

      {phase === "failed" && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-6" role="dialog" aria-modal="true" aria-labelledby="audit-fail-title">
          <div className="w-full max-w-[420px] rounded-[20px] bg-white p-7">
            <h3 id="audit-fail-title" style={{ fontFamily: DISPLAY }} className="text-[22px] font-bold tracking-[-0.02em]">That didn't send.</h3>
            <p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{error} Your answers are still here. Try once more, or email me at <span className="font-semibold" style={{ color: INK }}>hello@zumetrix.com</span>.</p>
            <div className="mt-6"><Btn onClick={() => setPhase("verdict")}>Try again</Btn></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditPage;
