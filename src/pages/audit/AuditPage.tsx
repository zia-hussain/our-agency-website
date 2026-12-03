import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Pause, Play, Star, Volume2, VolumeX } from "lucide-react";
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
 * Built editorially, the way Linear and Stripe build theirs: open
 * typography with hairline rules instead of boxed cards, big numerals with
 * short labels, left-aligned, and one artefact doing the convincing — here
 * the audit page itself, rendered as the piece of paper someone receives,
 * with Zia's handwritten note on it. The copy is first person and sounds
 * like a person; the highlight pill appears exactly once.
 *
 * Order: hero → the document → signs this is you → Josh's result → how it
 * works → the 60-second check (answers before it asks; then a two-field ask;
 * then Calendly on the same card) → who I am → reviews → FAQ → final ask.
 *
 * Own shell (no site nav/footer/copper). Noindex by design.
 */

// ---------- tokens (scoped) ----------
const WHITE = "#FFFFFF";
const CREAM = "#F6F3EE";
const INK = "#141210";
const ORANGE = "#EC5B2B";
const STONE = "#6B655D";
const LINE = "rgba(20,18,16,0.12)";
const GREEN = "#2FB36B";
const DISPLAY = '"Funnel Display", ui-sans-serif, system-ui, -apple-system, sans-serif';
const SANS = '"Funnel Sans", ui-sans-serif, system-ui, -apple-system, sans-serif';
const HAND = '"Caveat", "Segoe Print", cursive';
const EASE = [0.22, 1, 0.36, 1] as const;

// Claims. "countries" must be counted from real order history before it
// goes public; the bio and this page say the same number.
const PROOF = { countries: "20+", reviews: "80+", upwork: "5.0", projects: "60+", clients: "50+" };

// Zia's 40-second vertical: drop the file at this path and the floating
// card swaps from the portrait to the film automatically.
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

const VERDICT: Record<string, { leak: string; why: string }> = {
  manual: { leak: "handoffs and double entry", why: "The same job gets typed into two or three places, and the handoff between people is where it stalls. It's the most common leak I see and usually the cheapest one to close." },
  stuck: { leak: "software nobody trusts", why: "When a tool is half-finished or half-adopted, people quietly rebuild the process around it in spreadsheets. You end up paying for the tool and for the workaround." },
  none: { leak: "the business living in one head", why: "Nothing breaks until that person is off. Then everything does. The fix is rarely more software. It starts with getting the process out of their head and onto a page." },
  unsure: { leak: "hidden handoffs", why: "When it isn't obvious where the time goes, it's almost always the gaps between steps, not the steps themselves. That's exactly what the call is for." },
};

const SITUATION_FOR_LEAK: Record<string, string> = {
  manual: "A workflow runs on people and spreadsheets",
  stuck: "A product exists (live, stuck, or inherited)",
  none: "Nothing is built yet",
  unsure: "Not sure",
};

const FAQ = [
  { q: "Is it actually free?", a: "Yes. Thirty minutes, no invoice, no obligation. Some of these calls turn into work for Zumetrix. Most of them don't, and those people leave with the page and remember who gave it to them. I'm fine with that trade." },
  { q: "Who am I actually talking to?", a: "Me. Not a sales rep, not a junior. If your biggest leak sits deep in automation, my co-founder Omer joins, because he builds that side and he'll ask better questions than I will." },
  { q: "We don't have any software yet. Is this still for us?", a: "Especially for you. Most of the businesses I talk to run on WhatsApp, spreadsheets and one person's memory. We find where that breaks first, and whether software is even the right fix. Sometimes it isn't, and I'll say so." },
  { q: "What happens after the call?", a: "Within 24 hours you get the one-pager. If one of the leaks is worth fixing, I'll tell you what it would take: a fixed-scope sprint, a longer build, or nothing. There's no follow-up sequence and nobody chases you." },
  { q: "What do you need from me?", a: "Thirty minutes and honesty about how things really run, not how they're supposed to. If you can share a screen or a number or two, it helps. It isn't required." },
];

type Phase = "check" | "verdict" | "submitting" | "booked" | "failed";
interface Answers { runsOn: string; leak: string; team: string }

// ---------- small pieces ----------
const Pill: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="hlp inline-flex items-center gap-[0.26em] rounded-full px-[0.4em] py-[0.02em] align-baseline leading-[1.05]" style={{ background: "rgba(236,91,43,0.13)", color: INK }}>
    <span className="inline-block h-[0.32em] w-[0.32em] flex-none rounded-full" style={{ background: ORANGE }} />
    {children}
  </span>
);

const Stars: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <span className="inline-flex gap-[2px]" aria-label="5 stars" style={{ color: ORANGE }}>
    {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} className="fill-current" strokeWidth={0} />)}
  </span>
);

const Index: React.FC<{ n: string; children?: React.ReactNode }> = ({ n, children }) => (
  <div className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: STONE }}>
    <span style={{ fontFamily: DISPLAY, color: ORANGE }}>{n}</span>
    {children && <><span className="h-px w-6" style={{ background: LINE }} />{children}</>}
  </div>
);

const Btn: React.FC<{ children: React.ReactNode; onClick?: () => void; kind?: "ink" | "ghost" | "white"; size?: "md" | "lg"; type?: "button" | "submit"; disabled?: boolean; innerRef?: React.Ref<HTMLButtonElement>; tabIndex?: number; className?: string }> =
  ({ children, onClick, kind = "ink", size = "md", type = "button", disabled, innerRef, tabIndex, className = "" }) => {
    const style: React.CSSProperties = kind === "ink" ? { background: INK, color: "#fff" } : kind === "white" ? { background: "#fff", color: INK } : { background: "transparent", color: INK, boxShadow: `inset 0 0 0 1px ${LINE}` };
    return (
      <button ref={innerRef} type={type} onClick={onClick} disabled={disabled} tabIndex={tabIndex} className={`btn btn-${kind} inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold disabled:cursor-wait disabled:opacity-80 ${size === "lg" ? "h-[54px] px-7 text-[16px]" : "h-[42px] px-5 text-[14.5px]"} ${className}`} style={style}>
        {children}
      </button>
    );
  };

const revealProps = (reduceMotion: boolean | null, delay = 0) =>
  reduceMotion ? {} : { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.2 }, transition: { duration: 0.6, delay, ease: EASE } };

const Choice: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode }> = ({ on, onClick, children }) => (
  <button type="button" onClick={onClick} aria-pressed={on} className="chip flex w-full items-center justify-between gap-3 rounded-[12px] px-4 py-3.5 text-left text-[14.5px] font-medium leading-snug" style={{ boxShadow: `inset 0 0 0 1px ${on ? INK : LINE}`, background: on ? INK : WHITE, color: on ? "#fff" : INK }}>
    {children}
    <span className="grid h-5 w-5 flex-none place-items-center rounded-full" style={{ background: on ? ORANGE : "rgba(20,18,16,0.06)", color: "#fff" }}>{on && <Check size={12} strokeWidth={3} />}</span>
  </button>
);

// ---------- the document: the page someone actually receives ----------
const DOC = {
  client: "Northline Cleaning Ltd",
  meta: "14 staff · UK · runs on WhatsApp and Excel",
  kpis: [
    { k: "$3,500", u: "a month", l: "leaking across three places" },
    { k: "35 hrs", u: "a month", l: "of people's time" },
    { k: "3 wks", u: "", l: "to close all three" },
  ],
  leaks: [
    { n: "01", name: "Every job is typed in three places", cost: "$1,100 / mo", pct: 32, detail: "Intake on WhatsApp, re-typed into the schedule, re-typed again for the invoice. About 26 hours a month of the office manager, plus the errors.", fix: "One intake form feeding the schedule and the invoice", time: "2 weeks" },
    { n: "02", name: "Invoices go out on Fridays, late", cost: "$2,400 / mo", pct: 68, detail: "One person batches them weekly. The average invoice leaves 6 days after the job and is paid 31 days after that.", fix: "Invoice generated the moment a job is marked done", time: "3 days" },
    { n: "03", name: "The owner is the dispatcher", cost: "9 hrs / mo", pct: 14, detail: "Clients call to ask where the team is because nobody can see arrival times. The owner is the dashboard.", fix: "Automated 'on the way' message from the schedule", time: "1 day" },
  ],
};

const AuditDocument: React.FC = () => (
  <div className="doc relative bg-white px-6 py-7 sm:px-10 sm:py-10 lg:px-14 lg:py-12" style={{ boxShadow: "0 1px 1px rgba(20,18,16,0.04), 0 2px 6px rgba(20,18,16,0.04), 0 50px 90px -40px rgba(20,18,16,0.35), inset 0 0 0 1px rgba(20,18,16,0.06)", borderRadius: 6 }}>
    <div className="flex items-start justify-between gap-6 text-[12px]" style={{ color: STONE }}>
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-md text-[11px] font-bold text-white" style={{ background: INK, fontFamily: DISPLAY }}>Z</span>
        <span className="font-semibold" style={{ color: INK }}>Zia Hussain</span><span>· Zumetrix Labs</span>
      </div>
      <div className="text-right">Audit · prepared 24 hours after the call</div>
    </div>

    <div className="mt-8 lg:mt-10">
      <div className="text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: STONE }}>Prepared for {DOC.client}</div>
      <h3 style={{ fontFamily: DISPLAY }} className="mt-2 text-[34px] font-bold leading-[0.98] tracking-[-0.035em] sm:text-[48px] lg:text-[56px]">Where you lose money</h3>
      <div className="mt-3 text-[14px]" style={{ color: STONE }}>{DOC.meta}</div>
    </div>

    <div className="mt-8 grid grid-cols-1 gap-y-5 border-t sm:grid-cols-3 sm:gap-x-8" style={{ borderColor: LINE }}>
      {DOC.kpis.map((k) => (
        <div key={k.l} className="pt-5">
          <div style={{ fontFamily: DISPLAY }} className="text-[34px] font-bold leading-none tracking-[-0.035em] sm:text-[38px]">{k.k}{k.u && <span className="text-[15px] font-medium" style={{ color: STONE }}> {k.u}</span>}</div>
          <div className="mt-1.5 text-[13px]" style={{ color: STONE }}>{k.l}</div>
        </div>
      ))}
    </div>

    <div className="mt-10 flex items-baseline justify-between border-t pt-5" style={{ borderColor: LINE }}>
      <div className="text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: STONE }}>The three leaks</div>
      <div className="text-[11.5px]" style={{ color: STONE }}>bar = share of the monthly loss</div>
    </div>
    <ol>
      {DOC.leaks.map((l, i) => (
        <li key={l.n} className="relative grid gap-x-6 py-5 sm:grid-cols-[40px_1fr]" style={{ borderTop: i ? `1px solid ${LINE}` : "none" }}>
          <div style={{ fontFamily: DISPLAY, color: ORANGE }} className="text-[14px] font-bold sm:pt-[3px]">{l.n}</div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <div style={{ fontFamily: DISPLAY }} className="text-[19px] font-bold leading-tight tracking-[-0.02em] sm:text-[21px]">{l.name}</div>
              <div style={{ fontFamily: DISPLAY }} className="text-[17px] font-bold tracking-[-0.02em]">{l.cost}</div>
            </div>
            <div className="mt-3 h-[5px] w-full overflow-hidden rounded-full" style={{ background: CREAM }}>
              <motion.div initial={{ width: 0 }} whileInView={{ width: `${l.pct}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE, delay: 0.15 + i * 0.1 }} className="h-full rounded-full" style={{ background: ORANGE }} />
            </div>
            <p className="mt-3 max-w-[62ch] text-[14px] leading-[1.55]" style={{ color: STONE }}>{l.detail}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
              <span className="inline-flex items-center gap-1.5"><Check size={12} strokeWidth={3} style={{ color: GREEN }} /><span className="font-medium">Fix:</span> {l.fix}</span>
              <span className="rounded-full px-2 py-0.5 text-[12px] font-semibold" style={{ background: CREAM }}>{l.time}</span>
            </div>
          </div>
          {i === 1 && (
            <div className="pointer-events-none absolute left-full top-2 ml-[72px] hidden w-[230px] rotate-[-3deg] lg:block" aria-hidden="true">
              <div style={{ fontFamily: HAND, color: ORANGE }} className="text-[25px] leading-[1.05]">← this one is the cash problem, not the time problem</div>
            </div>
          )}
        </li>
      ))}
    </ol>

    <div className="mt-6 border-t pt-5" style={{ borderColor: LINE }}>
      <div className="text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: STONE }}>If you fix them</div>
      <div className="mt-3 grid grid-cols-[72px_1fr] gap-x-3 gap-y-2 text-[12.5px]">
        {[["Week 1", 0, 34, "Intake form"], ["Week 1–2", 10, 55, "Invoice on completion"], ["Week 3", 68, 100, "On-the-way messages"]].map(([w, a, b, t]) => (
          <React.Fragment key={String(t)}>
            <div style={{ color: STONE }}>{w}</div>
            <div className="relative h-6 rounded-md" style={{ background: CREAM }}>
              <div className="absolute inset-y-0 flex items-center rounded-md px-2.5 text-[11.5px] font-semibold text-white" style={{ left: `${a}%`, right: `${100 - Number(b)}%`, background: INK }}>{t}</div>
            </div>
          </React.Fragment>
        ))}
      </div>
    </div>
    <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t pt-4 text-[11.5px]" style={{ borderColor: LINE, color: STONE }}>
      <div>Worked example. The business is a composite and the figures are typical, not a specific client's.</div>
      <div style={{ fontFamily: HAND, color: INK }} className="text-[22px] leading-none">— Zia</div>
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
    <div className={`relative overflow-hidden rounded-[22px] ${className}`} style={{ aspectRatio: "9 / 16", background: CREAM, boxShadow: "0 30px 60px -24px rgba(20,18,16,0.5), 0 0 0 1px rgba(20,18,16,0.06)" }}>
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
          <div className="absolute inset-0" style={{ background: "radial-gradient(120% 70% at 50% 100%, rgba(236,91,43,0.26), transparent 60%)" }} />
          <img src="/profile_images/zia-cutout.webp" alt="Zia Hussain" width={900} height={809} loading="lazy" decoding="async" className="absolute inset-x-0 bottom-0 w-full object-contain object-bottom" style={{ height: "60%", filter: "drop-shadow(0 16px 24px rgba(20,18,16,0.25))" }} />
          <div className="absolute inset-x-5 top-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-semibold" style={{ color: INK }}>
              <span className="dot relative block h-1.5 w-1.5 rounded-full" style={{ background: GREEN }} />Zia · Co-founder
            </div>
            <p style={{ fontFamily: HAND, color: INK }} className="mt-4 text-[26px] leading-[1.05]">I read every one of these myself. No team, no template.</p>
          </div>
        </>
      )}
    </div>
  );
};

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
    <div className="relative overflow-hidden rounded-[18px] bg-black" style={{ aspectRatio: "16 / 9", boxShadow: "0 40px 80px -30px rgba(0,0,0,0.6)" }}>
      <video ref={ref} poster={film.poster} preload="metadata" playsInline muted={muted} onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} className="absolute inset-0 h-full w-full object-cover" crossOrigin="anonymous">
        <source src={film.src} type="video/mp4" />
        <track kind="captions" srcLang="en" label="English" src={film.captionsSrc} default />
      </video>
      {!playing && (
        <button type="button" onClick={toggle} aria-label="Play Josh's film" className="absolute inset-0 grid place-items-center">
          <span className="btn inline-flex items-center gap-3 rounded-full bg-white py-2 pl-5 pr-2 text-[15px] font-semibold" style={{ color: INK, boxShadow: "0 18px 40px -16px rgba(0,0,0,0.6)" }}>
            Play · 1:26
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
      metadata: { situation: SITUATION_FOR_LEAK[answers.leak] || "Not sure", projectType: "Free audit · where you lose money", audit: { ...answers, business: contact.business.trim(), verdict: verdict?.leak, hours: team?.hours }, owner: "Zia", marketingConsent: false },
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
  const pull = useMemo(() => {
    const byAuthor = (name: string) => reviews.find((t) => t.author.toLowerCase().startsWith(name));
    return [byAuthor("nathan"), byAuthor("james")].filter(Boolean) as typeof reviews;
  }, [reviews]);
  const listReviews = useMemo(() => reviews.filter((t) => !pull.includes(t) && !t.author.toLowerCase().startsWith("josh")), [reviews, pull]);
  const visibleList = showAllReviews ? listReviews : listReviews.slice(0, 8);
  const stickyHidden = checkInView || heroCtaInView || phase === "booked";
  const reveal = (delay = 0) => revealProps(reduceMotion, delay);

  const field = "w-full rounded-[12px] bg-white px-4 py-3.5 text-[15px] leading-snug outline-none transition-shadow duration-150 placeholder:text-[#9A9289]";
  const fieldStyle = (bad: boolean): React.CSSProperties => ({ fontFamily: SANS, color: INK, boxShadow: `inset 0 0 0 1px ${bad ? ORANGE : "rgba(20,18,16,0.16)"}` });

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
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@600;700;800&family=Funnel+Sans:wght@400;500;600;700&family=Caveat:wght@500;600&display=swap" />
        <meta name="theme-color" content={WHITE} />
        <style>{`
          .zia-audit ::selection { background: ${ORANGE}; color: #fff; }
          .zia-audit h1, .zia-audit h2, .zia-audit h3 { color: ${INK} !important; cursor: auto; scroll-margin-top: 24px; }
          .zia-audit .on-dark h2, .zia-audit .on-dark h3 { color: #fff !important; }
          .zia-audit .hlp { -webkit-box-decoration-break: clone; box-decoration-break: clone; }
          .zia-audit .btn { transition: transform .18s cubic-bezier(.22,1,.36,1), background-color .18s ease, box-shadow .25s ease; }
          .zia-audit .btn:hover { transform: translateY(-1px); }
          .zia-audit .btn:active { transform: translateY(0); }
          .zia-audit .btn-ink:hover { background: #000 !important; box-shadow: 0 14px 30px -14px rgba(20,18,16,.55); }
          .zia-audit .btn-ghost:hover { background: ${CREAM} !important; }
          .zia-audit .btn-white:hover { background: ${CREAM} !important; }
          .zia-audit .chip { transition: box-shadow .15s ease, background-color .15s ease, color .15s ease; }
          .zia-audit .chip:hover { box-shadow: inset 0 0 0 1px rgba(20,18,16,.45); }
          .zia-audit input:focus { box-shadow: inset 0 0 0 1.5px ${INK} !important; }
          .zia-audit video::cue { background: rgba(0,0,0,.55); color: #fff; font-family: ${SANS}; font-size: 15px; }
          .zia-audit a.u { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1px; }
          .zia-audit .rule { border-top: 1px solid ${LINE}; }
          @media (prefers-reduced-motion: no-preference) {
            .zia-audit .dot::after { content: ""; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid rgba(47,179,107,.35); animation: zia-pulse 2s ease-out infinite; }
            @keyframes zia-pulse { 0% { transform: scale(.7); opacity: 1 } 100% { transform: scale(1.6); opacity: 0 } }
          }
        `}</style>
      </Helmet>

      {/* ======================================================= NAV ==== */}
      <header className="sticky top-0 z-30 transition-[background-color,box-shadow] duration-300" style={{ background: scrolled ? "rgba(255,255,255,0.88)" : "transparent", backdropFilter: scrolled ? "saturate(180%) blur(14px)" : undefined, WebkitBackdropFilter: scrolled ? "saturate(180%) blur(14px)" : undefined, boxShadow: scrolled ? `0 1px 0 ${LINE}` : "none" }}>
        <div className="mx-auto flex h-[64px] max-w-[1200px] items-center justify-between px-5 sm:px-8">
          <a href="#top" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-[9px] text-[14px] font-bold text-white" style={{ background: INK, fontFamily: DISPLAY }}>Z</span>
            <span style={{ fontFamily: DISPLAY }} className="text-[16px] font-bold tracking-[-0.02em]">Zia Hussain</span>
            <span className="hidden text-[13px] sm:inline" style={{ color: STONE }}>· Zumetrix Labs</span>
          </a>
          <div className="flex items-center gap-4">
            <a href="#faq" className="hidden text-[14px] font-medium sm:inline">Questions</a>
            <Btn onClick={() => scrollTo(checkRef.current, "nav")}>Get my free audit</Btn>
          </div>
        </div>
      </header>

      {/* ====================================================== HERO ==== */}
      <section id="top" className="mx-auto max-w-[1200px] px-5 pt-10 sm:px-8 sm:pt-16 lg:pt-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_300px] lg:items-end lg:gap-16">
          <div>
            <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
              <Index n="Free audit">30 minutes · In writing · No pitch</Index>
            </motion.div>
            <motion.h1 initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.05, ease: EASE }} style={{ fontFamily: DISPLAY }} className="mt-6 max-w-[11ch] text-[52px] font-bold leading-[0.94] tracking-[-0.045em] sm:text-[80px] lg:text-[108px]">
              Find where your business <Pill>leaks</Pill> money.
            </motion.h1>
            <motion.p initial={reduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.14, ease: EASE }} className="mt-8 max-w-[52ch] text-[18px] leading-[1.5] sm:text-[21px]" style={{ color: STONE }}>
              I'm Zia. I run Zumetrix Labs with my brother. This is the one free thing I do: thirty minutes on a call, and you get a page back with the three places your business is losing money, a number on each, and what it would take to fix them. You can take that page anywhere.
            </motion.p>
            <motion.div initial={reduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.22, ease: EASE }} className="mt-9 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <Btn size="lg" innerRef={heroCtaRef} onClick={() => scrollTo(checkRef.current, "hero")}>Start the 60-second check<ArrowRight size={17} strokeWidth={2.5} /></Btn>
              <Btn size="lg" kind="ghost" onClick={() => scrollTo(proofRef.current, "hero-proof")}><Play size={13} className="fill-current" strokeWidth={0} />Hear it from a client</Btn>
            </motion.div>
            <motion.ul initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.4 }} className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-2 text-[13.5px] font-medium">
              <li className="flex items-center gap-2"><PlatformIcon platform="Upwork" size={14} />{PROOF.upwork} on Upwork</li>
              <li className="flex items-center gap-2"><Stars />{PROOF.reviews} five-star reviews</li>
              <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full" style={{ background: ORANGE }} />Owners in {PROOF.countries} countries</li>
            </motion.ul>
          </div>
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3, ease: EASE }} className="mx-auto w-[220px] lg:w-full">
            <ZiaCard />
          </motion.div>
        </div>
      </section>

      {/* ================================================ THE PAGE ==== */}
      <section className="mx-auto max-w-[1200px] px-5 pt-20 sm:px-8 lg:pt-28">
        <motion.div {...reveal()} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Index n="01">What you get</Index>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 max-w-[16ch] text-[36px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[52px]">This is the page. Not a deck, not a proposal.</h2>
          </div>
          <p className="max-w-[40ch] text-[16px] leading-[1.55] sm:text-right" style={{ color: STONE }}>You get it within 24 hours of the call. Here's one, written for the kind of business I talk to most weeks.</p>
        </motion.div>
        <motion.div initial={reduceMotion ? false : { opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.9, ease: EASE }} className="relative mt-10 lg:mt-14">
          <div className="pointer-events-none absolute inset-x-10 bottom-0 top-1/2" style={{ background: "radial-gradient(60% 60% at 50% 60%, rgba(236,91,43,0.10), transparent 70%)" }} />
          <div className="relative mx-auto max-w-[920px]"><AuditDocument /></div>
        </motion.div>
      </section>

      {/* ============================================ SOUND FAMILIAR ==== */}
      <section className="mx-auto max-w-[1200px] px-5 pt-24 sm:px-8 lg:pt-32">
        <div className="grid gap-10 lg:grid-cols-[360px_1fr] lg:gap-20">
          <motion.div {...reveal()}>
            <Index n="02">Is this you?</Index>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[36px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[48px]">If one of these makes you wince, keep reading.</h2>
            <p className="mt-5 text-[16px] leading-[1.55]" style={{ color: STONE }}>If none of them do, I'm probably not your guy, and that's fine. This page isn't for everyone.</p>
          </motion.div>
          <div>
            {[
              "Someone on your team retypes the same job into two or three places, and everyone's used to it.",
              "You're the only person who knows how the whole thing actually works. Holidays are a problem.",
              "Invoices go out late because one person does them all on Fridays, and cash is always a week behind.",
              "You bought software last year. It's still paid for. Nobody really uses it.",
            ].map((line, i) => (
              <motion.div key={line} {...reveal(i * 0.05)} className="rule grid grid-cols-[48px_1fr] gap-4 py-6 sm:grid-cols-[64px_1fr] sm:py-7">
                <div style={{ fontFamily: DISPLAY, color: ORANGE }} className="text-[22px] font-bold leading-none tracking-[-0.03em] sm:text-[26px]">0{i + 1}</div>
                <p style={{ fontFamily: DISPLAY }} className="text-[20px] font-semibold leading-[1.25] tracking-[-0.02em] sm:text-[26px]">{line}</p>
              </motion.div>
            ))}
            <div className="rule" />
          </div>
        </div>
      </section>

      {/* ================================================== PROOF ==== */}
      <section ref={proofRef} className="on-dark mt-24 scroll-mt-16 lg:mt-32" style={{ background: INK, color: "#fff" }}>
        <div className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1fr] lg:gap-20">
            <motion.div {...reveal()}>
              <Index n="03"><span style={{ color: "rgba(255,255,255,0.6)" }}>One result, in his words</span></Index>
              <blockquote style={{ fontFamily: DISPLAY }} className="mt-6 text-[34px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[48px] lg:text-[56px]">
                “It took them three weeks, after I'd tried for two years.”
              </blockquote>
              <div className="mt-7 flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full text-[14px] font-bold" style={{ background: "rgba(255,255,255,0.12)", fontFamily: DISPLAY }}>JN</span>
                <div>
                  <div className="text-[15px] font-semibold">Josh Nyce</div>
                  <div className="text-[13.5px]" style={{ color: "rgba(255,255,255,0.6)" }}>Founder, Fast Track · US · verified on Trustpilot</div>
                </div>
              </div>
              <p className="mt-7 max-w-[48ch] text-[16px] leading-[1.6]" style={{ color: "rgba(255,255,255,0.7)" }}>
                Fast Track is a racing community app. Josh's previous team spent two years on it and never got it running. Not every rescue goes like this, and time elapsed isn't a diagnosis. But it's what an audit is for: finding out which problem you actually have.
              </p>
            </motion.div>
            <motion.div {...reveal(0.1)}><ProofFilm /></motion.div>
          </div>
        </div>
      </section>

      {/* ============================================ HOW IT WORKS ==== */}
      <section className="mx-auto max-w-[1200px] px-5 pt-24 sm:px-8 lg:pt-32">
        <motion.div {...reveal()}>
          <Index n="04">How it works</Index>
          <h2 style={{ fontFamily: DISPLAY }} className="mt-3 max-w-[18ch] text-[36px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[52px]">Three taps, one call, one page.</h2>
        </motion.div>
        <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10 lg:mt-14">
          {[
            ["Three taps, right here", "The 60-second check below tells you where to look first, before you give me anything. If the answer is useful, keep going."],
            ["Thirty minutes with me", "We walk through how the business actually runs, not how it's supposed to. I ask the awkward questions. There's no deck."],
            ["The page, within 24 hours", "Three leaks, a number on each, the fix and roughly how long it takes. It's yours whatever you decide to do about it."],
          ].map(([t, d], i) => (
            <motion.div key={t} {...reveal(i * 0.07)} className="rule pt-6">
              <div style={{ fontFamily: DISPLAY, color: ORANGE }} className="text-[14px] font-bold">0{i + 1}</div>
              <h3 style={{ fontFamily: DISPLAY }} className="mt-4 text-[24px] font-bold leading-[1.05] tracking-[-0.03em]">{t}</h3>
              <p className="mt-3 text-[15.5px] leading-[1.55]" style={{ color: STONE }}>{d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ======================================= 60-SECOND CHECK ==== */}
      <section ref={checkRef} id="check" className="mt-24 scroll-mt-16 lg:mt-32" style={{ background: CREAM }}>
        <div className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-10 lg:grid-cols-[340px_1fr] lg:gap-16">
            <motion.div {...reveal()} className="lg:sticky lg:top-24 lg:self-start">
              <Index n="05">The 60-second check</Index>
              <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[36px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[48px]">Tell me three things and I'll tell you where to look first.</h2>
              <p className="mt-5 text-[16px] leading-[1.55]" style={{ color: STONE }}>No email needed for this part. Answer honestly; the page answers back.</p>
            </motion.div>

            <motion.div {...reveal(0.08)} className="overflow-hidden rounded-[20px] bg-white" style={{ boxShadow: "0 1px 2px rgba(20,18,16,0.04), 0 40px 80px -40px rgba(20,18,16,0.3), 0 0 0 1px rgba(20,18,16,0.06)" }}>
              <div className="p-6 sm:p-8">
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
                        <button key={o.id} type="button" onClick={() => answer("team", o.id)} aria-pressed={on} className="chip rounded-full px-4 py-2.5 text-[14px] font-medium" style={{ boxShadow: `inset 0 0 0 1px ${on ? INK : LINE}`, background: on ? INK : WHITE, color: on ? "#fff" : INK }}>{o.label}</button>
                      ); })}
                    </div>
                  </div>
                </div>
              </div>

              <div ref={resultRef} className="scroll-mt-20">
                <AnimatePresence initial={false}>
                  {phase !== "check" && verdict && (
                    <motion.div key="verdict" initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="rule">
                      <div className="p-6 sm:p-8" style={{ background: "#FFF8F5" }}>
                        <div className="text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: ORANGE }}>My read, from three taps</div>
                        <h3 style={{ fontFamily: DISPLAY }} className="mt-3 text-[28px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[36px]">Look first at {verdict.leak}.</h3>
                        <p className="mt-4 text-[16px] leading-[1.6]" style={{ color: STONE }}>{verdict.why}</p>
                        <p className="mt-3 text-[16px] leading-[1.6]">At {team?.label.toLowerCase()}, this kind of leak typically costs <span className="font-semibold">{team?.hours} hours a month</span>. The full audit puts a number on it and finds the other two.</p>
                      </div>

                      {phase !== "booked" ? (
                        <form onSubmit={submit} noValidate className="rule p-6 sm:p-8">
                          <div className="absolute -left-[9999px] top-0" aria-hidden="true">
                            <label htmlFor="audit_company_confirm">Leave this field empty</label>
                            <input id="audit_company_confirm" name="company_confirm" type="text" tabIndex={-1} autoComplete="off" value={contact.company_confirm} onChange={(e) => setContact((c) => ({ ...c, company_confirm: e.target.value }))} />
                          </div>
                          <div className="text-[16px] font-semibold">Want the full page? Tell me where to send it, then pick a time.</div>
                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <input id="audit_name" className={field} style={fieldStyle(touched && missing.includes("name"))} placeholder="Your name" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} autoComplete="name" aria-label="Your name" />
                            <input id="audit_email" type="email" inputMode="email" className={field} style={fieldStyle(touched && missing.includes("email"))} placeholder="Email" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} autoComplete="email" aria-label="Email" />
                            <input id="audit_business" className={`${field} sm:col-span-2`} style={fieldStyle(false)} placeholder="What the business does, in a few words (optional)" value={contact.business} onChange={(e) => setContact((c) => ({ ...c, business: e.target.value }))} autoComplete="organization" aria-label="What the business does (optional)" />
                            <input id="audit_whatsapp" type="tel" inputMode="tel" className={`${field} sm:col-span-2`} style={fieldStyle(false)} placeholder="WhatsApp, if you'd rather I remind you there (optional)" value={contact.whatsapp} onChange={(e) => setContact((c) => ({ ...c, whatsapp: e.target.value }))} autoComplete="tel" aria-label="WhatsApp number (optional)" />
                          </div>
                          {touched && missing.length > 0 && (
                            <p role="alert" className="mt-3 text-[13.5px] font-medium" style={{ color: ORANGE }}>{missing.includes("email") && contact.email ? "That email doesn't look right." : "I need a name and an email to send the page to."}</p>
                          )}
                          <div className="mt-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <Btn type="submit" size="lg" disabled={phase === "submitting"}>
                              {phase === "submitting" ? (<><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />One second…</>) : (<>Pick a time for the call<ArrowRight size={16} strokeWidth={2.5} /></>)}
                            </Btn>
                            <span style={{ color: STONE }} className="text-[12.5px]">Used to prepare and confirm your audit. Nothing else, ever.</span>
                          </div>
                        </form>
                      ) : (
                        <div className="rule">
                          <div className="p-6 pb-3 sm:p-8 sm:pb-4">
                            <div className="flex items-center gap-2" style={{ color: GREEN }}>
                              <span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ background: GREEN }}><Check size={12} strokeWidth={3} /></span>
                              <span className="text-[13px] font-semibold">Got it, {contact.name.trim().split(" ")[0]}. Last step.</span>
                            </div>
                            <h3 style={{ fontFamily: DISPLAY }} className="mt-3 text-[28px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[36px]">Pick a time that suits you.</h3>
                            <p style={{ color: STONE }} className="mt-2 text-[15px] leading-[1.55]">Thirty minutes, on video, in your timezone. The link lands in your inbox the moment you choose.</p>
                          </div>
                          <div className="calendly-inline-widget" data-url={calendlyUrl} style={{ minWidth: "320px", height: "700px" }} />
                          <div className="px-6 pb-6 text-center text-[12.5px] sm:px-8" style={{ color: STONE }}>
                            Calendar not loading? <a href={calendlyUrl} target="_blank" rel="noopener" className="u font-semibold" style={{ color: INK }}>Open it in a new tab</a> or email <span className="font-semibold" style={{ color: INK }}>hello@zumetrix.com</span>.
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ================================================ WHO I AM ==== */}
      <section className="mx-auto max-w-[1200px] px-5 pt-24 sm:px-8 lg:pt-32">
        <div className="grid items-start gap-12 lg:grid-cols-[400px_1fr] lg:gap-20">
          <motion.div {...reveal()} className="relative mx-auto w-full max-w-[400px]">
            <div className="relative overflow-hidden rounded-[22px]" style={{ background: CREAM, aspectRatio: "4 / 4.6" }}>
              <div className="absolute inset-0" style={{ background: "radial-gradient(100% 60% at 50% 100%, rgba(236,91,43,0.22), transparent 60%)" }} />
              <img src="/profile_images/zia-cutout.webp" alt="Zia Hussain" width={900} height={809} loading="lazy" decoding="async" className="absolute inset-x-0 bottom-0 w-full object-contain object-bottom" style={{ height: "86%", filter: "drop-shadow(0 20px 30px rgba(20,18,16,0.25))" }} />
              <div style={{ fontFamily: HAND, color: INK }} className="absolute left-5 top-5 text-[26px] leading-none">Karachi, working worldwide</div>
            </div>
          </motion.div>
          <motion.div {...reveal(0.08)}>
            <Index n="06">Why it's free, and who I am</Index>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 max-w-[18ch] text-[36px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[48px]">Some of these calls turn into work. That's the whole business model.</h2>
            <div className="mt-6 max-w-[58ch] space-y-4 text-[17px] leading-[1.6]" style={{ color: STONE }}>
              <p>I co-founded Zumetrix Labs in Karachi in 2025 with my brother Omer. He builds; I'm the one on the calls. Since then we've shipped {PROOF.projects} projects for {PROOF.clients} clients in {PROOF.countries} countries: a ranch, a racing community, a few SaaS products, and a lot of service businesses that ran on WhatsApp and spreadsheets until they didn't have to.</p>
              <p>The audit is how we meet people. Most of them take the page and nothing else, and that's fine. Some come back a few months later when the leak gets expensive enough. Either way, I'd rather you had the page.</p>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
              {[[PROOF.projects, "projects shipped"], [PROOF.clients, "clients"], [PROOF.countries, "countries"], ["2025", "founded"]].map(([n, l]) => (
                <div key={l} className="rule pt-4">
                  <div style={{ fontFamily: DISPLAY }} className="text-[38px] font-bold leading-none tracking-[-0.04em] sm:text-[44px]">{n}</div>
                  <div className="mt-2 text-[13.5px]" style={{ color: STONE }}>{l}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================================================= REVIEWS ==== */}
      <section className="mx-auto max-w-[1200px] px-5 pt-24 sm:px-8 lg:pt-32">
        <motion.div {...reveal()}>
          <Index n="07">In their words</Index>
          <h2 style={{ fontFamily: DISPLAY }} className="mt-3 max-w-[18ch] text-[36px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[52px]">{PROOF.reviews} reviews, every one verified on the platform shown.</h2>
        </motion.div>
        <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-16">
          {pull.map((t, i) => (
            <motion.figure key={t.id} {...reveal(i * 0.08)} className="rule m-0 pt-6">
              <Stars size={13} />
              <blockquote style={{ fontFamily: DISPLAY }} className="m-0 mt-4 text-[24px] font-semibold leading-[1.2] tracking-[-0.025em] sm:text-[30px]">“{t.quote}”</blockquote>
              <figcaption className="mt-5 flex items-center justify-between gap-3 text-[14px]">
                <div><span className="font-semibold">{t.author}</span><span style={{ color: STONE }}> · {t.role}{t.repeatClient ? " · repeat client" : ""}</span></div>
                {t.platform && <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: STONE }}><PlatformIcon platform={t.platform} size={13} />{t.platform}</span>}
              </figcaption>
            </motion.figure>
          ))}
        </div>
        <div className="mt-12 grid gap-x-12 lg:grid-cols-2">
          {visibleList.map((t) => (
            <div key={t.id} className="rule grid grid-cols-[1fr_auto] gap-x-6 py-5">
              <div className="min-w-0">
                <p className="text-[15px] leading-[1.55]">“{t.quote}”</p>
                <div className="mt-2 text-[13px]"><span className="font-semibold">{t.author}</span><span style={{ color: STONE }}> · {t.role}{t.repeatClient ? " · repeat client" : ""}</span></div>
              </div>
              {t.platform && <span className="mt-1 inline-flex h-fit items-center gap-1.5 whitespace-nowrap text-[12.5px] font-medium" style={{ color: STONE }}><PlatformIcon platform={t.platform} size={12} />{t.platform}</span>}
            </div>
          ))}
        </div>
        <div className="rule" />
        {!showAllReviews && listReviews.length > 8 && (
          <div className="mt-6"><Btn kind="ghost" onClick={() => { setShowAllReviews(true); trackEvent("audit_reviews_expand"); }}>Read all {reviews.length}<ArrowRight size={15} strokeWidth={2.5} /></Btn></div>
        )}
      </section>

      {/* ===================================================== FAQ ==== */}
      <section id="faq" className="mx-auto max-w-[1200px] scroll-mt-16 px-5 pt-24 sm:px-8 lg:pt-32">
        <div className="grid gap-10 lg:grid-cols-[360px_1fr] lg:gap-20">
          <motion.div {...reveal()}>
            <Index n="08">Before you book</Index>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[36px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[48px]">The questions people ask first.</h2>
          </motion.div>
          <motion.div {...reveal(0.06)}>
            {FAQ.map((item, i) => {
              const open = openFaq === i;
              return (
                <div key={item.q} className="rule">
                  <button type="button" onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 py-5 text-left text-[18px] font-semibold" style={{ fontFamily: DISPLAY, letterSpacing: "-0.01em" }}>
                    {item.q}
                    <span className="grid h-7 w-7 flex-none place-items-center rounded-full transition-transform duration-200" style={{ background: open ? INK : CREAM, color: open ? "#fff" : INK, transform: open ? "rotate(45deg)" : "none" }}><span className="block text-[18px] leading-none" aria-hidden="true">+</span></span>
                  </button>
                  <div className="grid transition-[grid-template-rows] duration-300 ease-out" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}>
                    <div className="overflow-hidden"><p className="max-w-[62ch] pb-6 text-[16px] leading-[1.65]" style={{ color: STONE }}>{item.a}</p></div>
                  </div>
                </div>
              );
            })}
            <div className="rule" />
          </motion.div>
        </div>
      </section>

      {/* =============================================== FINAL ASK ==== */}
      <section className="on-dark mt-24 lg:mt-32" style={{ background: INK, color: "#fff" }}>
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_auto] lg:items-end lg:py-28">
          <motion.div {...reveal()}>
            <h2 style={{ fontFamily: DISPLAY }} className="max-w-[14ch] text-[44px] font-bold leading-[0.94] tracking-[-0.045em] sm:text-[72px] lg:text-[88px]">I'll find the three places. You decide what to do about them.</h2>
            <p className="mt-6 max-w-[44ch] text-[17px] leading-[1.55]" style={{ color: "rgba(255,255,255,0.7)" }}>Free, no pitch, and the page is yours whatever you decide. Start with the three taps.</p>
          </motion.div>
          <motion.div {...reveal(0.1)}><Btn size="lg" kind="white" onClick={() => scrollTo(checkRef.current, "final")}>Start the 60-second check<ArrowRight size={17} strokeWidth={2.5} /></Btn></motion.div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1200px] flex-col gap-3 px-5 py-8 text-[12.5px] sm:flex-row sm:items-center sm:justify-between sm:px-8" style={{ color: STONE }}>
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
