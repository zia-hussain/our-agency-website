import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Blocks, Check, Code2, HandMetal, HelpCircle, Layers, MessageCircle, Play, ShieldAlert, Star, User, Users } from "lucide-react";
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
 * A spacious product page: white ground, one centred headline whose key
 * word rolls through leaks / loses / wastes / bleeds inside a dot pill, the
 * audit as a dashboard window with a glow behind it, a reviewed-on strip,
 * three feature cards that each show a live mini-UI, a one-question-at-a-
 * time stepper form with big tiles, a drifting review carousel, FAQ, ask.
 *
 * Logic: three taps → first read → name + email → Calendly inline, prefilled.
 * routeLead fires generate_lead itself. Noindex by design.
 */

// ---------- tokens ----------
const WHITE = "#FFFFFF";
const CREAM = "#F6F3EE";
const INK = "#141210";
const ORANGE = "#EC5B2B";
const STONE = "#6B655D";
const MUTE = "#9A9289";
const LINE = "rgba(20,18,16,0.09)";
const GREEN = "#2FB36B";
const DISPLAY = '"Funnel Display", ui-sans-serif, system-ui, -apple-system, sans-serif';
const SANS = '"Funnel Sans", ui-sans-serif, system-ui, -apple-system, sans-serif';
const EASE = [0.22, 1, 0.36, 1] as const;

const PROOF = { countries: "20+", reviews: "80+", upwork: "5.0", projects: "60+", clients: "50+" };
const ZIA_CALENDLY_URL: string = (import.meta.env.VITE_ZIA_CALENDLY_URL as string | undefined) || WEBSITE_CALENDLY_URL;
const WORDS = ["leaks", "loses", "burns"];

// ---------- the check ----------
type Opt = { id: string; label: string; sub?: string; icon: React.ReactNode };
const RUNS_ON: Opt[] = [
  { id: "chat-sheets", label: "WhatsApp + spreadsheets", sub: "Chats, Excel, memory", icon: <MessageCircle size={20} /> },
  { id: "tools", label: "Tools that don't talk", sub: "Off-the-shelf apps, no links between them", icon: <Blocks size={20} /> },
  { id: "custom", label: "Software built for us", sub: "Custom, inherited, or half-finished", icon: <Code2 size={20} /> },
  { id: "mix", label: "A bit of everything", sub: "Honestly, all of the above", icon: <Layers size={20} /> },
];
const LEAKS: Opt[] = [
  { id: "manual", label: "Manual work", sub: "People doing what software should", icon: <HandMetal size={20} /> },
  { id: "stuck", label: "Software nobody trusts", sub: "We have it. Nobody uses it properly", icon: <ShieldAlert size={20} /> },
  { id: "none", label: "One person's head", sub: "Nothing's written down", icon: <User size={20} /> },
  { id: "unsure", label: "Not sure", sub: "Things just take too long", icon: <HelpCircle size={20} /> },
];
const TEAM: (Opt & { hours: string })[] = [
  { id: "s", label: "1–5 people", hours: "10–20", icon: <Users size={20} /> },
  { id: "m", label: "6–15 people", hours: "20–45", icon: <Users size={20} /> },
  { id: "l", label: "16–50 people", hours: "45–120", icon: <Users size={20} /> },
  { id: "xl", label: "50+ people", hours: "120+", icon: <Users size={20} /> },
];
const VERDICT: Record<string, { leak: string; why: string }> = {
  manual: { leak: "handoffs and double entry", why: "The same job typed into two or three places. Usually the cheapest leak to close." },
  stuck: { leak: "software nobody trusts", why: "People rebuild the process in spreadsheets. You pay for the tool and the workaround." },
  none: { leak: "one person being the system", why: "Nothing breaks until that person is off. Then everything does." },
  unsure: { leak: "hidden handoffs", why: "When nobody can see where the time goes, it's the gaps between steps." },
};
const SITUATION_FOR_LEAK: Record<string, string> = { manual: "A workflow runs on people and spreadsheets", stuck: "A product exists (live, stuck, or inherited)", none: "Nothing is built yet", unsure: "Not sure" };
const FAQ = [
  { q: "Is it actually free?", a: "Yes. No invoice, no obligation. Some calls turn into work for Zumetrix; most don't, and you keep the page either way." },
  { q: "Who's on the call?", a: "Me. If your leak sits deep in automation, my co-founder Omer joins — he builds that side." },
  { q: "We have no software yet. Still for us?", a: "Especially. Most businesses I talk to run on WhatsApp and one person's memory. We find where that breaks first." },
  { q: "What happens after?", a: "The one-pager within 24 hours. If something's worth fixing, I'll say what it takes. Nobody chases you." },
];

type Phase = "form" | "submitting" | "booked" | "failed";
interface Answers { runsOn: string; leak: string; team: string }

// ---------- brand pieces ----------
const Mark: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
    <defs>
      <linearGradient id="zm-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F47A4F" /><stop offset="1" stopColor="#D94E20" /></linearGradient>
      <linearGradient id="zm-hi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
    </defs>
    <rect width="40" height="40" rx="12" fill="url(#zm-bg)" />
    <rect x="1" y="1" width="38" height="19" rx="11" fill="url(#zm-hi)" />
    <path d="M10.5 10.5h19v5.4L19.4 24.1h10.1v5.4h-19v-5.4L20.6 15.9H10.5z" fill="#fff" />
  </svg>
);

const Logo: React.FC = () => (
  <a href="#top" className="flex items-center gap-2.5">
    <Mark />
    <span className="leading-none"><span style={{ fontFamily: DISPLAY }} className="block text-[16px] font-bold tracking-[-0.02em]">Zia Hussain</span><span className="mt-0.5 block text-[11px] font-medium" style={{ color: MUTE }}>Zumetrix Labs</span></span>
  </a>
);

// CTA: pill with the arrow in a circle. kind "orange" is the one that matters.
const Cta: React.FC<{ children: React.ReactNode; onClick?: () => void; kind?: "orange" | "ink" | "ghost" | "white"; size?: "md" | "lg"; type?: "button" | "submit"; disabled?: boolean; innerRef?: React.Ref<HTMLButtonElement>; tabIndex?: number; className?: string; arrow?: boolean }> =
  ({ children, onClick, kind = "orange", size = "md", type = "button", disabled, innerRef, tabIndex, className = "", arrow = true }) => {
    const styles: Record<string, React.CSSProperties> = {
      orange: { background: "linear-gradient(180deg,#F2693B 0%,#E5541F 100%)", color: "#fff", boxShadow: "0 14px 30px -12px rgba(236,91,43,0.8), inset 0 1px 0 rgba(255,255,255,0.28)" },
      ink: { background: INK, color: "#fff" },
      white: { background: "#fff", color: INK, boxShadow: "0 14px 30px -14px rgba(20,18,16,0.5)" },
      ghost: { background: "transparent", color: INK, boxShadow: `inset 0 0 0 1px rgba(20,18,16,0.16)` },
    };
    const circle = kind === "orange" || kind === "ink" ? { background: "#fff", color: INK } : { background: INK, color: "#fff" };
    return (
      <button ref={innerRef} type={type} onClick={onClick} disabled={disabled} tabIndex={tabIndex} className={`cta cta-${kind} inline-flex items-center justify-center gap-3 whitespace-nowrap rounded-full font-semibold disabled:cursor-wait disabled:opacity-80 ${size === "lg" ? "h-[56px] pl-7 pr-2 text-[15.5px]" : "h-[44px] pl-5 pr-1.5 text-[14px]"} ${!arrow ? (size === "lg" ? "!pr-7" : "!pr-5") : ""} ${className}`} style={styles[kind]}>
        {children}
        {arrow && <span className="cta-arrow grid place-items-center rounded-full" style={{ ...circle, width: size === "lg" ? 40 : 32, height: size === "lg" ? 40 : 32 }}><ArrowRight size={size === "lg" ? 17 : 15} strokeWidth={2.5} /></span>}
      </button>
    );
  };

const Stars: React.FC<{ size?: number }> = ({ size = 12 }) => <span className="inline-flex gap-[2px]" aria-label="5 stars" style={{ color: ORANGE }}>{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} className="fill-current" strokeWidth={0} />)}</span>;
const Eyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium" style={{ background: CREAM, color: INK }}><span className="dot relative block h-1.5 w-1.5 rounded-full" style={{ background: GREEN }} />{children}</span>;
const revealProps = (reduceMotion: boolean | null, delay = 0) => reduceMotion ? {} : { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.2 }, transition: { duration: 0.6, delay, ease: EASE } };
const Avatar: React.FC<{ name: string; src?: string; size?: number; tone?: string }> = ({ name, src, size = 40, tone = "#FBE3D9" }) => {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  return src ? <img src={src} alt="" width={size} height={size} loading="lazy" className="flex-none rounded-full object-cover object-top" style={{ width: size, height: size, background: CREAM }} /> : <span className="grid flex-none place-items-center rounded-full font-bold" style={{ width: size, height: size, background: tone, color: INK, fontFamily: DISPLAY, fontSize: size * 0.36 }}>{initials}</span>;
};

// The rolling word inside the dot pill. The pill is sized to the widest
// word so the headline never re-flows; only the word moves.
const RollingWord: React.FC<{ reduceMotion: boolean | null }> = ({ reduceMotion }) => {
  const [i, setI] = useState(0);
  useEffect(() => { if (reduceMotion) return; const t = window.setInterval(() => setI((n) => (n + 1) % WORDS.length), 2600); return () => window.clearInterval(t); }, [reduceMotion]);
  return (
    <span className="inline-flex items-center gap-[0.24em] rounded-full pl-[0.4em] pr-[0.46em] align-baseline" style={{ background: "rgba(236,91,43,0.13)", lineHeight: 1.12, verticalAlign: "-0.03em" }}>
      <span className="inline-block h-[0.28em] w-[0.28em] flex-none rounded-full" style={{ background: ORANGE }} />
      <span className="relative inline-grid justify-items-center overflow-hidden text-center" style={{ lineHeight: 1.12 }}>
        {WORDS.map((w) => <span key={w} aria-hidden="true" className="invisible whitespace-nowrap" style={{ gridArea: "1 / 1" }}>{w}</span>)}
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={WORDS[i]} initial={{ y: "110%", opacity: 0, filter: "blur(6px)" }} animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }} exit={{ y: "-110%", opacity: 0, filter: "blur(6px)" }} transition={{ duration: 0.55, ease: EASE }} className="whitespace-nowrap" style={{ gridArea: "1 / 1", color: INK }}>{WORDS[i]}</motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
};

// ---------- the product window ----------
const BARS = [34, 40, 38, 46, 44, 52, 50, 58, 56, 64, 70, 78];
const Dashboard: React.FC = () => (
  <div className="overflow-hidden rounded-[20px] bg-white sm:rounded-[24px]" style={{ boxShadow: "0 1px 2px rgba(20,18,16,0.05), 0 60px 120px -40px rgba(20,18,16,0.3), 0 0 0 1px rgba(20,18,16,0.06)" }}>
    <div className="flex items-center gap-3 border-b px-4 py-3" style={{ borderColor: LINE }}>
      <div className="flex gap-1.5">{["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} className="block h-[10px] w-[10px] rounded-full" style={{ background: c }} />)}</div>
      <div className="mx-auto rounded-md px-3 py-1 text-[11.5px]" style={{ background: CREAM, color: STONE }}>Audit · Northline Cleaning · prepared by Zia</div>
    </div>
    <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1fr_280px] lg:gap-6">
      <div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[["Leaking", "$3,500", "/ month", ORANGE], ["Hours lost", "35", "/ month", INK], ["Leaks found", "3", "priced", INK], ["Time to fix", "3 wks", "all three", INK]].map(([l, v, u, c]) => (
            <div key={String(l)} className="rounded-[14px] p-4" style={{ background: CREAM }}><div className="text-[11.5px]" style={{ color: STONE }}>{l}</div><div className="mt-1.5 flex items-baseline gap-1.5"><span style={{ fontFamily: DISPLAY, color: String(c) }} className="text-[24px] font-bold leading-none tracking-[-0.03em]">{v}</span><span className="text-[11px]" style={{ color: MUTE }}>{u}</span></div></div>
          ))}
        </div>
        <div className="mt-5 rounded-[14px] border p-4 sm:p-5" style={{ borderColor: LINE }}>
          <div className="flex items-center justify-between"><div><div className="text-[13.5px] font-semibold">Money leaking, by month</div><div className="mt-0.5 text-[11.5px]" style={{ color: ORANGE }}>↑ 18% more than a year ago</div></div><div className="hidden rounded-full border px-2.5 py-1 text-[11px] sm:block" style={{ borderColor: LINE, color: STONE }}>Last 12 months</div></div>
          <div className="relative mt-5 h-[150px] sm:h-[180px]">
            <div className="absolute right-[2%] top-0 rounded-[10px] bg-white px-2.5 py-1.5 text-[11px]" style={{ boxShadow: `0 8px 20px -8px rgba(20,18,16,0.35), inset 0 0 0 1px ${LINE}` }}><span style={{ color: STONE }}>This month · </span><span className="font-semibold">$3,480</span></div>
            <div className="flex h-full items-end gap-[5px] sm:gap-2">{BARS.map((h, i) => <motion.div key={i} initial={{ height: 0 }} whileInView={{ height: `${h}%` }} viewport={{ once: true }} transition={{ duration: 0.7, delay: 0.1 + i * 0.04, ease: EASE }} className="w-full rounded-t-[6px]" style={{ background: i >= 9 ? ORANGE : "rgba(20,18,16,0.09)" }} />)}</div>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <div className="rounded-[14px] p-4" style={{ background: INK, color: "#fff" }}>
          <div className="flex items-center justify-between text-[11.5px]" style={{ color: "rgba(255,255,255,0.6)" }}><span>Your page</span><span className="rounded-full px-2 py-0.5 text-[10.5px] font-bold text-white" style={{ background: GREEN }}>Ready</span></div>
          <div style={{ fontFamily: DISPLAY }} className="mt-2 text-[16px] font-bold leading-tight">Where you lose money</div>
          <div className="mt-1 text-[11.5px]" style={{ color: "rgba(255,255,255,0.6)" }}>Sent 24 hours after the call</div>
          <div className="mt-3 flex items-center gap-2"><Avatar name="Zia Hussain" src="/profile_images/zia-cutout-sm.webp" size={24} /><span className="text-[11.5px]">Prepared by Zia</span></div>
        </div>
        <div className="flex-1 rounded-[14px] border p-4" style={{ borderColor: LINE }}>
          <div className="text-[13px] font-semibold">The three leaks</div>
          <ul className="mt-3 space-y-3">{[["Every job typed 3×", "$1,100", "Double entry"], ["Invoices leave late", "$2,400", "Cash delay"], ["Owner dispatches", "9 hrs", "Owner time"]].map(([n, v, t]) => <li key={String(n)} className="flex items-center justify-between gap-3 border-t pt-3 text-[12.5px]" style={{ borderColor: LINE }}><div><div className="font-medium">{n}</div><div className="text-[11px]" style={{ color: MUTE }}>{t}</div></div><div style={{ fontFamily: DISPLAY }} className="font-bold">{v}</div></li>)}</ul>
        </div>
      </div>
    </div>
  </div>
);

// ---------- feature mini-UIs (each card shows the thing) ----------
const MiniFind: React.FC = () => (
  <div className="space-y-2">
    {[["Where do jobs come in?", "WhatsApp, mostly"], ["Who types them up?", "Sara, then me again"], ["When do invoices go?", "Fridays… usually"]].map(([q, a], i) => (
      <motion.div key={q} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.15 + i * 0.18, duration: 0.5, ease: EASE }} className="flex items-start gap-2">
        <span className="mt-[3px] grid h-4 w-4 flex-none place-items-center rounded-full text-white" style={{ background: i === 2 ? ORANGE : INK }}><Check size={9} strokeWidth={3.5} /></span>
        <div className="flex-1 rounded-[10px] bg-white px-3 py-2 text-[12px]" style={{ boxShadow: `0 0 0 1px ${LINE}` }}><div style={{ color: STONE }}>{q}</div><div className="font-medium">{a}</div></div>
      </motion.div>
    ))}
  </div>
);
const MiniPrice: React.FC = () => (
  <div className="space-y-3">
    {[["Double entry", "$1,100", 32], ["Late invoices", "$2,400", 68], ["Owner time", "9 hrs", 14]].map(([n, v, p], i) => (
      <div key={String(n)}>
        <div className="flex justify-between text-[12px]"><span style={{ color: STONE }}>{n}</span><span style={{ fontFamily: DISPLAY }} className="font-bold">{v}</span></div>
        <div className="mt-1.5 h-[6px] w-full overflow-hidden rounded-full bg-white" style={{ boxShadow: `inset 0 0 0 1px ${LINE}` }}><motion.div initial={{ width: 0 }} whileInView={{ width: `${p}%` }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.15, duration: 0.8, ease: EASE }} className="h-full rounded-full" style={{ background: i === 1 ? ORANGE : INK }} /></div>
      </div>
    ))}
    <div className="flex items-center justify-between rounded-[10px] px-3 py-2 text-[12px] text-white" style={{ background: INK }}><span>Total leaking</span><span style={{ fontFamily: DISPLAY }} className="text-[15px] font-bold">$3,500 / mo</span></div>
  </div>
);
const MiniFix: React.FC = () => (
  <div>
    <div className="grid grid-cols-3 gap-1.5 text-[10.5px] font-medium" style={{ color: MUTE }}>{["Week 1", "Week 2", "Week 3"].map((w) => <div key={w}>{w}</div>)}</div>
    <div className="mt-2 space-y-2">
      {[["Intake form", 0, 1, INK], ["Invoice on done", 0.3, 1.6, INK], ["Texts", 2, 3, ORANGE]].map(([t, a, b, c], i) => (
        <div key={String(t)} className="relative h-7 rounded-[8px] bg-white" style={{ boxShadow: `inset 0 0 0 1px ${LINE}` }}>
          <motion.div initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.15, duration: 0.6, ease: EASE }} className="absolute inset-y-0 flex origin-left items-center rounded-[8px] px-2.5 text-[11px] font-semibold text-white" style={{ left: `${(Number(a) / 3) * 100}%`, width: `${((Number(b) - Number(a)) / 3) * 100}%`, background: String(c) }}>{t}</motion.div>
        </div>
      ))}
    </div>
    <div className="mt-3 flex items-center gap-2 text-[12px]"><span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ background: GREEN }}><Check size={11} strokeWidth={3.5} /></span><span className="font-medium">All three closed</span><span style={{ color: MUTE }}>· or you keep the page</span></div>
  </div>
);

const ProofFilm: React.FC = () => {
  const film = TESTIMONIAL_FILMS.josh;
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => { const v = ref.current; if (!v) return; if (v.paused) v.play().then(() => { setPlaying(true); trackEvent("audit_proof_play"); }).catch(() => undefined); else { v.pause(); setPlaying(false); } };
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-black" style={{ aspectRatio: "16 / 9" }}>
      <video ref={ref} poster={film.poster} preload="none" playsInline onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} className="absolute inset-0 h-full w-full object-cover" crossOrigin="anonymous"><source src={film.src} type="video/mp4" /><track kind="captions" srcLang="en" label="English" src={film.captionsSrc} default /></video>
      <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play Josh's film"} className="absolute inset-0 grid place-items-center">{!playing && <span className="cta inline-flex items-center gap-3 rounded-full bg-white py-2 pl-5 pr-2 text-[14.5px] font-semibold" style={{ color: INK }}>Watch · 1:26<span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: ORANGE }}><Play size={14} className="ml-0.5 fill-current" strokeWidth={0} /></span></span>}</button>
    </div>
  );
};

// ---------- page ----------
const AuditPage: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const formRef = useRef<HTMLDivElement>(null);
  const heroCtaRef = useRef<HTMLButtonElement>(null);
  const [answers, setAnswers] = useState<Answers>({ runsOn: "", leak: "", team: "" });
  const [step, setStep] = useState(0); // 0 runsOn · 1 leak · 2 team · 3 contact
  const [phase, setPhase] = useState<Phase>("form");
  const [contact, setContact] = useState({ name: "", email: "", business: "", company_confirm: "" });
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [formInView, setFormInView] = useState(false);
  const [heroCtaInView, setHeroCtaInView] = useState(true);
  const startedRef = useRef(false);

  useEffect(() => { trackEvent("audit_view", { source: getFirstTouch().utmSource || "direct" }); }, []);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ios: IntersectionObserver[] = [];
    if (formRef.current) { const io = new IntersectionObserver(([e]) => setFormInView(e.isIntersecting), { threshold: 0.1 }); io.observe(formRef.current); ios.push(io); }
    if (heroCtaRef.current) { const io = new IntersectionObserver(([e]) => setHeroCtaInView(e.isIntersecting), { threshold: 0.5 }); io.observe(heroCtaRef.current); ios.push(io); }
    return () => ios.forEach((io) => io.disconnect());
  }, []);

  const scrollTo = (from: string) => { trackEvent("audit_cta_click", { from }); formRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); };
  const pick = useCallback((key: keyof Answers, value: string, next: number) => {
    if (!startedRef.current) { startedRef.current = true; trackEvent("audit_check_start"); }
    setAnswers((a) => { const n = { ...a, [key]: value }; if (n.runsOn && n.leak && n.team && !(a.runsOn && a.leak && a.team)) trackEvent("audit_check_complete", n); return n; });
    window.setTimeout(() => setStep(next), 260);
  }, []);

  const verdict = answers.leak ? VERDICT[answers.leak] : null;
  const team = TEAM.find((t) => t.id === answers.team);
  const missing = useMemo(() => { const m: string[] = []; if (!contact.name.trim()) m.push("name"); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) m.push("email"); return m; }, [contact]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setTouched(true);
    if (phase === "submitting" || contact.company_confirm) return;
    if (missing.length) return;
    setPhase("submitting"); setError(null);
    const label = (list: readonly Opt[], id: string) => list.find((o) => o.id === id)?.label || id;
    const message = [contact.business.trim() ? `Business: ${contact.business.trim()}` : null, `Runs on: ${label(RUNS_ON, answers.runsOn)}`, `Leak: ${label(LEAKS, answers.leak)}`, `Team: ${label(TEAM, answers.team)}`, `Verdict shown: ${verdict?.leak} (${team?.hours} h/month)`].filter(Boolean).join("\n");
    const result = await routeLead({ name: contact.name.trim(), email: contact.email.trim(), message, source: "free_audit", leadType: "audit", metadata: { situation: SITUATION_FOR_LEAK[answers.leak] || "Not sure", projectType: "Free audit · where you lose money", audit: { ...answers, business: contact.business.trim(), verdict: verdict?.leak, hours: team?.hours }, owner: "Zia", marketingConsent: false } });
    if (!result.success) { setPhase("failed"); setError(result.error || "Something went wrong on our side."); trackEvent("audit_submit_failed"); return; }
    // routeLead fires generate_lead (method: lead_free_audit).
    trackEvent("audit_submitted", { leak: answers.leak, team: answers.team });
    setPhase("booked");
  };

  const calendlyUrl = useMemo(() => {
    const url = new URL(ZIA_CALENDLY_URL); const ft = getFirstTouch();
    url.searchParams.set("hide_gdpr_banner", "1"); url.searchParams.set("hide_event_type_details", "1"); url.searchParams.set("background_color", "ffffff"); url.searchParams.set("text_color", "141210"); url.searchParams.set("primary_color", "ec5b2b");
    url.searchParams.set("name", contact.name.trim()); url.searchParams.set("email", contact.email.trim());
    url.searchParams.set("utm_source", ft.utmSource || "site"); url.searchParams.set("utm_medium", ft.utmMedium || "website"); url.searchParams.set("utm_content", "free-audit"); if (ft.utmCampaign) url.searchParams.set("utm_campaign", ft.utmCampaign);
    return url.toString();
  }, [contact.name, contact.email]);

  useEffect(() => {
    if (phase !== "booked") return;
    const onMessage = (e: MessageEvent) => { const type = (e.data && (e.data as { event?: string }).event) || ""; if (type === "calendly.event_scheduled") { trackEvent("audit_booked", { method: "calendly" }); trackEvent("schedule_consultation", { method: "calendly", source: "free-audit" }); } };
    window.addEventListener("message", onMessage);
    if (!document.getElementById("calendly-widget-script")) { const s = document.createElement("script"); s.id = "calendly-widget-script"; s.src = "https://assets.calendly.com/assets/external/widget.js"; s.async = true; document.body.appendChild(s); }
    const t = window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }), 80);
    return () => { window.removeEventListener("message", onMessage); window.clearTimeout(t); };
  }, [phase, reduceMotion]);

  const marquee = useMemo(() => { const seen = new Set<string>(); return TESTIMONIALS.filter((t) => !t.author.toLowerCase().startsWith("josh") && t.quote.length < 190 && !/syed|omer/i.test(t.quote) && !seen.has(t.author) && seen.add(t.author)).slice(0, 10); }, []);
  const stickyHidden = formInView || heroCtaInView || phase === "booked";
  const reveal = (delay = 0) => revealProps(reduceMotion, delay);
  const input = "w-full rounded-[14px] bg-white px-4 text-[15.5px] leading-none outline-none placeholder:text-[#B5AEA5]";
  const inputStyle = (bad: boolean): React.CSSProperties => ({ fontFamily: SANS, color: INK, height: 56, boxShadow: `inset 0 0 0 1px ${bad ? ORANGE : "rgba(20,18,16,0.14)"}` });

  const STEPS: { key: keyof Answers; title: string; opts: Opt[] }[] = [
    { key: "runsOn", title: "What does the business run on today?", opts: RUNS_ON },
    { key: "leak", title: "Where does it leak, mostly?", opts: LEAKS },
    { key: "team", title: "How many people?", opts: TEAM },
  ];
  const tones = ["#FBE3D9", "#DDE9FB", "#E3F3E8", "#F3E8FB", "#FBF3D9"];

  return (
    <div className="zia-audit min-h-screen" style={{ background: WHITE, color: INK, fontFamily: SANS }}>
      <SEO title="Free audit: where your business loses money — Zia Hussain" description="A 30-minute call with Zia Hussain, co-founder of Zumetrix Labs. You leave with the three places your business loses money, in writing. Free, no pitch." url="https://zumetrix.com/audit" noIndex />
      <Helmet>
        <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@600;700;800&family=Funnel+Sans:wght@400;500;600;700&display=swap" />
        <meta name="theme-color" content={WHITE} />
        <style>{`
          .zia-audit ::selection { background: ${ORANGE}; color: #fff; }
          .zia-audit h1, .zia-audit h2, .zia-audit h3 { color: ${INK} !important; cursor: auto; }
          .zia-audit .on-dark h2, .zia-audit .on-dark h3 { color: #fff !important; }
          .zia-audit .cta { transition: transform .2s cubic-bezier(.22,1,.36,1), box-shadow .25s ease, filter .2s ease; }
          .zia-audit .cta:hover { transform: translateY(-1px); filter: brightness(0.96); }
          .zia-audit .cta:active { transform: translateY(0) scale(.99); }
          .zia-audit .cta-arrow { transition: transform .25s cubic-bezier(.22,1,.36,1); }
          .zia-audit .cta:hover .cta-arrow { transform: translateX(3px); }
          .zia-audit .cta-ghost:hover { background: ${CREAM} !important; }
          .zia-audit .tile { transition: transform .2s cubic-bezier(.22,1,.36,1), box-shadow .2s ease, background-color .2s ease; }
          .zia-audit .tile:hover { transform: translateY(-2px); box-shadow: 0 16px 30px -18px rgba(20,18,16,.35), inset 0 0 0 1px rgba(20,18,16,.3); }
          .zia-audit input:focus { box-shadow: inset 0 0 0 1.5px ${INK}, 0 0 0 4px rgba(20,18,16,0.06) !important; }
          .zia-audit video::cue { background: rgba(0,0,0,.55); color: #fff; font-family: ${SANS}; font-size: 15px; }
          .zia-audit .card { background: #fff; border-radius: 22px; box-shadow: 0 1px 2px rgba(20,18,16,.04), 0 0 0 1px ${LINE}; }
          .zia-audit .lift { transition: transform .25s cubic-bezier(.22,1,.36,1), box-shadow .25s ease; }
          .zia-audit .lift:hover { transform: translateY(-4px); box-shadow: 0 30px 50px -28px rgba(20,18,16,.3), 0 0 0 1px ${LINE}; }
          .zia-audit .marquee { display: flex; gap: 16px; width: max-content; animation: zia-drift 60s linear infinite; }
          .zia-audit .marquee:hover { animation-play-state: paused; }
          @keyframes zia-drift { from { transform: translateX(0) } to { transform: translateX(-50%) } }
          @media (prefers-reduced-motion: reduce) { .zia-audit .marquee { animation: none; } }
          @media (prefers-reduced-motion: no-preference) {
            .zia-audit .dot::after { content: ""; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid rgba(47,179,107,.35); animation: zia-pulse 2s ease-out infinite; }
            @keyframes zia-pulse { 0% { transform: scale(.7); opacity: 1 } 100% { transform: scale(1.6); opacity: 0 } }
          }
        `}</style>
      </Helmet>

      {/* ============================================================ NAV */}
      <header id="top" className="sticky top-0 z-30 bg-white/85 backdrop-blur-md" style={{ borderBottom: `1px solid ${LINE}` }}>
        <div className="mx-auto flex h-[68px] max-w-[1120px] items-center justify-between px-6">
          <Logo />
          <nav className="hidden items-center gap-8 text-[14px] font-medium md:flex" style={{ color: STONE }}><a href="#how">How it works</a><a href="#proof">Results</a><a href="#faq">FAQ</a></nav>
          <Cta kind="ink" onClick={() => scrollTo("nav")}>Get my free audit</Cta>
        </div>
      </header>

      {/* =========================================================== HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[900px]" style={{ background: "radial-gradient(60% 50% at 50% 38%, rgba(236,91,43,0.16), transparent 70%)" }} />
        <div className="relative mx-auto max-w-[1120px] px-6 pt-20 text-center sm:pt-28 lg:pt-32">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}><Eyebrow>Free audit · 30 minutes · No pitch</Eyebrow></motion.div>
          <motion.h1 initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.05, ease: EASE }} style={{ fontFamily: DISPLAY }} className="mx-auto mt-7 text-[44px] font-bold leading-[1.06] tracking-[-0.04em] sm:text-[66px] lg:text-[82px]">
            Find where your business<br className="hidden md:block" /> <span className="whitespace-nowrap"><RollingWord reduceMotion={reduceMotion} /> money.</span>
          </motion.h1>
          <motion.p initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.14, ease: EASE }} className="mx-auto mt-7 max-w-[50ch] text-[16.5px] leading-[1.55] sm:text-[18px]" style={{ color: STONE }}>A 30-minute call with me, and you walk away with the three places it leaks — in writing, with a number on each. Free. No deck, no pitch.</motion.p>
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.22, ease: EASE }} className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Cta size="lg" innerRef={heroCtaRef} onClick={() => scrollTo("hero")}>Get my free audit</Cta>
            <Cta size="lg" kind="ghost" arrow={false} onClick={() => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" })}><Play size={12} className="fill-current" strokeWidth={0} />How it works</Cta>
          </motion.div>
        </div>
        <motion.div initial={reduceMotion ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.3, ease: EASE }} className="relative mx-auto mt-16 max-w-[1120px] px-6 sm:mt-20"><Dashboard /></motion.div>
      </section>

      {/* ===================================================== REVIEWED ON */}
      <section className="mx-auto max-w-[1120px] px-6 pt-16 sm:pt-20">
        <div className="flex flex-col items-center justify-between gap-8 border-y py-8 lg:flex-row" style={{ borderColor: LINE }}>
          <div className="flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-[12px] text-white" style={{ background: "#14A800" }}><PlatformIcon platform="Upwork" size={22} className="text-white" /></span><div><div className="flex items-center gap-2"><Stars size={13} /><span className="text-[14px] font-semibold">{PROOF.upwork}</span></div><div className="text-[13px]" style={{ color: STONE }}>{PROOF.reviews} five-star reviews across platforms</div></div></div>
          <div className="flex flex-col items-center gap-3 lg:items-end"><div className="text-[12px] font-medium" style={{ color: MUTE }}>Reviewed on</div><div className="flex flex-wrap items-center justify-center gap-x-9 gap-y-3">{(["Upwork", "Fiverr", "Trustpilot", "Clutch", "Google"] as const).map((p) => <span key={p} className="inline-flex items-center gap-2 text-[17px] font-bold tracking-[-0.01em]" style={{ color: "#6B655D" }}><PlatformIcon platform={p} size={20} />{p}</span>)}</div></div>
        </div>
      </section>

      {/* ======================================================== FEATURES */}
      <section id="how" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <motion.div {...reveal()} className="mx-auto max-w-[640px] text-center"><Eyebrow>How it works</Eyebrow><h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">Three steps. One page you keep.</h2></motion.div>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            { n: "01", t: "I find the leaks", d: "Thirty minutes on how it actually runs. I ask the awkward questions.", ui: <MiniFind /> },
            { n: "02", t: "I put a number on each", d: "What every leak costs you a month, so you can see which one matters.", ui: <MiniPrice /> },
            { n: "03", t: "You fix it, or don't", d: "The fix and how long it takes, on one page. Yours whatever you decide.", ui: <MiniFix /> },
          ].map((f, i) => (
            <motion.div key={f.n} {...reveal(i * 0.07)} className="card lift overflow-hidden">
              <div className="p-4" style={{ background: CREAM }}><div className="flex min-h-[212px] flex-col justify-center rounded-[16px] p-4" style={{ background: "rgba(255,255,255,0.6)" }}>{f.ui}</div></div>
              <div className="p-6"><div style={{ fontFamily: DISPLAY, color: ORANGE }} className="text-[13px] font-bold">{f.n}</div><h3 style={{ fontFamily: DISPLAY }} className="mt-2 text-[20px] font-bold tracking-[-0.02em]">{f.t}</h3><p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{f.d}</p></div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ============================================================ FORM */}
      <section ref={formRef} id="audit" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <div className="overflow-hidden rounded-[28px]" style={{ boxShadow: `0 1px 2px rgba(20,18,16,.04), 0 40px 80px -40px rgba(20,18,16,.25), 0 0 0 1px ${LINE}` }}>
          <div className="grid lg:grid-cols-[380px_1fr]">
            {/* dark side: fills in as they answer */}
            <div className="on-dark relative flex flex-col justify-between overflow-hidden p-8 sm:p-10" style={{ background: INK, color: "#fff" }}>
              <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(236,91,43,0.45), transparent)" }} />
              <div className="relative">
                <Eyebrow>Free · 30 minutes</Eyebrow>
                <h2 style={{ fontFamily: DISPLAY }} className="mt-6 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[38px]">Get your free audit.</h2>
                <p className="mt-4 text-[15px] leading-[1.6]" style={{ color: "rgba(255,255,255,0.7)" }}>Three taps, then pick a time. About a minute.</p>
                <div className="mt-8 rounded-[16px] p-4" style={{ background: "rgba(255,255,255,0.07)" }}>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: "rgba(255,255,255,0.5)" }}>Your audit brief</div>
                  <ul className="mt-3 space-y-2.5 text-[13.5px]">
                    {[["Runs on", RUNS_ON.find((o) => o.id === answers.runsOn)?.label], ["Leaks at", LEAKS.find((o) => o.id === answers.leak)?.label], ["Team", team?.label], ["Send to", contact.email.trim() || undefined]].map(([k, v]) => (
                      <li key={String(k)} className="flex items-center justify-between gap-3"><span style={{ color: "rgba(255,255,255,0.55)" }}>{k}</span><AnimatePresence mode="wait" initial={false}><motion.span key={String(v || "—")} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25 }} className="truncate text-right font-medium" style={{ color: v ? "#fff" : "rgba(255,255,255,0.3)" }}>{v || "—"}</motion.span></AnimatePresence></li>
                    ))}
                  </ul>
                  <AnimatePresence>{verdict && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden"><div className="mt-3 border-t pt-3 text-[13px] leading-[1.5]" style={{ borderColor: "rgba(255,255,255,0.1)" }}><span className="font-semibold" style={{ color: "#FF8A5B" }}>First read:</span> <span style={{ color: "rgba(255,255,255,0.8)" }}>look at {verdict.leak}.{team ? ` Typically ${team.hours} hours a month at your size.` : ""}</span></div></motion.div>}</AnimatePresence>
                </div>
              </div>
              <div className="relative mt-10 flex items-center gap-3"><Avatar name="Zia Hussain" src="/profile_images/zia-cutout-sm.webp" size={44} /><div><div className="text-[14px] font-semibold">Zia Hussain</div><div className="text-[12.5px]" style={{ color: "rgba(255,255,255,0.6)" }}>Reads every one of these himself</div></div></div>
            </div>

            {/* the stepper */}
            <div className="bg-white p-6 sm:p-10">
              {phase !== "booked" ? (
                <>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">{[0, 1, 2, 3].map((s) => <span key={s} className="h-1.5 rounded-full transition-all duration-300" style={{ width: s === step ? 28 : 10, background: s <= step ? ORANGE : "rgba(20,18,16,0.12)" }} />)}</div>
                    <div className="text-[12.5px] font-medium" style={{ color: MUTE }}>{step < 3 ? `Question ${step + 1} of 3` : "Last step"}</div>
                  </div>
                  <div className="relative mt-8 min-h-[300px]">
                    <AnimatePresence mode="wait" initial={false}>
                      {step < 3 ? (
                        <motion.div key={step} initial={reduceMotion ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.3, ease: EASE }}>
                          <h3 style={{ fontFamily: DISPLAY }} className="text-[26px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[30px]">{STEPS[step].title}</h3>
                          <div className="mt-6 grid gap-3 sm:grid-cols-2">
                            {STEPS[step].opts.map((o) => { const on = answers[STEPS[step].key] === o.id; return (
                              <button key={o.id} type="button" onClick={() => pick(STEPS[step].key, o.id, step + 1)} aria-pressed={on} className="tile flex items-center gap-4 rounded-[16px] p-4 text-left" style={{ background: on ? INK : WHITE, color: on ? "#fff" : INK, boxShadow: `inset 0 0 0 1px ${on ? INK : "rgba(20,18,16,0.12)"}` }}>
                                <span className="grid h-11 w-11 flex-none place-items-center rounded-[12px]" style={{ background: on ? "rgba(255,255,255,0.12)" : CREAM, color: on ? "#fff" : ORANGE }}>{o.icon}</span>
                                <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold leading-tight">{o.label}</span>{o.sub && <span className="mt-0.5 block text-[12.5px]" style={{ color: on ? "rgba(255,255,255,0.65)" : STONE }}>{o.sub}</span>}</span>
                                <span className="grid h-6 w-6 flex-none place-items-center rounded-full" style={{ background: on ? ORANGE : "rgba(20,18,16,0.06)", color: "#fff" }}>{on && <Check size={13} strokeWidth={3} />}</span>
                              </button>
                            ); })}
                          </div>
                          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-medium" style={{ color: STONE }}><ArrowLeft size={14} />Back</button>}
                        </motion.div>
                      ) : (
                        <motion.form key="contact" onSubmit={submit} noValidate initial={reduceMotion ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.3, ease: EASE }}>
                          <div className="absolute -left-[9999px] top-0" aria-hidden="true"><label htmlFor="audit_company_confirm">Leave this field empty</label><input id="audit_company_confirm" name="company_confirm" type="text" tabIndex={-1} autoComplete="off" value={contact.company_confirm} onChange={(e) => setContact((c) => ({ ...c, company_confirm: e.target.value }))} /></div>
                          <h3 style={{ fontFamily: DISPLAY }} className="text-[26px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[30px]">Where should I send the page?</h3>
                          <div className="mt-6 grid gap-4 sm:grid-cols-2">
                            <div><label htmlFor="audit_name" className="text-[13px] font-medium" style={{ color: touched && missing.includes("name") ? ORANGE : INK }}>Your name</label><input id="audit_name" className={`${input} mt-2`} style={inputStyle(touched && missing.includes("name"))} placeholder="Daniel Okafor" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} autoComplete="name" autoFocus /></div>
                            <div><label htmlFor="audit_email" className="text-[13px] font-medium" style={{ color: touched && missing.includes("email") ? ORANGE : INK }}>Email</label><input id="audit_email" type="email" inputMode="email" className={`${input} mt-2`} style={inputStyle(touched && missing.includes("email"))} placeholder="you@company.com" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} autoComplete="email" /></div>
                            <div className="sm:col-span-2"><label htmlFor="audit_business" className="flex items-baseline justify-between text-[13px] font-medium"><span>What the business does</span><span className="text-[12px]" style={{ color: MUTE }}>Optional</span></label><input id="audit_business" className={`${input} mt-2`} style={inputStyle(false)} placeholder="Commercial cleaning, 14 staff, UK" value={contact.business} onChange={(e) => setContact((c) => ({ ...c, business: e.target.value }))} autoComplete="organization" /></div>
                          </div>
                          {touched && missing.length > 0 && <p role="alert" className="mt-4 text-[13.5px] font-medium" style={{ color: ORANGE }}>{missing.includes("email") && contact.email ? "That email doesn't look right." : "I need a name and an email to send the page to."}</p>}
                          <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <Cta type="submit" size="lg" disabled={phase === "submitting"} className="w-full sm:w-auto">{phase === "submitting" ? "One second…" : "Continue to pick a time"}</Cta>
                            <span className="text-[12.5px]" style={{ color: MUTE }}>Used to prepare your audit. Nothing else, ever.</span>
                          </div>
                          <button type="button" onClick={() => setStep(2)} className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-medium" style={{ color: STONE }}><ArrowLeft size={14} />Back</button>
                        </motion.form>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              ) : (
                <div>
                  <div className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: GREEN }}><span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ background: GREEN }}><Check size={12} strokeWidth={3} /></span>Got it, {contact.name.trim().split(" ")[0]}. Last step.</div>
                  <h3 style={{ fontFamily: DISPLAY }} className="mt-3 text-[26px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[30px]">Pick a time that suits you.</h3>
                  <p className="mt-2 text-[14.5px]" style={{ color: STONE }}>Thirty minutes, on video, in your timezone.</p>
                  <div className="calendly-inline-widget mt-4" data-url={calendlyUrl} style={{ minWidth: "320px", height: "680px" }} />
                  <div className="mt-2 text-center text-[12.5px]" style={{ color: MUTE }}>Calendar not loading? <a href={calendlyUrl} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4" style={{ color: INK }}>Open it in a new tab</a>.</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================== PROOF */}
      <section id="proof" className="scroll-mt-20 pt-24 sm:pt-32">
        <div className="mx-auto max-w-[1120px] px-6">
          <motion.div {...reveal()} className="mx-auto max-w-[640px] text-center"><Eyebrow>Results</Eyebrow><h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">In their words, not mine.</h2></motion.div>
          <motion.div {...reveal(0.06)} className="card mx-auto mt-14 max-w-[880px] overflow-hidden p-3">
            <ProofFilm />
            <div className="flex items-center justify-between gap-4 px-4 py-4">
              <div className="flex items-center gap-3"><Avatar name="Josh Nyce" tone="#DDE9FB" size={40} /><div><div className="text-[14px] font-semibold">Josh Nyce</div><div className="text-[12.5px]" style={{ color: STONE }}>Founder, Fast Track · US · “Three weeks, after I'd tried for two years.”</div></div></div>
              <div className="hidden items-center gap-2 text-[12.5px] font-medium sm:flex" style={{ color: STONE }}><PlatformIcon platform="Trustpilot" size={14} />Trustpilot</div>
            </div>
          </motion.div>
        </div>
        {/* drifting carousel, full width */}
        <div className="relative mt-10 overflow-hidden py-2" style={{ maskImage: "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)", WebkitMaskImage: "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)" }}>
          <div className="marquee">
            {[...marquee, ...marquee].map((t, i) => (
              <figure key={`${t.id}-${i}`} className="card m-0 w-[340px] flex-none p-5">
                <div className="flex items-center justify-between"><Stars />{t.platform && <span className="inline-flex items-center gap-1.5 text-[12px] font-medium" style={{ color: STONE }}><PlatformIcon platform={t.platform} size={12} />{t.platform}</span>}</div>
                <blockquote className="m-0 mt-3 text-[14px] leading-[1.55]">“{t.quote}”</blockquote>
                <figcaption className="mt-4 flex items-center gap-3"><Avatar name={t.author} tone={tones[i % tones.length]} size={34} /><div className="min-w-0"><div className="truncate text-[13px] font-semibold">{t.author}</div><div className="truncate text-[12px]" style={{ color: STONE }}>{t.role}</div></div></figcaption>
              </figure>
            ))}
          </div>
        </div>
        <motion.div {...reveal()} className="mx-auto mt-14 grid max-w-[1120px] grid-cols-2 gap-6 px-6 sm:grid-cols-4">
          {[[PROOF.projects, "projects shipped"], [PROOF.clients, "clients"], [PROOF.countries, "countries"], [PROOF.reviews, "five-star reviews"]].map(([n, l]) => <div key={l} className="text-center"><div style={{ fontFamily: DISPLAY }} className="text-[40px] font-bold leading-none tracking-[-0.04em] sm:text-[48px]">{n}</div><div className="mt-2 text-[13.5px]" style={{ color: STONE }}>{l}</div></div>)}
        </motion.div>
      </section>

      {/* ============================================================= FAQ */}
      <section id="faq" className="mx-auto max-w-[760px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <motion.h2 {...reveal()} style={{ fontFamily: DISPLAY }} className="text-center text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[40px]">Questions people ask first.</motion.h2>
        <motion.div {...reveal(0.06)} className="mt-10 space-y-3">
          {FAQ.map((item, i) => { const open = openFaq === i; return (
            <div key={item.q} className="card overflow-hidden">
              <button type="button" onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-[16px] font-semibold">{item.q}<span className="grid h-7 w-7 flex-none place-items-center rounded-full transition-transform duration-200" style={{ background: open ? INK : CREAM, color: open ? "#fff" : INK, transform: open ? "rotate(45deg)" : "none" }}><span className="block text-[18px] leading-none" aria-hidden="true">+</span></span></button>
              <div className="grid transition-[grid-template-rows] duration-300 ease-out" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}><div className="overflow-hidden"><p className="px-6 pb-6 text-[14.5px] leading-[1.65]" style={{ color: STONE }}>{item.a}</p></div></div>
            </div>
          ); })}
        </motion.div>
      </section>

      {/* ======================================================= FINAL ASK */}
      <section className="relative mx-auto max-w-[1120px] px-6 pb-10 pt-24 sm:pt-32">
        <div className="on-dark relative overflow-hidden rounded-[28px] px-6 py-16 text-center sm:py-24" style={{ background: INK, color: "#fff" }}>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3" style={{ background: "radial-gradient(60% 80% at 50% 100%, rgba(236,91,43,0.5), transparent 70%)" }} />
          <motion.div {...reveal()} className="relative">
            <div className="mx-auto mb-6 flex w-fit items-center gap-3 rounded-full py-1.5 pl-1.5 pr-4" style={{ background: "rgba(255,255,255,0.1)" }}><Avatar name="Zia Hussain" src="/profile_images/zia-cutout-sm.webp" size={30} /><span className="text-[13px] font-medium">Zia Hussain · Co-founder, Zumetrix Labs</span></div>
            <h2 style={{ fontFamily: DISPLAY }} className="mx-auto max-w-[16ch] text-[34px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[52px]">Thirty minutes. Three leaks. In writing.</h2>
            <p className="mx-auto mt-5 max-w-[40ch] text-[16px] leading-[1.55]" style={{ color: "rgba(255,255,255,0.7)" }}>Free, no pitch, and the page is yours whatever you decide.</p>
            <div className="mt-8 flex justify-center"><Cta size="lg" onClick={() => scrollTo("final")}>Get my free audit</Cta></div>
          </motion.div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1120px] flex-col gap-3 px-6 pb-10 text-[12.5px] sm:flex-row sm:items-center sm:justify-between" style={{ color: MUTE }}>
        <div className="flex items-center gap-2"><Mark size={22} /><span>© {new Date().getFullYear()} Zia Hussain · Zumetrix Labs · Karachi, working worldwide</span></div>
        <div className="flex gap-5"><span>hello@zumetrix.com</span><a href="/privacy-policy" className="underline underline-offset-4">Privacy</a></div>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-[max(12px,env(safe-area-inset-bottom))] transition-all duration-300 lg:hidden" style={{ opacity: stickyHidden ? 0 : 1, transform: stickyHidden ? "translateY(12px)" : "none", pointerEvents: stickyHidden ? "none" : "auto" }} aria-hidden={stickyHidden}>
        <Cta size="lg" className="w-full max-w-[420px] justify-between" onClick={() => scrollTo("sticky")} tabIndex={stickyHidden ? -1 : 0}>Get my free audit</Cta>
      </div>

      {phase === "failed" && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-6" role="dialog" aria-modal="true" aria-labelledby="audit-fail-title">
          <div className="w-full max-w-[420px] rounded-[20px] bg-white p-7">
            <h3 id="audit-fail-title" style={{ fontFamily: DISPLAY }} className="text-[22px] font-bold tracking-[-0.02em]">That didn't send.</h3>
            <p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{error} Your answers are still here. Try once more, or email <span className="font-semibold" style={{ color: INK }}>hello@zumetrix.com</span>.</p>
            <div className="mt-6"><Cta kind="ink" arrow={false} onClick={() => setPhase("form")}>Try again</Cta></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditPage;
