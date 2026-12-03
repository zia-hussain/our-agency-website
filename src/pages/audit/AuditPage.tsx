import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, FileText, Play, Search, Star, Wrench } from "lucide-react";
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
 * Built like a product landing page with room to breathe: white ground,
 * very generous vertical space, one centred headline, one big product
 * window under it with a soft glow behind (the audit as a dashboard), a
 * strip of the platforms the reviews live on, three spaced feature cards,
 * a form that reads as a form (labels, tall fields, one button), three
 * review cards, a short FAQ and one final ask.
 *
 * Logic: three taps → verdict → name + email → Calendly inline, prefilled.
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

// ---------- the check ----------
const RUNS_ON = [
  { id: "chat-sheets", label: "WhatsApp + spreadsheets" },
  { id: "tools", label: "Tools that don't talk" },
  { id: "custom", label: "Custom software" },
  { id: "mix", label: "A bit of everything" },
] as const;
const LEAKS = [
  { id: "manual", label: "Manual work" },
  { id: "stuck", label: "Software nobody trusts" },
  { id: "none", label: "One person's head" },
  { id: "unsure", label: "Not sure" },
] as const;
const TEAM = [
  { id: "s", label: "1–5", hours: "10–20" },
  { id: "m", label: "6–15", hours: "20–45" },
  { id: "l", label: "16–50", hours: "45–120" },
  { id: "xl", label: "50+", hours: "120+" },
] as const;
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

type Phase = "check" | "submitting" | "booked" | "failed";
interface Answers { runsOn: string; leak: string; team: string }

// ---------- pieces ----------
const Btn: React.FC<{ children: React.ReactNode; onClick?: () => void; kind?: "ink" | "orange" | "ghost"; size?: "md" | "lg"; type?: "button" | "submit"; disabled?: boolean; innerRef?: React.Ref<HTMLButtonElement>; tabIndex?: number; className?: string }> =
  ({ children, onClick, kind = "ink", size = "md", type = "button", disabled, innerRef, tabIndex, className = "" }) => {
    const style: React.CSSProperties =
      kind === "ink" ? { background: INK, color: "#fff" } :
      kind === "orange" ? { background: ORANGE, color: "#fff", boxShadow: "0 12px 28px -12px rgba(236,91,43,0.75)" } :
      { background: WHITE, color: INK, boxShadow: `inset 0 0 0 1px rgba(20,18,16,0.14)` };
    return <button ref={innerRef} type={type} onClick={onClick} disabled={disabled} tabIndex={tabIndex} className={`btn btn-${kind} inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold disabled:cursor-wait disabled:opacity-80 ${size === "lg" ? "h-[52px] px-7 text-[15.5px]" : "h-[40px] px-[18px] text-[14px]"} ${className}`} style={style}>{children}</button>;
  };

const Stars: React.FC<{ size?: number; color?: string }> = ({ size = 12, color = ORANGE }) => (
  <span className="inline-flex gap-[2px]" aria-label="5 stars" style={{ color }}>{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} className="fill-current" strokeWidth={0} />)}</span>
);

const Eyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="inline-flex items-center rounded-full px-3.5 py-1.5 text-[12.5px] font-medium" style={{ background: CREAM, color: INK }}>{children}</span>
);

const revealProps = (reduceMotion: boolean | null, delay = 0) =>
  reduceMotion ? {} : { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.2 }, transition: { duration: 0.6, delay, ease: EASE } };

// Avatar with initials; swap for a photo by passing src.
const Avatar: React.FC<{ name: string; src?: string; size?: number; tone?: string }> = ({ name, src, size = 40, tone = "#FBE3D9" }) => {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  return src
    ? <img src={src} alt="" width={size} height={size} loading="lazy" className="rounded-full object-cover" style={{ width: size, height: size }} />
    : <span className="grid flex-none place-items-center rounded-full font-bold" style={{ width: size, height: size, background: tone, color: INK, fontFamily: DISPLAY, fontSize: size * 0.36 }}>{initials}</span>;
};

// ---------- the product window: the audit as a dashboard ----------
const BARS = [34, 40, 38, 46, 44, 52, 50, 58, 56, 64, 70, 78];
const Dashboard: React.FC = () => (
  <div className="overflow-hidden rounded-[20px] bg-white sm:rounded-[24px]" style={{ boxShadow: "0 1px 2px rgba(20,18,16,0.05), 0 60px 120px -40px rgba(20,18,16,0.3), 0 0 0 1px rgba(20,18,16,0.06)" }}>
    <div className="flex items-center gap-3 border-b px-4 py-3" style={{ borderColor: LINE }}>
      <div className="flex gap-1.5">{["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} className="block h-[10px] w-[10px] rounded-full" style={{ background: c }} />)}</div>
      <div className="mx-auto rounded-md px-3 py-1 text-[11.5px]" style={{ background: CREAM, color: STONE }}>zumetrix.com/audit · Northline Cleaning</div>
    </div>
    <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1fr_280px] lg:gap-6">
      <div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[["Leaking", "$3,500", "/ month", ORANGE], ["Hours lost", "35", "/ month", INK], ["Leaks found", "3", "priced", INK], ["Time to fix", "3 wks", "all three", INK]].map(([l, v, u, c]) => (
            <div key={String(l)} className="rounded-[14px] p-4" style={{ background: CREAM }}>
              <div className="text-[11.5px]" style={{ color: STONE }}>{l}</div>
              <div className="mt-1.5 flex items-baseline gap-1.5"><span style={{ fontFamily: DISPLAY, color: String(c) }} className="text-[24px] font-bold leading-none tracking-[-0.03em]">{v}</span><span className="text-[11px]" style={{ color: MUTE }}>{u}</span></div>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-[14px] border p-4 sm:p-5" style={{ borderColor: LINE }}>
          <div className="flex items-center justify-between">
            <div><div className="text-[13.5px] font-semibold">Money leaking, by month</div><div className="mt-0.5 text-[11.5px]" style={{ color: ORANGE }}>↑ 18% more than a year ago</div></div>
            <div className="hidden rounded-full border px-2.5 py-1 text-[11px] sm:block" style={{ borderColor: LINE, color: STONE }}>Last 12 months</div>
          </div>
          <div className="relative mt-5 h-[150px] sm:h-[180px]">
            <div className="absolute right-[2%] top-0 rounded-[10px] bg-white px-2.5 py-1.5 text-[11px] shadow-[0_8px_20px_-8px_rgba(20,18,16,0.35)]" style={{ boxShadow: `0 8px 20px -8px rgba(20,18,16,0.35), inset 0 0 0 1px ${LINE}` }}><span style={{ color: STONE }}>This month · </span><span className="font-semibold">$3,480</span></div>
            <div className="flex h-full items-end gap-[5px] sm:gap-2">
              {BARS.map((h, i) => (
                <motion.div key={i} initial={{ height: 0 }} whileInView={{ height: `${h}%` }} viewport={{ once: true }} transition={{ duration: 0.7, delay: 0.1 + i * 0.04, ease: EASE }} className="w-full rounded-t-[6px]" style={{ background: i >= 9 ? ORANGE : "rgba(20,18,16,0.09)" }} />
              ))}
            </div>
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
          <ul className="mt-3 space-y-3">
            {[["Every job typed 3×", "$1,100", "Double entry"], ["Invoices leave late", "$2,400", "Cash delay"], ["Owner dispatches", "9 hrs", "Owner time"]].map(([n, v, t]) => (
              <li key={String(n)} className="flex items-center justify-between gap-3 border-t pt-3 text-[12.5px]" style={{ borderColor: LINE }}>
                <div><div className="font-medium">{n}</div><div className="text-[11px]" style={{ color: MUTE }}>{t}</div></div>
                <div style={{ fontFamily: DISPLAY }} className="font-bold">{v}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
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
      <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play Josh's film"} className="absolute inset-0 grid place-items-center">
        {!playing && <span className="btn inline-flex items-center gap-3 rounded-full bg-white py-2 pl-5 pr-2 text-[14.5px] font-semibold" style={{ color: INK }}>Watch · 1:26<span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: ORANGE }}><Play size={14} className="ml-0.5 fill-current" strokeWidth={0} /></span></span>}
      </button>
    </div>
  );
};

const Field: React.FC<{ id: string; label: string; optional?: boolean; bad?: boolean; children: React.ReactNode }> = ({ id, label, optional, bad, children }) => (
  <div>
    <label htmlFor={id} className="flex items-baseline justify-between text-[13px] font-medium"><span style={{ color: bad ? ORANGE : INK }}>{label}</span>{optional && <span className="text-[12px]" style={{ color: MUTE }}>Optional</span>}</label>
    <div className="mt-2">{children}</div>
  </div>
);

// ---------- page ----------
const AuditPage: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const formRef = useRef<HTMLDivElement>(null);
  const heroCtaRef = useRef<HTMLButtonElement>(null);
  const [answers, setAnswers] = useState<Answers>({ runsOn: "", leak: "", team: "" });
  const [phase, setPhase] = useState<Phase>("check");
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
  const answer = useCallback((key: keyof Answers, value: string) => {
    if (!startedRef.current) { startedRef.current = true; trackEvent("audit_check_start"); }
    setAnswers((a) => { const next = { ...a, [key]: value }; if (next.runsOn && next.leak && next.team && !(a.runsOn && a.leak && a.team)) trackEvent("audit_check_complete", next); return next; });
  }, []);

  const complete = Boolean(answers.runsOn && answers.leak && answers.team);
  const verdict = answers.leak ? VERDICT[answers.leak] : null;
  const team = TEAM.find((t) => t.id === answers.team);

  const missing = useMemo(() => {
    const m: string[] = [];
    if (!contact.name.trim()) m.push("name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) m.push("email");
    if (!complete) m.push("check");
    return m;
  }, [contact, complete]);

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
    const onMessage = (e: MessageEvent) => { const type = (e.data && (e.data as { event?: string }).event) || ""; if (type === "calendly.event_scheduled") { trackEvent("audit_booked", { method: "calendly" }); trackEvent("schedule_consultation", { method: "calendly", source: "free-audit" }); } };
    window.addEventListener("message", onMessage);
    if (!document.getElementById("calendly-widget-script")) { const s = document.createElement("script"); s.id = "calendly-widget-script"; s.src = "https://assets.calendly.com/assets/external/widget.js"; s.async = true; document.body.appendChild(s); }
    const t = window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }), 80);
    return () => { window.removeEventListener("message", onMessage); window.clearTimeout(t); };
  }, [phase, reduceMotion]);

  const quotes = useMemo(() => { const by = (n: string) => TESTIMONIALS.find((t) => t.author.toLowerCase().startsWith(n)); return [by("nathan"), by("james"), by("andi")].filter(Boolean) as typeof TESTIMONIALS; }, []);
  const stickyHidden = formInView || heroCtaInView || phase === "booked";
  const reveal = (delay = 0) => revealProps(reduceMotion, delay);
  const input = "w-full rounded-[12px] bg-white px-4 text-[15px] leading-none outline-none placeholder:text-[#B5AEA5]";
  const inputStyle = (bad: boolean): React.CSSProperties => ({ fontFamily: SANS, color: INK, height: 52, boxShadow: `inset 0 0 0 1px ${bad ? ORANGE : "rgba(20,18,16,0.14)"}` });

  const Chip: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode }> = ({ on, onClick, children }) => (
    <button type="button" onClick={onClick} aria-pressed={on} className="chip rounded-full px-4 py-2.5 text-[13.5px] font-medium" style={{ boxShadow: `inset 0 0 0 1px ${on ? INK : "rgba(20,18,16,0.14)"}`, background: on ? INK : WHITE, color: on ? "#fff" : INK }}>{children}</button>
  );

  return (
    <div className="zia-audit min-h-screen" style={{ background: WHITE, color: INK, fontFamily: SANS }}>
      <SEO title="Free audit: where your business loses money — Zia Hussain" description="A 30-minute call with Zia Hussain, co-founder of Zumetrix Labs. You leave with the three places your business loses money, in writing. Free, no pitch." url="https://zumetrix.com/audit" noIndex />
      <Helmet>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@600;700;800&family=Funnel+Sans:wght@400;500;600;700&display=swap" />
        <meta name="theme-color" content={WHITE} />
        <style>{`
          .zia-audit ::selection { background: ${ORANGE}; color: #fff; }
          .zia-audit h1, .zia-audit h2, .zia-audit h3 { color: ${INK} !important; cursor: auto; }
          .zia-audit .on-dark h2, .zia-audit .on-dark h3 { color: #fff !important; }
          .zia-audit .btn { transition: transform .18s cubic-bezier(.22,1,.36,1), background-color .18s ease, box-shadow .25s ease; }
          .zia-audit .btn:hover { transform: translateY(-1px); }
          .zia-audit .btn:active { transform: translateY(0); }
          .zia-audit .btn-ink:hover { background: #000 !important; }
          .zia-audit .btn-orange:hover { background: #D94E20 !important; }
          .zia-audit .btn-ghost:hover { background: ${CREAM} !important; }
          .zia-audit .chip { transition: box-shadow .15s ease, background-color .15s ease, color .15s ease; }
          .zia-audit .chip:hover { box-shadow: inset 0 0 0 1px rgba(20,18,16,.5); }
          .zia-audit input:focus { box-shadow: inset 0 0 0 1.5px ${INK}, 0 0 0 4px rgba(20,18,16,0.06) !important; }
          .zia-audit video::cue { background: rgba(0,0,0,.55); color: #fff; font-family: ${SANS}; font-size: 15px; }
          .zia-audit .card { background: #fff; border-radius: 20px; box-shadow: 0 1px 2px rgba(20,18,16,.04), 0 0 0 1px ${LINE}; }
          .zia-audit .lift { transition: transform .25s cubic-bezier(.22,1,.36,1), box-shadow .25s ease; }
          .zia-audit .lift:hover { transform: translateY(-3px); box-shadow: 0 24px 40px -24px rgba(20,18,16,.25), 0 0 0 1px ${LINE}; }
        `}</style>
      </Helmet>

      {/* ============================================================ NAV */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md" style={{ borderBottom: `1px solid ${LINE}` }}>
        <div className="mx-auto flex h-[64px] max-w-[1120px] items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-[9px] text-[14px] font-bold text-white" style={{ background: INK, fontFamily: DISPLAY }}>Z</span>
            <span style={{ fontFamily: DISPLAY }} className="text-[16px] font-bold tracking-[-0.02em]">Zia Hussain</span>
          </div>
          <nav className="hidden items-center gap-8 text-[14px] font-medium md:flex" style={{ color: STONE }}>
            <a href="#how" className="hover:text-black">How it works</a><a href="#proof" className="hover:text-black">Results</a><a href="#faq" className="hover:text-black">FAQ</a>
          </nav>
          <Btn onClick={() => scrollTo("nav")}>Get my free audit</Btn>
        </div>
      </header>

      {/* =========================================================== HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[900px]" style={{ background: "radial-gradient(60% 50% at 50% 38%, rgba(236,91,43,0.16), transparent 70%)" }} />
        <div className="relative mx-auto max-w-[1120px] px-6 pt-20 text-center sm:pt-28 lg:pt-32">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}><Eyebrow>Free audit · 30 minutes · No pitch</Eyebrow></motion.div>
          <motion.h1 initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.05, ease: EASE }} style={{ fontFamily: DISPLAY }} className="mx-auto mt-7 max-w-[16ch] text-[42px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[60px] lg:text-[72px]">
            Find where your business is <span style={{ color: ORANGE }}>losing money</span>.
          </motion.h1>
          <motion.p initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.14, ease: EASE }} className="mx-auto mt-6 max-w-[52ch] text-[16.5px] leading-[1.55] sm:text-[18px]" style={{ color: STONE }}>
            A 30-minute call with me, and you walk away with the three places it leaks — in writing, with a number on each. Free. No deck, no pitch.
          </motion.p>
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.22, ease: EASE }} className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Btn size="lg" kind="orange" innerRef={heroCtaRef} onClick={() => scrollTo("hero")}>Get my free audit<ArrowRight size={17} strokeWidth={2.5} /></Btn>
            <Btn size="lg" kind="ghost" onClick={() => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" })}><Play size={12} className="fill-current" strokeWidth={0} />How it works</Btn>
          </motion.div>
        </div>
        <motion.div initial={reduceMotion ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.3, ease: EASE }} className="relative mx-auto mt-16 max-w-[1120px] px-6 sm:mt-20">
          <Dashboard />
        </motion.div>
      </section>

      {/* ===================================================== REVIEWED ON */}
      <section className="mx-auto max-w-[1120px] px-6 pt-16 sm:pt-20">
        <div className="flex flex-col items-center justify-between gap-8 border-y py-8 lg:flex-row" style={{ borderColor: LINE }}>
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-[12px] text-white" style={{ background: "#14A800" }}><PlatformIcon platform="Upwork" size={22} className="text-white" /></span>
            <div><div className="flex items-center gap-2"><Stars size={13} /><span className="text-[14px] font-semibold">{PROOF.upwork}</span></div><div className="text-[13px]" style={{ color: STONE }}>{PROOF.reviews} five-star reviews across platforms</div></div>
          </div>
          <div className="flex flex-col items-center gap-3 lg:items-end">
            <div className="text-[12px] font-medium" style={{ color: MUTE }}>Reviewed on</div>
            <div className="flex flex-wrap items-center justify-center gap-x-9 gap-y-3">
              {(["Upwork", "Fiverr", "Trustpilot", "Clutch", "Google"] as const).map((p) => <span key={p} className="inline-flex items-center gap-2 text-[17px] font-bold tracking-[-0.01em]" style={{ color: "#6B655D" }}><PlatformIcon platform={p} size={20} />{p}</span>)}
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== FEATURES */}
      <section id="how" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <motion.h2 {...reveal()} style={{ fontFamily: DISPLAY }} className="mx-auto max-w-[22ch] text-center text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">Everything you need to see where the money goes, and stop it.</motion.h2>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            { icon: <Search size={20} />, tone: ORANGE, t: "Find the leaks", d: "Thirty minutes on how the business actually runs. I ask the awkward questions. We find the three places it leaks.", l: "What we look at" },
            { icon: <FileText size={20} />, tone: INK, t: "Put a number on each", d: "A one-page report within 24 hours: each leak, what it costs you a month, the fix, and how long it takes.", l: "See a sample page" },
            { icon: <Wrench size={20} />, tone: "#2FB36B", t: "Fix it, or don't", d: "The page is yours. If a fix is worth it, I'll tell you what it takes — a sprint, a build, or nothing. No chasing.", l: "How we work" },
          ].map((f, i) => (
            <motion.div key={f.t} {...reveal(i * 0.07)} className="card lift p-7">
              <span className="grid h-11 w-11 place-items-center rounded-[12px] text-white" style={{ background: f.tone }}>{f.icon}</span>
              <h3 style={{ fontFamily: DISPLAY }} className="mt-6 text-[19px] font-bold tracking-[-0.02em]">{f.t}</h3>
              <p className="mt-3 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{f.d}</p>
              <button type="button" onClick={() => scrollTo("feature")} className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-semibold" style={{ color: f.tone === INK ? ORANGE : String(f.tone) }}>{f.l}<ArrowRight size={14} strokeWidth={2.5} /></button>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ============================================================ FORM */}
      <section ref={formRef} id="audit" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <div className="overflow-hidden rounded-[28px]" style={{ background: CREAM }}>
          <div className="grid lg:grid-cols-[400px_1fr]">
            <div className="on-dark flex flex-col justify-between p-8 sm:p-10" style={{ background: INK, color: "#fff" }}>
              <div>
                <Eyebrow>Free · 30 minutes</Eyebrow>
                <h2 style={{ fontFamily: DISPLAY, color: "#fff" }} className="!text-white mt-6 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[38px]">Get your free audit.</h2>
                <p className="mt-4 text-[15px] leading-[1.6]" style={{ color: "rgba(255,255,255,0.7)" }}>Three quick taps so I come prepared, then pick a time. Takes about a minute.</p>
                <ul className="mt-8 space-y-4">
                  {[["Three taps", "So I know what you run on"], ["Pick a time", "Thirty minutes, on video"], ["Your page", "Within 24 hours of the call"]].map(([t, d], i) => (
                    <li key={t} className="flex items-start gap-3"><span className="grid h-6 w-6 flex-none place-items-center rounded-full text-[11px] font-bold" style={{ background: "rgba(255,255,255,0.12)", fontFamily: DISPLAY }}>{i + 1}</span><div><div className="text-[14px] font-semibold">{t}</div><div className="text-[13px]" style={{ color: "rgba(255,255,255,0.6)" }}>{d}</div></div></li>
                  ))}
                </ul>
              </div>
              <div className="mt-10 flex items-center gap-3">
                <Avatar name="Zia Hussain" src="/profile_images/zia-cutout-sm.webp" size={44} />
                <div><div className="text-[14px] font-semibold">Zia Hussain</div><div className="text-[12.5px]" style={{ color: "rgba(255,255,255,0.6)" }}>Co-founder, Zumetrix Labs</div></div>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-10">
              {phase !== "booked" ? (
                <form onSubmit={submit} noValidate>
                  <div className="absolute -left-[9999px] top-0" aria-hidden="true"><label htmlFor="audit_company_confirm">Leave this field empty</label><input id="audit_company_confirm" name="company_confirm" type="text" tabIndex={-1} autoComplete="off" value={contact.company_confirm} onChange={(e) => setContact((c) => ({ ...c, company_confirm: e.target.value }))} /></div>

                  <div className="text-[12px] font-semibold uppercase tracking-[0.1em]" style={{ color: touched && missing.includes("check") ? ORANGE : MUTE }}>Step 1 · About the business</div>
                  <div className="mt-5 space-y-5">
                    {[{ q: "It runs on", k: "runsOn" as const, opts: RUNS_ON }, { q: "Where it leaks", k: "leak" as const, opts: LEAKS }, { q: "People on the team", k: "team" as const, opts: TEAM }].map(({ q, k, opts }) => (
                      <div key={k} className="grid gap-2 sm:grid-cols-[150px_1fr] sm:items-center">
                        <div className="text-[13.5px] font-medium">{q}</div>
                        <div className="flex flex-wrap gap-2">{opts.map((o) => <Chip key={o.id} on={answers[k] === o.id} onClick={() => answer(k, o.id)}>{o.label}</Chip>)}</div>
                      </div>
                    ))}
                  </div>

                  <AnimatePresence initial={false}>
                    {complete && verdict && (
                      <motion.div key="v" initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="mt-6 flex items-start gap-3 rounded-[14px] p-4" style={{ background: "rgba(236,91,43,0.08)" }}>
                        <span className="grid h-7 w-7 flex-none place-items-center rounded-full text-white" style={{ background: ORANGE }}><Search size={13} /></span>
                        <div className="text-[13.5px] leading-[1.55]"><span className="font-semibold">My first read: look at {verdict.leak}.</span> <span style={{ color: STONE }}>{verdict.why} At {team?.label} people that's typically {team?.hours} hours a month.</span></div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="mt-9 border-t pt-8" style={{ borderColor: LINE }}>
                    <div className="text-[12px] font-semibold uppercase tracking-[0.1em]" style={{ color: MUTE }}>Step 2 · Where to send the page</div>
                    <div className="mt-5 grid gap-5 sm:grid-cols-2">
                      <Field id="audit_name" label="Your name" bad={touched && missing.includes("name")}><input id="audit_name" className={input} style={inputStyle(touched && missing.includes("name"))} placeholder="Daniel Okafor" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} autoComplete="name" /></Field>
                      <Field id="audit_email" label="Email" bad={touched && missing.includes("email")}><input id="audit_email" type="email" inputMode="email" className={input} style={inputStyle(touched && missing.includes("email"))} placeholder="you@company.com" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} autoComplete="email" /></Field>
                      <div className="sm:col-span-2"><Field id="audit_business" label="What the business does" optional><input id="audit_business" className={input} style={inputStyle(false)} placeholder="Commercial cleaning, 14 staff, UK" value={contact.business} onChange={(e) => setContact((c) => ({ ...c, business: e.target.value }))} autoComplete="organization" /></Field></div>
                    </div>
                    {touched && missing.length > 0 && <p role="alert" className="mt-4 text-[13.5px] font-medium" style={{ color: ORANGE }}>{missing.includes("check") ? "Pick one answer in each row above, so I come prepared." : missing.includes("email") && contact.email ? "That email doesn't look right." : "I need a name and an email to send the page to."}</p>}
                    <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <Btn type="submit" size="lg" kind="orange" disabled={phase === "submitting"} className="w-full sm:w-auto">{phase === "submitting" ? (<><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />One second…</>) : (<>Continue to pick a time<ArrowRight size={16} strokeWidth={2.5} /></>)}</Btn>
                      <span className="text-[12.5px]" style={{ color: MUTE }}>Used to prepare your audit. Nothing else, ever.</span>
                    </div>
                  </div>
                </form>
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
      <section id="proof" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <motion.div {...reveal()} className="mx-auto max-w-[640px] text-center">
          <Eyebrow>Results</Eyebrow>
          <h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">In their words, not mine.</h2>
        </motion.div>
        <div className="mt-14 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <motion.div {...reveal()} className="card self-start overflow-hidden p-3">
            <ProofFilm />
            <div className="flex items-center justify-between gap-4 px-4 py-4">
              <div className="flex items-center gap-3"><Avatar name="Josh Nyce" tone="#DDE9FB" size={40} /><div><div className="text-[14px] font-semibold">Josh Nyce</div><div className="text-[12.5px]" style={{ color: STONE }}>Founder, Fast Track · US</div></div></div>
              <div className="flex items-center gap-2 text-[12.5px] font-medium" style={{ color: STONE }}><PlatformIcon platform="Trustpilot" size={14} />Trustpilot</div>
            </div>
          </motion.div>
          <div className="grid gap-6">
            {quotes.slice(0, 2).map((t, i) => (
              <motion.figure key={t.id} {...reveal(0.06 + i * 0.06)} className="card m-0 p-6">
                <Stars />
                <blockquote className="m-0 mt-3 text-[15px] leading-[1.6]">“{t.quote.length > 170 ? t.quote.slice(0, 167).trimEnd() + "…" : t.quote}”</blockquote>
                <figcaption className="mt-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3"><Avatar name={t.author} tone={i ? "#E3F3E8" : "#FBE3D9"} size={36} /><div><div className="text-[13.5px] font-semibold">{t.author}</div><div className="text-[12px]" style={{ color: STONE }}>{t.role}</div></div></div>
                  {t.platform && <span className="inline-flex items-center gap-1.5 text-[12px] font-medium" style={{ color: STONE }}><PlatformIcon platform={t.platform} size={13} />{t.platform}</span>}
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
        <motion.div {...reveal()} className="mt-14 grid grid-cols-2 gap-6 sm:grid-cols-4">
          {[[PROOF.projects, "projects shipped"], [PROOF.clients, "clients"], [PROOF.countries, "countries"], [PROOF.reviews, "five-star reviews"]].map(([n, l]) => (
            <div key={l} className="text-center"><div style={{ fontFamily: DISPLAY }} className="text-[40px] font-bold leading-none tracking-[-0.04em] sm:text-[48px]">{n}</div><div className="mt-2 text-[13.5px]" style={{ color: STONE }}>{l}</div></div>
          ))}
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
            <h2 style={{ fontFamily: DISPLAY, color: "#fff" }} className="!text-white mx-auto max-w-[16ch] text-[34px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[52px]">Thirty minutes. Three leaks. In writing.</h2>
            <p className="mx-auto mt-5 max-w-[40ch] text-[16px] leading-[1.55]" style={{ color: "rgba(255,255,255,0.7)" }}>Free, no pitch, and the page is yours whatever you decide.</p>
            <div className="mt-8"><Btn size="lg" kind="orange" onClick={() => scrollTo("final")}>Get my free audit<ArrowRight size={17} strokeWidth={2.5} /></Btn></div>
          </motion.div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1120px] flex-col gap-2 px-6 pb-10 text-[12.5px] sm:flex-row sm:items-center sm:justify-between" style={{ color: MUTE }}>
        <div>© {new Date().getFullYear()} Zia Hussain · Zumetrix Labs · Karachi, working worldwide</div>
        <div className="flex gap-5"><span>hello@zumetrix.com</span><a href="/privacy-policy" className="underline underline-offset-4">Privacy</a></div>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-[max(12px,env(safe-area-inset-bottom))] transition-all duration-300 lg:hidden" style={{ opacity: stickyHidden ? 0 : 1, transform: stickyHidden ? "translateY(12px)" : "none", pointerEvents: stickyHidden ? "none" : "auto" }} aria-hidden={stickyHidden}>
        <Btn size="lg" kind="orange" className="w-full max-w-[420px]" onClick={() => scrollTo("sticky")} tabIndex={stickyHidden ? -1 : 0}>Get my free audit<ArrowRight size={17} strokeWidth={2.5} /></Btn>
      </div>

      {phase === "failed" && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-6" role="dialog" aria-modal="true" aria-labelledby="audit-fail-title">
          <div className="w-full max-w-[420px] rounded-[20px] bg-white p-7">
            <h3 id="audit-fail-title" style={{ fontFamily: DISPLAY }} className="text-[22px] font-bold tracking-[-0.02em]">That didn't send.</h3>
            <p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{error} Your answers are still here. Try once more, or email <span className="font-semibold" style={{ color: INK }}>hello@zumetrix.com</span>.</p>
            <div className="mt-6"><Btn onClick={() => setPhase("check")}>Try again</Btn></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditPage;
