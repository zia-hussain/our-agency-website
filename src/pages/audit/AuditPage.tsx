import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, Clock, Droplets, FileText, MessageCircle, Pause, Play, Star, Volume2, VolumeX } from "lucide-react";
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
 * Short. Five panels on a cream ground, each visibly its own section.
 * Almost no running text: one big visual the eye lands on first (Zia,
 * with floating cards around him that each show a result), the audit as a
 * bento, the 60-second check, proof, the ask. Headlines carry a small icon
 * tile inline. Everything is light: no heavy libraries beyond what the site
 * already ships, images lazy, fonts preconnected.
 *
 * Logic: three taps → verdict → name + email → Calendly inline, prefilled.
 * routeLead fires generate_lead itself. Noindex by design.
 */

// ---------- tokens ----------
const CREAM = "#F3EFE8";
const WHITE = "#FFFFFF";
const INK = "#141210";
const ORANGE = "#EC5B2B";
const STONE = "#6B655D";
const LINE = "rgba(20,18,16,0.10)";
const GREEN = "#2FB36B";
const DISPLAY = '"Funnel Display", ui-sans-serif, system-ui, -apple-system, sans-serif';
const SANS = '"Funnel Sans", ui-sans-serif, system-ui, -apple-system, sans-serif';
const EASE = [0.22, 1, 0.36, 1] as const;

const PROOF = { countries: "20+", reviews: "80+", upwork: "5.0", projects: "60+", clients: "50+" };
const HERO_VIDEO = { src: "/videos/zia-audit-intro.mp4", poster: "/images/video-posters/zia-audit-intro.jpg", captions: "/captions/zia-audit-intro.vtt" };
const ZIA_CALENDLY_URL: string = (import.meta.env.VITE_ZIA_CALENDLY_URL as string | undefined) || WEBSITE_CALENDLY_URL;

// ---------- the 60-second check ----------
const RUNS_ON = [
  { id: "chat-sheets", label: "WhatsApp + spreadsheets" },
  { id: "tools", label: "Tools that don't talk" },
  { id: "custom", label: "Software built for us" },
  { id: "mix", label: "A bit of everything" },
] as const;
const LEAKS = [
  { id: "manual", label: "People do what software should" },
  { id: "stuck", label: "We have software. Nobody trusts it" },
  { id: "none", label: "It all lives in one person's head" },
  { id: "unsure", label: "Not sure. Things take too long" },
] as const;
const TEAM = [
  { id: "s", label: "1–5", hours: "10–20" },
  { id: "m", label: "6–15", hours: "20–45" },
  { id: "l", label: "16–50", hours: "45–120" },
  { id: "xl", label: "50+", hours: "120+" },
] as const;
const VERDICT: Record<string, { leak: string; why: string }> = {
  manual: { leak: "Handoffs and double entry", why: "The same job gets typed into two or three places, and the handoff between people is where it stalls. Usually the cheapest leak to close." },
  stuck: { leak: "Software nobody trusts", why: "A half-adopted tool means people rebuild the process in spreadsheets. You pay for the tool and for the workaround." },
  none: { leak: "One person is the system", why: "Nothing breaks until that person is off. Then everything does. The fix starts with getting it out of their head." },
  unsure: { leak: "Hidden handoffs", why: "When nobody can see where the time goes, it's the gaps between steps. That's exactly what the call finds." },
};
const SITUATION_FOR_LEAK: Record<string, string> = { manual: "A workflow runs on people and spreadsheets", stuck: "A product exists (live, stuck, or inherited)", none: "Nothing is built yet", unsure: "Not sure" };

const FAQ = [
  { q: "Is it actually free?", a: "Yes. No invoice, no obligation. Some calls turn into work for Zumetrix; most don't, and you keep the page either way." },
  { q: "Who's on the call?", a: "Me. If your leak sits deep in automation, my co-founder Omer joins — he builds that side." },
  { q: "No software yet. Still for us?", a: "Especially. Most businesses I talk to run on WhatsApp and one person's memory. We find where that breaks first." },
  { q: "What happens after?", a: "The one-pager within 24 hours. If something's worth fixing, I'll say what it takes. Nobody chases you." },
];

type Phase = "check" | "verdict" | "submitting" | "booked" | "failed";
interface Answers { runsOn: string; leak: string; team: string }

// ---------- pieces ----------
// The icon tile that sits inside a headline (the PinVPN / Insura device).
const Tile: React.FC<{ icon: React.ReactNode; tone?: "orange" | "ink" }> = ({ icon, tone = "orange" }) => (
  <span className="mx-[0.12em] inline-grid h-[0.78em] w-[0.78em] translate-y-[0.06em] place-items-center rounded-[0.2em] align-baseline" style={{ background: tone === "orange" ? ORANGE : INK, color: "#fff" }}>{icon}</span>
);

const Kicker: React.FC<{ children: React.ReactNode; light?: boolean }> = ({ children, light }) => (
  <div className="text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: light ? "rgba(255,255,255,0.6)" : ORANGE }}>{children}</div>
);

const Stars: React.FC<{ size?: number }> = ({ size = 11 }) => (
  <span className="inline-flex gap-[2px]" aria-label="5 stars" style={{ color: ORANGE }}>{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} className="fill-current" strokeWidth={0} />)}</span>
);

const Btn: React.FC<{ children: React.ReactNode; onClick?: () => void; kind?: "ink" | "orange" | "white" | "ghost"; size?: "md" | "lg"; type?: "button" | "submit"; disabled?: boolean; innerRef?: React.Ref<HTMLButtonElement>; tabIndex?: number; className?: string }> =
  ({ children, onClick, kind = "ink", size = "md", type = "button", disabled, innerRef, tabIndex, className = "" }) => {
    const style: React.CSSProperties =
      kind === "ink" ? { background: INK, color: "#fff" } :
      kind === "orange" ? { background: ORANGE, color: "#fff", boxShadow: "0 10px 24px -10px rgba(236,91,43,0.7), inset 0 1px 0 rgba(255,255,255,0.25)" } :
      kind === "white" ? { background: "#fff", color: INK, boxShadow: `inset 0 0 0 1px ${LINE}` } :
      { background: "transparent", color: INK };
    return (
      <button ref={innerRef} type={type} onClick={onClick} disabled={disabled} tabIndex={tabIndex} className={`btn btn-${kind} inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold disabled:cursor-wait disabled:opacity-80 ${size === "lg" ? "h-[52px] px-6 text-[15.5px]" : "h-[40px] px-4.5 px-[18px] text-[14px]"} ${className}`} style={style}>{children}</button>
    );
  };

// A floating UI card: the device from Wingly / Insura. Each one shows a result.
const Float: React.FC<{ className?: string; delay?: number; children: React.ReactNode; dark?: boolean }> = ({ className = "", delay = 0, children, dark }) => (
  <motion.div initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, delay, ease: EASE }} className={`absolute rounded-[16px] p-3.5 ${className}`} style={{ background: dark ? INK : WHITE, color: dark ? "#fff" : INK, boxShadow: "0 24px 50px -20px rgba(20,18,16,0.35), 0 0 0 1px rgba(20,18,16,0.05)" }}>
    {children}
  </motion.div>
);

const revealProps = (reduceMotion: boolean | null, delay = 0) =>
  reduceMotion ? {} : { initial: { opacity: 0, y: 14 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.2 }, transition: { duration: 0.55, delay, ease: EASE } };

const Choice: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode }> = ({ on, onClick, children }) => (
  <button type="button" onClick={onClick} aria-pressed={on} className="chip flex w-full items-center justify-between gap-3 rounded-[12px] px-4 py-3 text-left text-[14px] font-medium leading-snug" style={{ boxShadow: `inset 0 0 0 1px ${on ? INK : LINE}`, background: on ? INK : WHITE, color: on ? "#fff" : INK }}>
    {children}<span className="grid h-5 w-5 flex-none place-items-center rounded-full" style={{ background: on ? ORANGE : "rgba(20,18,16,0.06)", color: "#fff" }}>{on && <Check size={12} strokeWidth={3} />}</span>
  </button>
);

// Zia: his film when the file exists, his portrait until then.
const ZiaVisual: React.FC = () => {
  const [hasVideo, setHasVideo] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    let alive = true;
    fetch(HERO_VIDEO.src, { method: "HEAD" }).then((r) => alive && setHasVideo(r.ok && (r.headers.get("content-type") || "").startsWith("video"))).catch(() => alive && setHasVideo(false));
    return () => { alive = false; };
  }, []);
  if (hasVideo) {
    return (
      <div className="relative mx-auto h-full w-[min(100%,300px)] overflow-hidden rounded-[26px] bg-black" style={{ aspectRatio: "9 / 16", boxShadow: "0 40px 80px -30px rgba(20,18,16,0.5)" }}>
        <video ref={ref} src={HERO_VIDEO.src} poster={HERO_VIDEO.poster} autoPlay muted={muted} loop playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" crossOrigin="anonymous"><track kind="captions" srcLang="en" label="English" src={HERO_VIDEO.captions} default /></video>
        <button type="button" onClick={() => { setMuted((m) => !m); if (muted) trackEvent("audit_hero_unmute"); }} className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full bg-white/95 py-1.5 pl-3 pr-1.5 text-[12.5px] font-semibold" style={{ color: INK }}>
          {muted ? "Tap for sound" : "Sound on"}<span className="grid h-6 w-6 place-items-center rounded-full text-white" style={{ background: muted ? ORANGE : INK }}>{muted ? <VolumeX size={12} /> : <Volume2 size={12} />}</span>
        </button>
      </div>
    );
  }
  return (
    <img src="/profile_images/zia-cutout.webp" alt="Zia Hussain" width={900} height={809} fetchpriority="high" decoding="async" className="mx-auto block h-full w-auto max-w-none object-contain object-bottom" style={{ filter: "drop-shadow(0 30px 40px rgba(20,18,16,0.28))", WebkitMaskImage: "linear-gradient(to bottom, #000 86%, transparent 100%)", maskImage: "linear-gradient(to bottom, #000 86%, transparent 100%)" }} />
  );
};

const ProofFilm: React.FC = () => {
  const film = TESTIMONIAL_FILMS.josh;
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const v = ref.current; if (!v) return;
    if (v.paused) v.play().then(() => { setPlaying(true); trackEvent("audit_proof_play"); }).catch(() => undefined); else { v.pause(); setPlaying(false); }
  };
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-black" style={{ aspectRatio: "16 / 10" }}>
      <video ref={ref} poster={film.poster} preload="none" playsInline onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} className="absolute inset-0 h-full w-full object-cover" crossOrigin="anonymous"><source src={film.src} type="video/mp4" /><track kind="captions" srcLang="en" label="English" src={film.captionsSrc} default /></video>
      <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play Josh's film"} className="absolute inset-0 grid place-items-center">
        {!playing && <span className="btn inline-flex items-center gap-3 rounded-full bg-white py-2 pl-5 pr-2 text-[15px] font-semibold" style={{ color: INK }}>Josh, 1:26<span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: ORANGE }}><Play size={14} className="ml-0.5 fill-current" strokeWidth={0} /></span></span>}
      </button>
      {playing && <button type="button" onClick={toggle} aria-label="Pause" className="absolute bottom-3 left-3 grid h-10 w-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur"><Pause size={16} className="fill-current" /></button>}
    </div>
  );
};

// ---------- page ----------
const AuditPage: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const checkRef = useRef<HTMLDivElement>(null);
  const heroCtaRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const [answers, setAnswers] = useState<Answers>({ runsOn: "", leak: "", team: "" });
  const [phase, setPhase] = useState<Phase>("check");
  const [contact, setContact] = useState({ name: "", email: "", business: "", company_confirm: "" });
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [checkInView, setCheckInView] = useState(false);
  const [heroCtaInView, setHeroCtaInView] = useState(true);
  const startedRef = useRef(false);

  useEffect(() => { trackEvent("audit_view", { source: getFirstTouch().utmSource || "direct" }); }, []);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ios: IntersectionObserver[] = [];
    if (checkRef.current) { const io = new IntersectionObserver(([e]) => setCheckInView(e.isIntersecting), { threshold: 0.12 }); io.observe(checkRef.current); ios.push(io); }
    if (heroCtaRef.current) { const io = new IntersectionObserver(([e]) => setHeroCtaInView(e.isIntersecting), { threshold: 0.5 }); io.observe(heroCtaRef.current); ios.push(io); }
    return () => ios.forEach((io) => io.disconnect());
  }, []);

  const scrollTo = (el: HTMLElement | null, from: string) => { trackEvent("audit_cta_click", { from }); el?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); };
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
    setPhase("submitting"); setError(null);
    const label = (list: readonly { id: string; label: string }[], id: string) => list.find((o) => o.id === id)?.label || id;
    const message = [contact.business.trim() ? `Business: ${contact.business.trim()}` : null, `Runs on: ${label(RUNS_ON, answers.runsOn)}`, `Leak: ${label(LEAKS, answers.leak)}`, `Team: ${label(TEAM, answers.team)} people`, `Verdict shown: ${verdict?.leak} (${team?.hours} h/month)`].filter(Boolean).join("\n");
    const result = await routeLead({
      name: contact.name.trim(), email: contact.email.trim(), message, source: "free_audit", leadType: "audit",
      metadata: { situation: SITUATION_FOR_LEAK[answers.leak] || "Not sure", projectType: "Free audit · where you lose money", audit: { ...answers, business: contact.business.trim(), verdict: verdict?.leak, hours: team?.hours }, owner: "Zia", marketingConsent: false },
    });
    if (!result.success) { setPhase("failed"); setError(result.error || "Something went wrong on our side."); trackEvent("audit_submit_failed"); return; }
    // routeLead fires generate_lead (method: lead_free_audit).
    trackEvent("audit_submitted", { leak: answers.leak, team: answers.team });
    setPhase("booked");
  };

  const calendlyUrl = useMemo(() => {
    const url = new URL(ZIA_CALENDLY_URL); const ft = getFirstTouch();
    url.searchParams.set("hide_gdpr_banner", "1"); url.searchParams.set("hide_event_type_details", "1");
    url.searchParams.set("background_color", "ffffff"); url.searchParams.set("text_color", "141210"); url.searchParams.set("primary_color", "ec5b2b");
    url.searchParams.set("name", contact.name.trim()); url.searchParams.set("email", contact.email.trim());
    url.searchParams.set("utm_source", ft.utmSource || "site"); url.searchParams.set("utm_medium", ft.utmMedium || "website"); url.searchParams.set("utm_content", "free-audit");
    if (ft.utmCampaign) url.searchParams.set("utm_campaign", ft.utmCampaign);
    return url.toString();
  }, [contact.name, contact.email]);

  useEffect(() => {
    if (phase !== "booked") return;
    const onMessage = (e: MessageEvent) => {
      const type = (e.data && (e.data as { event?: string }).event) || "";
      if (type === "calendly.event_scheduled") { trackEvent("audit_booked", { method: "calendly" }); trackEvent("schedule_consultation", { method: "calendly", source: "free-audit" }); }
    };
    window.addEventListener("message", onMessage);
    if (!document.getElementById("calendly-widget-script")) { const s = document.createElement("script"); s.id = "calendly-widget-script"; s.src = "https://assets.calendly.com/assets/external/widget.js"; s.async = true; document.body.appendChild(s); }
    const t = window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }), 80);
    return () => { window.removeEventListener("message", onMessage); window.clearTimeout(t); };
  }, [phase, reduceMotion]);

  const quotes = useMemo(() => {
    const by = (n: string) => TESTIMONIALS.find((t) => t.author.toLowerCase().startsWith(n));
    return [by("nathan"), by("james"), by("andi"), by("reema")].filter(Boolean) as typeof TESTIMONIALS;
  }, []);
  const stickyHidden = checkInView || heroCtaInView || phase === "booked";
  const reveal = (delay = 0) => revealProps(reduceMotion, delay);
  const field = "w-full rounded-[12px] bg-white px-4 py-3 text-[15px] leading-snug outline-none placeholder:text-[#9A9289]";
  const fieldStyle = (bad: boolean): React.CSSProperties => ({ fontFamily: SANS, color: INK, boxShadow: `inset 0 0 0 1px ${bad ? ORANGE : "rgba(20,18,16,0.16)"}` });

  return (
    <div className="zia-audit min-h-screen" style={{ background: CREAM, color: INK, fontFamily: SANS }}>
      <SEO title="Free audit: where your business loses money — Zia Hussain" description="A 30-minute call with Zia Hussain, co-founder of Zumetrix Labs. You leave with the three places your business loses money, in writing. Free, no pitch." url="https://zumetrix.com/audit" noIndex />
      <Helmet>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@600;700;800&family=Funnel+Sans:wght@400;500;600;700&display=swap" />
        <link rel="preload" as="image" href="/profile_images/zia-cutout.webp" />
        <meta name="theme-color" content={CREAM} />
        <style>{`
          .zia-audit ::selection { background: ${ORANGE}; color: #fff; }
          .zia-audit h1, .zia-audit h2, .zia-audit h3 { color: ${INK} !important; cursor: auto; }
          .zia-audit .on-dark h2, .zia-audit .on-dark h3 { color: #fff !important; }
          .zia-audit .panel { background: #fff; border-radius: 28px; }
          @media (max-width: 640px) { .zia-audit .panel { border-radius: 22px; } }
          .zia-audit .btn { transition: transform .18s cubic-bezier(.22,1,.36,1), background-color .18s ease, box-shadow .25s ease; }
          .zia-audit .btn:hover { transform: translateY(-1px); }
          .zia-audit .btn:active { transform: translateY(0); }
          .zia-audit .btn-ink:hover { background: #000 !important; }
          .zia-audit .btn-orange:hover { background: #D94E20 !important; }
          .zia-audit .btn-white:hover { background: ${CREAM} !important; }
          .zia-audit .chip { transition: box-shadow .15s ease, background-color .15s ease, color .15s ease; }
          .zia-audit .chip:hover { box-shadow: inset 0 0 0 1px rgba(20,18,16,.45); }
          .zia-audit input:focus { box-shadow: inset 0 0 0 1.5px ${INK} !important; }
          .zia-audit video::cue { background: rgba(0,0,0,.55); color: #fff; font-family: ${SANS}; font-size: 15px; }
          .zia-audit .grid-bg { background-image: linear-gradient(rgba(20,18,16,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(20,18,16,.05) 1px, transparent 1px); background-size: 48px 48px; mask-image: radial-gradient(70% 70% at 50% 60%, #000 30%, transparent 100%); -webkit-mask-image: radial-gradient(70% 70% at 50% 60%, #000 30%, transparent 100%); }
          @media (prefers-reduced-motion: no-preference) {
            .zia-audit .dot::after { content: ""; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid rgba(47,179,107,.35); animation: zia-pulse 2s ease-out infinite; }
            @keyframes zia-pulse { 0% { transform: scale(.7); opacity: 1 } 100% { transform: scale(1.6); opacity: 0 } }
          }
        `}</style>
      </Helmet>

      <div className="mx-auto flex max-w-[1240px] flex-col gap-3 p-3 sm:gap-4 sm:p-4">

        {/* ================================================== 1 · HERO ==== */}
        <section className="panel relative overflow-hidden">
          <div className="grid-bg pointer-events-none absolute inset-0" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%]" style={{ background: "radial-gradient(60% 70% at 50% 100%, rgba(236,91,43,0.22), transparent 70%)" }} />

          <header className="relative flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-6">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-[9px] text-[14px] font-bold text-white" style={{ background: INK, fontFamily: DISPLAY }}>Z</span>
              <span style={{ fontFamily: DISPLAY }} className="text-[16px] font-bold tracking-[-0.02em]">Zia Hussain</span>
            </div>
            <div className="flex items-center gap-2">
              <a href="#faq" className="hidden px-3 text-[14px] font-medium sm:inline">FAQ</a>
              <Btn onClick={() => scrollTo(checkRef.current, "nav")}>Get my free audit</Btn>
            </div>
          </header>

          <div className="relative px-5 pt-12 text-center sm:px-8 sm:pt-16">
            <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-semibold" style={{ boxShadow: `inset 0 0 0 1px ${LINE}` }}>
              <span className="dot relative block h-1.5 w-1.5 rounded-full" style={{ background: GREEN }} />Free · 30 minutes · No pitch
            </motion.div>
            <motion.h1 initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.05, ease: EASE }} style={{ fontFamily: DISPLAY }} className="mx-auto mt-5 max-w-[14ch] text-[42px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[64px] lg:text-[80px]">
              Find where your business<Tile icon={<Droplets size="0.52em" strokeWidth={2.5} />} />leaks money.
            </motion.h1>
            <motion.p initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.14, ease: EASE }} className="mx-auto mt-5 max-w-[40ch] text-[16.5px] leading-[1.5] sm:text-[18px]" style={{ color: STONE }}>
              Thirty minutes with me. You leave with the three leaks, in writing, with a number on each.
            </motion.p>
            <motion.div initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.22, ease: EASE }} className="mt-7 flex justify-center">
              <Btn size="lg" kind="orange" innerRef={heroCtaRef} onClick={() => scrollTo(checkRef.current, "hero")}>Start the 60-second check<ArrowRight size={17} strokeWidth={2.5} /></Btn>
            </motion.div>
          </div>

          {/* the visual: Zia, with results floating around him */}
          <div className="relative mx-auto mt-6 h-[440px] max-w-[980px] sm:mt-4 sm:h-[480px] lg:h-[520px]">
            <motion.div initial={reduceMotion ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.25, ease: EASE }} className="absolute inset-x-0 bottom-0 top-6 sm:top-4">
              <ZiaVisual />
            </motion.div>

            <Float delay={0.6} className="bottom-[64px] left-2 w-[150px] sm:bottom-auto sm:left-8 sm:top-16 sm:w-[200px] lg:left-16">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: STONE }}><Droplets size={12} style={{ color: ORANGE }} />Leak 01</div>
              <div style={{ fontFamily: DISPLAY }} className="mt-1.5 text-[15px] font-bold leading-tight">Every job typed 3 times</div>
              <div className="mt-2 flex items-baseline justify-between"><span style={{ fontFamily: DISPLAY }} className="text-[20px] font-bold tracking-[-0.03em]">$1,100</span><span className="text-[11.5px]" style={{ color: STONE }}>/ month</span></div>
              <div className="mt-1.5 h-[4px] w-full overflow-hidden rounded-full" style={{ background: CREAM }}><div className="h-full w-[32%] rounded-full" style={{ background: ORANGE }} /></div>
            </Float>

            <Float delay={0.75} dark className="bottom-[104px] right-2 w-[160px] sm:bottom-auto sm:right-8 sm:top-10 sm:w-[210px] lg:right-16">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: "rgba(255,255,255,0.6)" }}><Droplets size={12} style={{ color: ORANGE }} />Leak 02</div>
              <div style={{ fontFamily: DISPLAY }} className="mt-1.5 text-[15px] font-bold leading-tight">Invoices leave 6 days late</div>
              <div className="mt-2 flex items-baseline justify-between"><span style={{ fontFamily: DISPLAY }} className="text-[20px] font-bold tracking-[-0.03em]">$2,400</span><span className="text-[11.5px]" style={{ color: "rgba(255,255,255,0.6)" }}>/ month</span></div>
              <div className="mt-1.5 h-[4px] w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.15)" }}><div className="h-full w-[68%] rounded-full" style={{ background: ORANGE }} /></div>
            </Float>

            <Float delay={0.9} className="bottom-24 left-3 hidden w-[190px] sm:block sm:left-10 lg:bottom-28 lg:left-24">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: STONE }}><Clock size={12} style={{ color: ORANGE }} />Hours back</div>
              <div className="mt-1.5 flex items-baseline gap-1.5"><span style={{ fontFamily: DISPLAY }} className="text-[26px] font-bold leading-none tracking-[-0.03em]">35</span><span className="text-[12px]" style={{ color: STONE }}>hrs / month</span></div>
              <div className="mt-2 flex -space-x-1.5">{["#EC5B2B", "#141210", "#2FB36B", "#F3EFE8"].map((c) => <span key={c} className="h-5 w-5 rounded-full ring-2 ring-white" style={{ background: c }} />)}</div>
            </Float>

            <Float delay={1.05} className="hidden sm:block sm:bottom-20 sm:right-10 sm:w-[210px] lg:bottom-24 lg:right-24">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: STONE }}><FileText size={12} style={{ color: ORANGE }} />Your page</div>
                <span className="rounded-full px-2 py-0.5 text-[10.5px] font-bold text-white" style={{ background: GREEN }}>Ready</span>
              </div>
              <div style={{ fontFamily: DISPLAY }} className="mt-1.5 text-[15px] font-bold leading-tight">Three leaks, a number on each</div>
              <div className="mt-2 text-[11.5px]" style={{ color: STONE }}>Sent 24 hours after the call</div>
            </Float>

            <Float delay={1.2} className="bottom-3 left-1/2 w-[180px] -translate-x-1/2 sm:bottom-4 sm:w-[190px] lg:bottom-6">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-full text-white" style={{ background: INK }}><MessageCircle size={14} /></span>
                <div><div className="text-[13px] font-bold leading-tight">Call booked</div><div className="text-[11.5px]" style={{ color: STONE }}>Thu · 10:30 · 30 min</div></div>
              </div>
            </Float>
          </div>

          <ul className="relative flex flex-wrap items-center justify-center gap-x-6 gap-y-2 px-5 pb-7 pt-4 text-[13px] font-medium sm:pb-8">
            <li className="flex items-center gap-2"><PlatformIcon platform="Upwork" size={13} />{PROOF.upwork} on Upwork</li>
            <li className="flex items-center gap-2"><Stars />{PROOF.reviews} five-star reviews</li>
            <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full" style={{ background: ORANGE }} />{PROOF.countries} countries</li>
          </ul>
        </section>

        {/* ============================================ 2 · WHAT YOU GET ==== */}
        <section className="grid gap-3 sm:gap-4 lg:grid-cols-[1fr_1.1fr_1fr]">
          <motion.div {...reveal()} className="panel flex flex-col justify-between p-7 sm:p-8">
            <div>
              <Kicker>What you get</Kicker>
              <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[30px] font-bold leading-[1] tracking-[-0.035em] sm:text-[36px]">One page.<Tile icon={<FileText size="0.5em" strokeWidth={2.5} />} />Three leaks.</h2>
              <p className="mt-4 text-[15px] leading-[1.55]" style={{ color: STONE }}>A number on each, the fix, and how long it takes. Yours whatever you decide.</p>
            </div>
            <div className="mt-8 flex gap-6">
              {[["24h", "to your inbox"], ["3", "leaks, priced"], ["0", "pitch"]].map(([n, l]) => (
                <div key={l}><div style={{ fontFamily: DISPLAY }} className="text-[28px] font-bold leading-none tracking-[-0.04em]">{n}</div><div className="mt-1 text-[12px]" style={{ color: STONE }}>{l}</div></div>
              ))}
            </div>
          </motion.div>

          <motion.div {...reveal(0.06)} className="on-dark relative overflow-hidden rounded-[28px] p-7 sm:p-8" style={{ background: INK, color: "#fff" }}>
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(236,91,43,0.5), transparent)" }} />
            <div className="relative flex items-center justify-between text-[11px]" style={{ color: "rgba(255,255,255,0.55)" }}><span>Audit · Northline Cleaning</span><span>Worked example</span></div>
            <div style={{ fontFamily: DISPLAY }} className="relative mt-5 text-[13px] font-semibold uppercase tracking-[0.1em]" >Leaking</div>
            <div style={{ fontFamily: DISPLAY }} className="relative mt-1 text-[52px] font-bold leading-none tracking-[-0.045em] sm:text-[60px]">$3,500<span className="text-[18px] font-medium" style={{ color: "rgba(255,255,255,0.6)" }}> / mo</span></div>
            <ul className="relative mt-6 space-y-3 text-[13.5px]">
              {[["Every job typed in three places", "$1,100", 32], ["Invoices go out late", "$2,400", 68], ["Owner is the dispatcher", "9 hrs", 14]].map(([n, c, p]) => (
                <li key={String(n)}>
                  <div className="flex justify-between"><span>{n}</span><span style={{ fontFamily: DISPLAY }} className="font-bold">{c}</span></div>
                  <div className="mt-1.5 h-[4px] w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.14)" }}><motion.div initial={{ width: 0 }} whileInView={{ width: `${p}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE, delay: 0.2 }} className="h-full rounded-full" style={{ background: ORANGE }} /></div>
                </li>
              ))}
            </ul>
            <div className="relative mt-6 flex items-center gap-2 text-[12.5px]" style={{ color: "rgba(255,255,255,0.7)" }}><Check size={13} style={{ color: GREEN }} />All three fixed in 3 weeks</div>
          </motion.div>

          <motion.div {...reveal(0.12)} className="relative flex flex-col justify-between overflow-hidden rounded-[28px] p-7 text-white sm:p-8" style={{ background: ORANGE }}>
            <div className="pointer-events-none absolute -bottom-16 -right-16 h-56 w-56 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(255,255,255,0.25), transparent)" }} />
            <Droplets size={28} />
            <div>
              <div style={{ fontFamily: DISPLAY }} className="text-[30px] font-bold leading-[1] tracking-[-0.035em] sm:text-[36px]">From leak to fix, in writing.</div>
              <p className="mt-4 text-[14.5px] leading-[1.5]" style={{ color: "rgba(255,255,255,0.85)" }}>Three taps here. Thirty minutes on a call. The page in your inbox the next day.</p>
              <div className="mt-6"><Btn kind="white" onClick={() => scrollTo(checkRef.current, "bento")}>Start now<ArrowUpRight size={15} strokeWidth={2.5} /></Btn></div>
            </div>
          </motion.div>
        </section>

        {/* ================================================= 3 · CHECK ==== */}
        <section ref={checkRef} id="check" className="panel scroll-mt-4 p-5 sm:p-8 lg:p-10">
          <div className="grid gap-8 lg:grid-cols-[320px_1fr] lg:gap-14">
            <motion.div {...reveal()} className="lg:sticky lg:top-6 lg:self-start">
              <Kicker>The 60-second check</Kicker>
              <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[32px] font-bold leading-[1] tracking-[-0.035em] sm:text-[40px]">Three taps.<Tile icon={<Check size="0.5em" strokeWidth={3} />} tone="ink" />I'll tell you where to look first.</h2>
              <p className="mt-4 text-[15px] leading-[1.55]" style={{ color: STONE }}>No email for this part. The page answers before it asks.</p>
            </motion.div>

            <motion.div {...reveal(0.06)} className="overflow-hidden rounded-[20px]" style={{ background: CREAM }}>
              <div className="p-5 sm:p-7">
                <div className="flex flex-col gap-7">
                  {[{ q: "The business runs on", k: "runsOn" as const, opts: RUNS_ON, n: 1 }, { q: "Where it leaks", k: "leak" as const, opts: LEAKS, n: 2 }].map(({ q, k, opts, n }) => (
                    <div key={k}>
                      <div className="flex items-baseline justify-between gap-4"><span className="text-[15px] font-semibold">{q}</span><span className="whitespace-nowrap text-[12px] font-semibold" style={{ color: answers[k] ? GREEN : STONE }}>{answers[k] ? "Done" : `${n} of 3`}</span></div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">{opts.map((o) => <Choice key={o.id} on={answers[k] === o.id} onClick={() => answer(k, o.id)}>{o.label}</Choice>)}</div>
                    </div>
                  ))}
                  <div>
                    <div className="flex items-baseline justify-between gap-4"><span className="text-[15px] font-semibold">People on the team</span><span className="whitespace-nowrap text-[12px] font-semibold" style={{ color: answers.team ? GREEN : STONE }}>{answers.team ? "Done" : "3 of 3"}</span></div>
                    <div className="mt-3 flex flex-wrap gap-2">{TEAM.map((o) => { const on = answers.team === o.id; return <button key={o.id} type="button" onClick={() => answer("team", o.id)} aria-pressed={on} className="chip rounded-full px-4 py-2.5 text-[14px] font-medium" style={{ boxShadow: `inset 0 0 0 1px ${on ? INK : LINE}`, background: on ? INK : WHITE, color: on ? "#fff" : INK }}>{o.label}</button>; })}</div>
                  </div>
                </div>
              </div>

              <div ref={resultRef} className="scroll-mt-6">
                <AnimatePresence initial={false}>
                  {phase !== "check" && verdict && (
                    <motion.div key="verdict" initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
                      <div className="on-dark m-2 rounded-[16px] p-5 sm:m-3 sm:p-7" style={{ background: INK, color: "#fff" }}>
                        <Kicker light>My read, from three taps</Kicker>
                        <h3 style={{ fontFamily: DISPLAY }} className="mt-2 text-[26px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[32px]">Look first at: {verdict.leak}.</h3>
                        <p className="mt-3 text-[15px] leading-[1.55]" style={{ color: "rgba(255,255,255,0.72)" }}>{verdict.why}</p>
                        <div className="mt-4 inline-flex items-baseline gap-2 rounded-full bg-white/10 px-3.5 py-2"><span style={{ fontFamily: DISPLAY }} className="text-[22px] font-bold leading-none tracking-[-0.03em]">{team?.hours}</span><span className="text-[12.5px]" style={{ color: "rgba(255,255,255,0.7)" }}>hours a month, typically, at {team?.label} people</span></div>
                      </div>

                      {phase !== "booked" ? (
                        <form onSubmit={submit} noValidate className="p-5 pt-3 sm:p-7 sm:pt-4">
                          <div className="absolute -left-[9999px] top-0" aria-hidden="true"><label htmlFor="audit_company_confirm">Leave this field empty</label><input id="audit_company_confirm" name="company_confirm" type="text" tabIndex={-1} autoComplete="off" value={contact.company_confirm} onChange={(e) => setContact((c) => ({ ...c, company_confirm: e.target.value }))} /></div>
                          <div className="text-[15px] font-semibold">Want the full page? Where should I send it?</div>
                          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                            <input id="audit_name" className={field} style={fieldStyle(touched && missing.includes("name"))} placeholder="Your name" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} autoComplete="name" aria-label="Your name" />
                            <input id="audit_email" type="email" inputMode="email" className={field} style={fieldStyle(touched && missing.includes("email"))} placeholder="Email" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} autoComplete="email" aria-label="Email" />
                            <input id="audit_business" className={`${field} sm:col-span-2`} style={fieldStyle(false)} placeholder="What the business does (optional)" value={contact.business} onChange={(e) => setContact((c) => ({ ...c, business: e.target.value }))} autoComplete="organization" aria-label="What the business does (optional)" />
                          </div>
                          {touched && missing.length > 0 && <p role="alert" className="mt-3 text-[13.5px] font-medium" style={{ color: ORANGE }}>{missing.includes("email") && contact.email ? "That email doesn't look right." : "I need a name and an email to send the page to."}</p>}
                          <div className="mt-4 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <Btn type="submit" size="lg" kind="orange" disabled={phase === "submitting"}>{phase === "submitting" ? (<><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />One second…</>) : (<>Pick a time for the call<ArrowRight size={16} strokeWidth={2.5} /></>)}</Btn>
                            <span style={{ color: STONE }} className="text-[12px]">Used to prepare your audit. Nothing else.</span>
                          </div>
                        </form>
                      ) : (
                        <div>
                          <div className="p-5 pb-2 sm:p-7 sm:pb-3">
                            <div className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: GREEN }}><span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ background: GREEN }}><Check size={12} strokeWidth={3} /></span>Got it, {contact.name.trim().split(" ")[0]}. Last step.</div>
                            <h3 style={{ fontFamily: DISPLAY }} className="mt-2 text-[26px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[32px]">Pick a time that suits you.</h3>
                          </div>
                          <div className="calendly-inline-widget" data-url={calendlyUrl} style={{ minWidth: "320px", height: "700px" }} />
                          <div className="px-5 pb-5 text-center text-[12.5px]" style={{ color: STONE }}>Calendar not loading? <a href={calendlyUrl} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4" style={{ color: INK }}>Open it in a new tab</a>.</div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ================================================= 4 · PROOF ==== */}
        <section className="grid gap-3 sm:gap-4 lg:grid-cols-[1.15fr_1fr] lg:items-stretch">
          <motion.div {...reveal()} className="panel overflow-hidden p-3">
            <div className="flex h-full flex-col gap-3">
              <ProofFilm />
              <div className="flex flex-1 items-center justify-between gap-4 rounded-[18px] px-5 py-4" style={{ background: CREAM }}>
                <div><div className="text-[14px] font-semibold">Josh Nyce</div><div className="text-[12.5px]" style={{ color: STONE }}>Founder, Fast Track · US</div></div>
                <div className="flex items-center gap-2 text-[12.5px] font-medium" style={{ color: STONE }}><Stars />Trustpilot</div>
              </div>
            </div>
          </motion.div>

          <motion.div {...reveal(0.06)} className="panel p-7 sm:p-8">
            <div className="flex items-center justify-between">
              <Kicker>In their words</Kicker>
              <div className="flex items-center gap-3 text-[12px] font-medium" style={{ color: STONE }}>{(["Upwork", "Fiverr", "Trustpilot", "Clutch"] as const).map((p) => <PlatformIcon key={p} platform={p} size={13} />)}{PROOF.reviews} verified</div>
            </div>
            <div className="mt-5 space-y-5">
              {quotes.slice(0, 2).map((t) => (
                <div key={t.id} className="border-t pt-4" style={{ borderColor: LINE }}>
                  <p className="text-[14.5px] leading-[1.5]">“{t.quote.length > 150 ? t.quote.slice(0, 147).trimEnd() + "…" : t.quote}”</p>
                  <div className="mt-2 flex items-center justify-between text-[12.5px]"><span><span className="font-semibold">{t.author}</span><span style={{ color: STONE }}> · {t.role}</span></span>{t.platform && <span className="inline-flex items-center gap-1.5" style={{ color: STONE }}><PlatformIcon platform={t.platform} size={12} />{t.platform}</span>}</div>
                </div>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-4 border-t pt-5" style={{ borderColor: LINE }}>
              {[[PROOF.projects, "projects"], [PROOF.clients, "clients"], [PROOF.countries, "countries"]].map(([n, l]) => <div key={l}><div style={{ fontFamily: DISPLAY }} className="text-[28px] font-bold leading-none tracking-[-0.04em]">{n}</div><div className="mt-1 text-[12px]" style={{ color: STONE }}>{l}</div></div>)}
            </div>
          </motion.div>
        </section>

        {/* ============================================ 5 · FAQ + ASK ==== */}
        <section id="faq" className="grid scroll-mt-4 gap-3 sm:gap-4 lg:grid-cols-[1fr_1fr]">
          <motion.div {...reveal()} className="panel p-7 sm:p-8">
            <Kicker>Before you book</Kicker>
            <div className="mt-4">
              {FAQ.map((item, i) => { const open = openFaq === i; return (
                <div key={item.q} className="border-t" style={{ borderColor: LINE }}>
                  <button type="button" onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 py-4 text-left text-[16px] font-semibold" style={{ fontFamily: DISPLAY }}>
                    {item.q}<span className="grid h-7 w-7 flex-none place-items-center rounded-full transition-transform duration-200" style={{ background: open ? INK : CREAM, color: open ? "#fff" : INK, transform: open ? "rotate(45deg)" : "none" }}><span className="block text-[18px] leading-none" aria-hidden="true">+</span></span>
                  </button>
                  <div className="grid transition-[grid-template-rows] duration-300 ease-out" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}><div className="overflow-hidden"><p className="pb-5 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{item.a}</p></div></div>
                </div>
              ); })}
            </div>
          </motion.div>

          <motion.div {...reveal(0.06)} className="on-dark relative flex flex-col justify-between overflow-hidden rounded-[28px] p-7 sm:p-8" style={{ background: INK, color: "#fff" }}>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2" style={{ background: "radial-gradient(70% 80% at 50% 100%, rgba(236,91,43,0.45), transparent 70%)" }} />
            <div className="relative flex items-center gap-3">
              <img src="/profile_images/zia-cutout-sm.webp" alt="" width={480} height={431} loading="lazy" className="h-12 w-12 rounded-full object-cover object-top" style={{ background: CREAM }} />
              <div><div className="text-[14px] font-semibold">Zia Hussain</div><div className="text-[12.5px]" style={{ color: "rgba(255,255,255,0.6)" }}>Co-founder, Zumetrix Labs · Karachi</div></div>
            </div>
            <div className="relative mt-10">
              <h2 style={{ fontFamily: DISPLAY }} className="max-w-[12ch] text-[36px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[48px]">I'll find the three places. You decide what to do.</h2>
              <div className="mt-7"><Btn size="lg" kind="orange" onClick={() => scrollTo(checkRef.current, "final")}>Start the 60-second check<ArrowRight size={17} strokeWidth={2.5} /></Btn></div>
            </div>
          </motion.div>
        </section>

        <footer className="flex flex-col gap-2 px-4 pb-4 pt-2 text-[12px] sm:flex-row sm:items-center sm:justify-between" style={{ color: STONE }}>
          <div>© {new Date().getFullYear()} Zia Hussain · Zumetrix Labs</div>
          <div className="flex gap-4"><span>hello@zumetrix.com</span><a href="/privacy-policy" className="underline underline-offset-4">Privacy</a></div>
        </footer>
      </div>

      {/* sticky CTA, phones only, only when no other CTA is on screen */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-[max(12px,env(safe-area-inset-bottom))] transition-all duration-300 lg:hidden" style={{ opacity: stickyHidden ? 0 : 1, transform: stickyHidden ? "translateY(12px)" : "none", pointerEvents: stickyHidden ? "none" : "auto" }} aria-hidden={stickyHidden}>
        <Btn size="lg" kind="orange" className="w-full max-w-[420px]" onClick={() => scrollTo(checkRef.current, "sticky")} tabIndex={stickyHidden ? -1 : 0}>Start the 60-second check<ArrowRight size={17} strokeWidth={2.5} /></Btn>
      </div>

      {phase === "failed" && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-6" role="dialog" aria-modal="true" aria-labelledby="audit-fail-title">
          <div className="w-full max-w-[420px] rounded-[20px] bg-white p-7">
            <h3 id="audit-fail-title" style={{ fontFamily: DISPLAY }} className="text-[22px] font-bold tracking-[-0.02em]">That didn't send.</h3>
            <p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{error} Your answers are still here. Try once more, or email <span className="font-semibold" style={{ color: INK }}>hello@zumetrix.com</span>.</p>
            <div className="mt-6"><Btn onClick={() => setPhase("verdict")}>Try again</Btn></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditPage;
