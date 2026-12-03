import React, { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Pause, Play, Star } from "lucide-react";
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
 * The one thing every owner who lands here shares: they're still doing by
 * hand what the business should do on its own. The headline says exactly
 * that; the pill rolls through the jobs they recognise. The hero visual is
 * the leak report itself: a dark card where the hours and money count up
 * and three leaks reveal with their fix.
 *
 * Order is the argument: pain (hero) → trust (reviews with their best lines
 * lit) → the ask (the form, which answers back with a live estimate as
 * they fill it) → how it works (looping cards) → trust again (three
 * vertical client films on dark) → FAQ → the ask again (dark, glowing).
 *
 * Logic: tasks + hours + team → live estimate → name + email → Calendly
 * inline, prefilled. routeLead fires generate_lead itself. Noindex.
 */

// ---------- tokens ----------
const BG = "#FBF6F1";
const CREAM = "#F5EEE6";
const INK = "#141210";
const INK2 = "#1D1A17";
const ORANGE = "#EC5B2B";
const STONE = "#6B655D";
const MUTE = "#9A9289";
const LINE = "rgba(20,18,16,0.08)";
const GREEN = "#2FB36B";
const DISPLAY = '"Funnel Display", ui-sans-serif, system-ui, -apple-system, sans-serif';
const SANS = '"Funnel Sans", ui-sans-serif, system-ui, -apple-system, sans-serif';
const EASE = [0.22, 1, 0.36, 1] as const;

const PROOF = { countries: "20+", reviews: "80+", upwork: "5.0", projects: "60+", clients: "50+" };
const ZIA_CALENDLY_URL: string = (import.meta.env.VITE_ZIA_CALENDLY_URL as string | undefined) || WEBSITE_CALENDLY_URL;
const BY_HAND = ["invoicing", "follow-ups", "scheduling", "data entry", "reporting", "quoting"];
const MARK_PATH = "M72.8 37.1 L72.2 36.9 L65.1 45.4 L64.6 46.4 L64.4 53.6 L55.2 62.6 L44.1 62.9 L43.9 62.0 L50.9 53.4 L41.5 53.1 L28.1 70.0 L28.1 71.0 L59.1 70.8 L72.8 56.4 Z M71.9 29.0 L40.8 29.2 L27.2 43.4 L27.2 62.9 L28.5 62.4 L35.4 53.4 L35.6 46.2 L45.0 37.1 L55.9 37.1 L55.9 38.1 L49.0 46.5 L58.2 46.9 L71.8 30.0 Z";
const ZIA = "/profile_images/zia-cutout-sm.webp";

// ---------- the form's vocabulary ----------
// Ordered by how expensive each usually is; the first selected one becomes
// the "biggest leak, probably".
const TASKS = [
  { id: "invoicing", label: "Invoicing", leak: "invoices going out late" },
  { id: "chasing", label: "Chasing payments", leak: "payments chased by hand" },
  { id: "quoting", label: "Quoting", leak: "quotes written from scratch" },
  { id: "scheduling", label: "Scheduling", leak: "scheduling by phone and memory" },
  { id: "entry", label: "Data entry", leak: "the same job typed twice" },
  { id: "followups", label: "Follow-ups", leak: "follow-ups that depend on you remembering" },
  { id: "reports", label: "Reports", leak: "reports built by hand every week" },
  { id: "onboarding", label: "Onboarding clients", leak: "onboarding done one message at a time" },
  { id: "inventory", label: "Stock / inventory", leak: "stock counted by hand" },
];
const HOURS = [
  { id: "h1", label: "Under 5", perWeek: 3 },
  { id: "h2", label: "5–10", perWeek: 7.5 },
  { id: "h3", label: "10–20", perWeek: 15 },
  { id: "h4", label: "20+", perWeek: 25 },
];
const TEAM = [
  { id: "t1", label: "Just me" },
  { id: "t2", label: "2–5" },
  { id: "t3", label: "6–15" },
  { id: "t4", label: "16+" },
];
const FAQ = [
  { q: "Is it actually free, or is this a sales call?", a: "Free. No invoice, no obligation. Some calls turn into work for us; most don't, and you keep the report either way. If nothing's worth fixing, I'll say so." },
  { q: "I'm not technical. Will I understand it?", a: "That's the point of it. The report is written for the owner, not a developer: what's leaking, what it costs, what the fix is, how long it takes." },
  { q: "We don't have any software. Is it still for us?", a: "Especially. Most businesses I talk to run on messages, spreadsheets and one person's memory. We find where that breaks first, and whether software is even the right fix." },
  { q: "What do I need to prepare?", a: "Nothing. Thirty minutes and honesty about how things really run. If you can share a screen, it helps. It isn't required." },
];
// Six reviews, each with the line worth lighting up.
const PICKS: { id: string; hl: string }[] = [
  { id: "nathan-api-rescue", hl: "surely no one builds something that good, that fast" },
  { id: "kelly-longterm", hl: "One of THE BEST Freelancers I have worked with in the over 10 years" },
  { id: "reema", hl: "The best team I have worked with in over a decade" },
  { id: "alan-learning-platform", hl: "You can trust him with any task. He treats the project as his own" },
  { id: "james-floating-stone-ranch", hl: "understood the complexity of my industry and of the project quickly" },
  { id: "dinah-above-and-beyond", hl: "above and beyond" },
];

type Phase = "form" | "submitting" | "booked" | "failed";

// ---------- brand pieces ----------
const Mark: React.FC<{ size?: number; color?: string }> = ({ size = 34, color = INK }) => <svg width={size} height={size} viewBox="22 24 56 52" aria-hidden="true"><path d={MARK_PATH} fill={color} /></svg>;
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
        {children}{arrow && <span className="cta-arrow grid place-items-center rounded-full" style={{ ...circle, width: size === "lg" ? 40 : 32, height: size === "lg" ? 40 : 32 }}><ArrowRight size={size === "lg" ? 17 : 15} strokeWidth={2.5} /></span>}
      </button>
    );
  };
const Stars: React.FC<{ size?: number }> = ({ size = 12 }) => <span className="inline-flex gap-[2px]" aria-label="5 stars" style={{ color: ORANGE }}>{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} className="fill-current" strokeWidth={0} />)}</span>;
const Eyebrow: React.FC<{ children: React.ReactNode; dark?: boolean }> = ({ children, dark }) => <span className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium" style={dark ? { background: "rgba(255,255,255,0.1)", color: "#fff" } : { background: "#fff", color: INK, boxShadow: `inset 0 0 0 1px ${LINE}` }}><span className="dot relative block h-1.5 w-1.5 rounded-full" style={{ background: GREEN }} />{children}</span>;
const revealProps = (reduceMotion: boolean | null, delay = 0) => reduceMotion ? {} : { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.2 }, transition: { duration: 0.6, delay, ease: EASE } };
const Avatar: React.FC<{ name: string; src?: string; size?: number; tone?: string }> = ({ name, src, size = 40, tone = "#FBE3D9" }) => {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  return src ? <img src={src} alt="" width={size} height={size} loading="lazy" className="flex-none rounded-full object-cover object-top" style={{ width: size, height: size, background: CREAM }} /> : <span className="grid flex-none place-items-center rounded-full font-bold" style={{ width: size, height: size, background: tone, color: INK, fontFamily: DISPLAY, fontSize: size * 0.36 }}>{initials}</span>;
};

// The rolling job in the dot pill, on its own line so width can change freely.
const Rolling: React.FC<{ words: string[]; reduceMotion: boolean | null }> = ({ words, reduceMotion }) => {
  const [i, setI] = useState(0);
  useEffect(() => { if (reduceMotion) return; const t = window.setInterval(() => setI((n) => (n + 1) % words.length), 2200); return () => window.clearInterval(t); }, [reduceMotion, words.length]);
  return (
    <motion.span layout transition={{ duration: 0.45, ease: EASE }} className="inline-flex items-center gap-[0.24em] rounded-full pl-[0.4em] pr-[0.46em]" style={{ background: "rgba(236,91,43,0.14)", lineHeight: 1.12 }}>
      <span className="inline-block h-[0.26em] w-[0.26em] flex-none rounded-full" style={{ background: ORANGE }} />
      <span className="relative inline-grid overflow-hidden" style={{ lineHeight: 1.12 }}>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={words[i]} initial={{ y: "110%", opacity: 0, filter: "blur(6px)" }} animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }} exit={{ y: "-110%", opacity: 0, filter: "blur(6px)" }} transition={{ duration: 0.5, ease: EASE }} className="whitespace-nowrap" style={{ gridArea: "1 / 1", color: INK }}>{words[i]}</motion.span>
        </AnimatePresence>
      </span>
    </motion.span>
  );
};

// Count-up number. Re-runs whenever `run` changes.
const useCountUp = (to: number, run: number, ms = 1400) => {
  const [v, setV] = useState(0);
  useEffect(() => { let raf = 0; const t0 = performance.now(); const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms); const e = 1 - Math.pow(1 - p, 3); setV(Math.round(to * e)); if (p < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf); }, [to, run, ms]);
  return v;
};

// ---------- hero visual: the leak report, counting itself up ----------
const LeakReport: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [run, setRun] = useState(0);
  useEffect(() => { if (!inView) return; setRun((r) => r + 1); const t = window.setInterval(() => setRun((r) => r + 1), 9000); return () => window.clearInterval(t); }, [inView]);
  const hours = useCountUp(35, run);
  const money = useCountUp(3480, run, 1800);
  const leaks = [["Invoicing by hand", "6 days late, on average", "$2,400", 68, "Invoice the minute a job is done", "3 days"], ["The same job typed twice", "into the sheet, then the calendar", "$1,100", 32, "One intake that fills both", "2 weeks"], ["You, answering 'where's my order'", "because nobody else can see it", "9 hrs", 14, "Automatic status texts", "1 day"]];
  return (
    <div ref={ref} className="on-dark relative overflow-hidden rounded-[24px]" style={{ background: INK2, color: "#fff", boxShadow: "0 60px 120px -40px rgba(20,18,16,0.5), 0 0 0 1px rgba(255,255,255,0.06)" }}>
      <div className="pointer-events-none absolute -left-32 -top-40 h-[420px] w-[420px] rounded-full" style={{ background: "radial-gradient(closest-side, rgba(236,91,43,0.45), transparent)" }} />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-[380px] w-[380px] rounded-full" style={{ background: "radial-gradient(closest-side, rgba(236,91,43,0.22), transparent)" }} />
      <div className="relative flex items-center justify-between border-b px-5 py-3.5 sm:px-7" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
        <div className="flex items-center gap-2.5 text-[12.5px]"><Mark size={20} color="#fff" /><span className="font-semibold">Your leak report</span><span style={{ color: "rgba(255,255,255,0.5)" }}>· what you get after the call</span></div>
        <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.8)" }}>Sample</span>
      </div>
      <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[300px_1fr] lg:gap-10">
        <div className="flex flex-col justify-between gap-6">
          <div>
            <div className="text-[12px] font-semibold uppercase tracking-[0.1em]" style={{ color: "rgba(255,255,255,0.5)" }}>Hours lost every month</div>
            <div className="mt-2 flex items-baseline gap-2"><span style={{ fontFamily: DISPLAY }} className="text-[72px] font-bold leading-none tracking-[-0.05em] tabular-nums sm:text-[88px]">{hours}</span><span className="text-[15px]" style={{ color: "rgba(255,255,255,0.6)" }}>hrs</span></div>
            <div className="mt-1 text-[13.5px]" style={{ color: "rgba(255,255,255,0.6)" }}>≈ {Math.max(1, Math.round(hours / 8))} working days you're not getting back</div>
          </div>
          <div className="rounded-[16px] p-4" style={{ background: "rgba(255,255,255,0.06)" }}>
            <div className="text-[12px] font-semibold uppercase tracking-[0.1em]" style={{ color: "rgba(255,255,255,0.5)" }}>What that costs</div>
            <div className="mt-1.5 flex items-baseline gap-1.5"><span style={{ fontFamily: DISPLAY, color: "#FF8A5B" }} className="text-[38px] font-bold leading-none tracking-[-0.04em] tabular-nums">${money.toLocaleString()}</span><span className="text-[13px]" style={{ color: "rgba(255,255,255,0.6)" }}>a month</span></div>
          </div>
        </div>
        <div>
          <div className="flex items-baseline justify-between text-[12px]"><span className="font-semibold uppercase tracking-[0.1em]" style={{ color: "rgba(255,255,255,0.5)" }}>The three leaks</span><span style={{ color: "rgba(255,255,255,0.4)" }}>bar = share of the loss</span></div>
          <ol className="mt-3 space-y-2.5">
            {leaks.map(([n, s, v, p, fix, t], i) => (
              <motion.li key={`${n}-${run}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.6, duration: 0.5, ease: EASE }} className="rounded-[14px] p-4" style={{ background: "rgba(255,255,255,0.06)" }}>
                <div className="flex items-baseline justify-between gap-4"><div><div className="text-[14.5px] font-semibold leading-tight">{n}</div><div className="mt-0.5 text-[12px]" style={{ color: "rgba(255,255,255,0.55)" }}>{s}</div></div><div style={{ fontFamily: DISPLAY }} className="whitespace-nowrap text-[18px] font-bold tracking-[-0.02em]">{v}<span className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.5)" }}> / mo</span></div></div>
                <div className="mt-2.5 h-[5px] w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.1)" }}><motion.div key={run} initial={{ width: 0 }} animate={{ width: `${p}%` }} transition={{ delay: 0.7 + i * 0.6, duration: 0.9, ease: EASE }} className="h-full rounded-full" style={{ background: ORANGE }} /></div>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]"><span className="inline-flex items-center gap-1.5" style={{ color: "rgba(255,255,255,0.8)" }}><Check size={12} strokeWidth={3} style={{ color: GREEN }} />{fix}</span><span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: "rgba(255,255,255,0.1)" }}>{t}</span></div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3.5 text-[12.5px] sm:px-7" style={{ borderColor: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.7)" }}>
        <span><span className="font-semibold text-white">What it would take: about 3 weeks.</span> Then it runs without you.</span>
        <span className="inline-flex items-center gap-2"><Avatar name="Zia Hussain" src={ZIA} size={22} />Prepared by Zia, 24 hours after the call</span>
      </div>
    </div>
  );
};

// ---------- how it works: three looping mini-demos ----------
const loopIn = (i: number, total = 3, cycle = 7) => ({ opacity: [0, 1, 1, 0], y: [8, 0, 0, 0], transition: { duration: cycle, times: [0, 0.08, 0.82, 1], delay: (i / total) * cycle * 0.35, repeat: Infinity, ease: "easeOut" as const } });
const MiniFind: React.FC = () => (
  <div className="space-y-2">
    {[["What do you still do by hand?", "Invoices. And chasing them."], ["Who else can do it?", "Nobody, honestly"], ["How long does it take?", "Most of Friday"]].map(([q, a], i) => (
      <motion.div key={q} animate={loopIn(i)} className="flex items-start gap-2">
        <span className="mt-[3px] grid h-4 w-4 flex-none place-items-center rounded-full text-white" style={{ background: i === 2 ? ORANGE : INK }}><Check size={9} strokeWidth={3.5} /></span>
        <div className="flex-1 rounded-[10px] bg-white px-3 py-2 text-[12px]" style={{ boxShadow: `0 0 0 1px ${LINE}` }}><div style={{ color: STONE }}>{q}</div><div className="font-medium">{a}</div></div>
      </motion.div>
    ))}
  </div>
);
const MiniPrice: React.FC = () => (
  <div className="space-y-3">
    {[["Invoicing by hand", "$2,400", 68], ["Typed twice", "$1,100", 32], ["You as dispatcher", "9 hrs", 14]].map(([n, v, p], i) => (
      <div key={String(n)}>
        <div className="flex justify-between text-[12px]"><span style={{ color: STONE }}>{n}</span><motion.span animate={{ opacity: [0, 0, 1, 1, 0], transition: { duration: 7, times: [0, 0.1 + i * 0.08, 0.2 + i * 0.08, 0.82, 1], repeat: Infinity } }} style={{ fontFamily: DISPLAY }} className="font-bold">{v}</motion.span></div>
        <div className="mt-1.5 h-[6px] w-full overflow-hidden rounded-full bg-white" style={{ boxShadow: `inset 0 0 0 1px ${LINE}` }}><motion.div animate={{ width: ["0%", `${p}%`, `${p}%`, "0%"], transition: { duration: 7, times: [0, 0.2 + i * 0.08, 0.82, 1], repeat: Infinity, ease: "easeOut" } }} className="h-full rounded-full" style={{ background: i === 0 ? ORANGE : INK }} /></div>
      </div>
    ))}
    <motion.div animate={{ opacity: [0, 0, 1, 1, 0], y: [6, 6, 0, 0, 0], transition: { duration: 7, times: [0, 0.4, 0.5, 0.82, 1], repeat: Infinity } }} className="flex items-center justify-between rounded-[10px] px-3 py-2 text-[12px] text-white" style={{ background: INK }}><span>Leaking, per month</span><span style={{ fontFamily: DISPLAY }} className="text-[15px] font-bold">$3,500</span></motion.div>
  </div>
);
const MiniFix: React.FC = () => (
  <div>
    <div className="grid grid-cols-3 gap-1.5 text-[10.5px] font-medium" style={{ color: MUTE }}>{["Week 1", "Week 2", "Week 3"].map((w) => <div key={w}>{w}</div>)}</div>
    <div className="mt-2 space-y-2">
      {[["Invoice on done", 0, 1, INK], ["One intake form", 0.3, 1.6, INK], ["Status texts", 2, 3, ORANGE]].map(([t, a, b, c], i) => (
        <div key={String(t)} className="relative h-7 rounded-[8px] bg-white" style={{ boxShadow: `inset 0 0 0 1px ${LINE}` }}>
          <motion.div animate={{ scaleX: [0, 1, 1, 0], transition: { duration: 7, times: [0, 0.15 + i * 0.1, 0.82, 1], repeat: Infinity, ease: "easeOut" } }} className="absolute inset-y-0 flex origin-left items-center overflow-hidden whitespace-nowrap rounded-[8px] px-2.5 text-[11px] font-semibold text-white" style={{ left: `${(Number(a) / 3) * 100}%`, width: `${((Number(b) - Number(a)) / 3) * 100}%`, background: String(c) }}>{t}</motion.div>
        </div>
      ))}
    </div>
    <motion.div animate={{ opacity: [0, 0, 1, 1, 0], transition: { duration: 7, times: [0, 0.5, 0.6, 0.82, 1], repeat: Infinity } }} className="mt-3 flex items-center gap-2 text-[12px]"><span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ background: GREEN }}><Check size={11} strokeWidth={3.5} /></span><span className="font-medium">Runs without you</span><span style={{ color: MUTE }}>· or you keep the report</span></motion.div>
  </div>
);

// ---------- vertical client films (the phone in the middle of each frame) ----------
const Film: React.FC<{ id: "josh" | "reema" | "krystof"; label: string; quote: string }> = ({ id, label, quote }) => {
  const f = TESTIMONIAL_FILMS[id];
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => { const v = ref.current; if (!v) return; if (v.paused) { document.querySelectorAll<HTMLVideoElement>(".zia-audit video").forEach((o) => { if (o !== v) o.pause(); }); v.play().then(() => { setPlaying(true); trackEvent("audit_proof_play", { film: id }); }).catch(() => undefined); } else { v.pause(); setPlaying(false); } };
  return (
    <div className="overflow-hidden rounded-[22px] p-2.5" style={{ background: "rgba(255,255,255,0.06)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }}>
      <div className="relative overflow-hidden rounded-[16px] bg-black" style={{ aspectRatio: "9 / 14" }}>
        <video ref={ref} poster={f.poster} preload="none" playsInline onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} className="absolute inset-0 h-full w-full object-cover" crossOrigin="anonymous"><source src={f.src} type="video/mp4" /><track kind="captions" srcLang="en" label="English" src={f.captionsSrc} default /></video>
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : `Play ${f.name}`} className="absolute inset-0 grid place-items-end p-3">
          <span className="cta inline-flex items-center gap-2 rounded-full bg-white py-1.5 pl-4 pr-1.5 text-[13px] font-semibold" style={{ color: INK }}>{playing ? "Pause" : "Play"}<span className="grid h-7 w-7 place-items-center rounded-full text-white" style={{ background: ORANGE }}>{playing ? <Pause size={11} className="fill-current" strokeWidth={0} /> : <Play size={11} className="ml-0.5 fill-current" strokeWidth={0} />}</span></span>
        </button>
      </div>
      <div className="px-2 pb-1.5 pt-3"><div className="text-[14px] font-semibold text-white">{f.name}</div><div className="text-[12.5px]" style={{ color: "rgba(255,255,255,0.55)" }}>{label}</div><div className="mt-2 text-[13px] leading-snug" style={{ color: "rgba(255,255,255,0.85)" }}>“{quote}”</div></div>
    </div>
  );
};

// Light the best line in a review.
const Lit: React.FC<{ text: string; hl: string }> = ({ text, hl }) => {
  const i = text.toLowerCase().indexOf(hl.toLowerCase());
  if (i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark style={{ background: "rgba(236,91,43,0.16)", color: INK, padding: "0 .15em", borderRadius: 4, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{text.slice(i, i + hl.length)}</mark>{text.slice(i + hl.length)}</>;
};

// ---------- page ----------
const AuditPage: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const formRef = useRef<HTMLDivElement>(null);
  const heroCtaRef = useRef<HTMLButtonElement>(null);
  const [tasks, setTasks] = useState<string[]>([]);
  const [hoursId, setHoursId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [phase, setPhase] = useState<Phase>("form");
  const [contact, setContact] = useState({ name: "", email: "", company_confirm: "" });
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
  const started = () => { if (!startedRef.current) { startedRef.current = true; trackEvent("audit_check_start"); } };
  const toggleTask = (id: string) => { started(); setTasks((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id])); };

  const hours = HOURS.find((h) => h.id === hoursId);
  const team = TEAM.find((t) => t.id === teamId);
  const perMonth = hours ? Math.round(hours.perWeek * 4.3) : 0;
  const days = perMonth ? Math.max(1, Math.round(perMonth / 8)) : 0;
  const biggest = TASKS.find((t) => tasks.includes(t.id));
  const complete = tasks.length > 0 && !!hours && !!team;
  useEffect(() => { if (complete) trackEvent("audit_check_complete", { tasks: tasks.join(","), hours: hoursId, team: teamId }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [complete]);
  const estimate = useCountUp(perMonth, perMonth, 700);

  const missing = useMemo(() => { const m: string[] = []; if (!tasks.length) m.push("tasks"); if (!hours) m.push("hours"); if (!team) m.push("team"); if (!contact.name.trim()) m.push("name"); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) m.push("email"); return m; }, [tasks, hours, team, contact]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setTouched(true);
    if (phase === "submitting" || contact.company_confirm) return;
    if (missing.length) return;
    setPhase("submitting"); setError(null);
    const message = [`By hand: ${tasks.map((id) => TASKS.find((t) => t.id === id)?.label).join(", ")}`, `Hours a week on it: ${hours?.label}`, `Team: ${team?.label}`, `Shown: ≈${perMonth} hrs/month · biggest leak probably ${biggest?.leak}`].join("\n");
    const result = await routeLead({ name: contact.name.trim(), email: contact.email.trim(), message, source: "free_audit", leadType: "audit", metadata: { situation: "A workflow runs on people and spreadsheets", projectType: "Free audit · where you lose money", audit: { tasks, hours: hours?.label, team: team?.label, perMonth, biggest: biggest?.id }, owner: "Zia", marketingConsent: false } });
    if (!result.success) { setPhase("failed"); setError(result.error || "Something went wrong on our side."); trackEvent("audit_submit_failed"); return; }
    // routeLead fires generate_lead (method: lead_free_audit).
    trackEvent("audit_submitted", { hours: hoursId, team: teamId, tasks: tasks.length });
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

  const picks = useMemo(() => PICKS.map((p) => ({ ...p, t: TESTIMONIALS.find((t) => t.id === p.id) })).filter((p) => p.t), []);
  const stickyHidden = formInView || heroCtaInView || phase === "booked";
  const reveal = (delay = 0) => revealProps(reduceMotion, delay);
  const tones = ["#FBE3D9", "#DDE9FB", "#E3F3E8", "#F3E8FB", "#FBF3D9", "#E8F1F3"];
  const input = "w-full rounded-[12px] bg-white px-4 text-[15px] leading-none outline-none placeholder:text-[#B5AEA5]";
  const inputStyle = (bad: boolean): React.CSSProperties => ({ fontFamily: SANS, color: INK, height: 52, boxShadow: `inset 0 0 0 1px ${bad ? ORANGE : "rgba(20,18,16,0.14)"}` });
  const Chip: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode; big?: boolean }> = ({ on, onClick, children, big }) => (
    <button type="button" onClick={onClick} aria-pressed={on} className={`chip inline-flex items-center gap-2 rounded-full font-medium ${big ? "px-4 py-2.5 text-[14px]" : "px-3.5 py-2 text-[13.5px]"}`} style={{ background: on ? INK : "#fff", color: on ? "#fff" : INK, boxShadow: `inset 0 0 0 1px ${on ? INK : "rgba(20,18,16,0.14)"}` }}>
      <span className="grid h-4 w-4 place-items-center rounded-full" style={{ background: on ? ORANGE : "rgba(20,18,16,0.07)", color: "#fff" }}>{on && <Check size={10} strokeWidth={3.5} />}</span>{children}
    </button>
  );
  const StepLabel: React.FC<{ n: number; children: React.ReactNode; bad?: boolean; done?: boolean }> = ({ n, children, bad, done }) => (
    <div className="flex items-center gap-3"><span className="grid h-7 w-7 flex-none place-items-center rounded-full text-[12px] font-bold text-white" style={{ background: done ? GREEN : bad ? ORANGE : INK, fontFamily: DISPLAY }}>{done ? <Check size={13} strokeWidth={3} /> : n}</span><span className="text-[16px] font-semibold">{children}</span></div>
  );

  return (
    <div className="zia-audit min-h-screen" style={{ background: BG, color: INK, fontFamily: SANS }}>
      <SEO title="Still doing it by hand? Find where your business leaks money — Zia Hussain" description="A free 30-minute call with Zia Hussain, co-founder of Zumetrix Labs. You leave with the three places your business loses money, in writing. No pitch." url="https://zumetrix.com/audit" noIndex />
      <Helmet>
        <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@600;700;800&family=Funnel+Sans:wght@400;500;600;700&display=swap" />
        <meta name="theme-color" content={BG} />
        <style>{`
          .zia-audit ::selection { background: ${ORANGE}; color: #fff; }
          .zia-audit h1, .zia-audit h2, .zia-audit h3 { color: ${INK} !important; cursor: auto; }
          .zia-audit .on-dark h2, .zia-audit .on-dark h3 { color: #fff !important; }
          .zia-audit .cta { transition: transform .2s cubic-bezier(.22,1,.36,1), box-shadow .25s ease, filter .2s ease; }
          .zia-audit .cta:hover { transform: translateY(-1px); filter: brightness(0.96); }
          .zia-audit .cta:active { transform: translateY(0) scale(.99); }
          .zia-audit .cta-arrow { transition: transform .25s cubic-bezier(.22,1,.36,1); }
          .zia-audit .cta:hover .cta-arrow { transform: translateX(3px); }
          .zia-audit .cta-ghost:hover { background: #fff !important; }
          .zia-audit .chip { transition: transform .15s cubic-bezier(.22,1,.36,1), box-shadow .15s ease, background-color .15s ease, color .15s ease; }
          .zia-audit .chip:hover { transform: translateY(-1px); box-shadow: inset 0 0 0 1px rgba(20,18,16,.45); }
          .zia-audit input:focus { box-shadow: inset 0 0 0 1.5px ${INK}, 0 0 0 4px rgba(20,18,16,0.06) !important; }
          .zia-audit video::cue { background: rgba(0,0,0,.55); color: #fff; font-family: ${SANS}; font-size: 15px; }
          .zia-audit .card { background: #fff; border-radius: 22px; box-shadow: 0 1px 2px rgba(20,18,16,.04), 0 0 0 1px ${LINE}; }
          .zia-audit .lift { transition: transform .25s cubic-bezier(.22,1,.36,1), box-shadow .25s ease; }
          .zia-audit .lift:hover { transform: translateY(-4px); box-shadow: 0 30px 50px -28px rgba(20,18,16,.3), 0 0 0 1px ${LINE}; }
          @media (prefers-reduced-motion: no-preference) {
            .zia-audit .dot::after { content: ""; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid rgba(47,179,107,.35); animation: zia-pulse 2s ease-out infinite; }
            @keyframes zia-pulse { 0% { transform: scale(.7); opacity: 1 } 100% { transform: scale(1.6); opacity: 0 } }
          }
        `}</style>
      </Helmet>

      {/* ============================================================ NAV */}
      <header id="top" className="sticky top-0 z-30 backdrop-blur-md" style={{ background: "rgba(251,246,241,0.86)", borderBottom: `1px solid ${LINE}` }}>
        <div className="mx-auto flex h-[68px] max-w-[1120px] items-center justify-between px-6">
          <a href="#top" className="flex items-center gap-2.5"><Mark size={36} /><span className="hidden leading-none sm:block"><span style={{ fontFamily: DISPLAY }} className="block text-[16px] font-bold tracking-[-0.02em]">Zia Hussain</span><span className="mt-0.5 block text-[11px] font-medium" style={{ color: MUTE }}>Zumetrix Labs</span></span></a>
          <nav className="hidden items-center gap-8 text-[14px] font-medium md:flex" style={{ color: STONE }}><a href="#how">How it works</a><a href="#proof">Clients</a><a href="#faq">FAQ</a></nav>
          <Cta kind="ink" onClick={() => scrollTo("nav")}><span className="sm:hidden">Free audit</span><span className="hidden sm:inline">Find my leaks</span></Cta>
        </div>
      </header>

      {/* =========================================================== HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[900px]" style={{ background: "radial-gradient(60% 50% at 50% 36%, rgba(236,91,43,0.18), transparent 70%)" }} />
        <div className="relative mx-auto max-w-[1120px] px-6 pt-16 text-center sm:pt-24 lg:pt-28">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}><Eyebrow>Free 30-minute leak audit · no pitch</Eyebrow></motion.div>
          <motion.h1 initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.05, ease: EASE }} style={{ fontFamily: DISPLAY }} className="mx-auto mt-7 text-[44px] font-bold leading-[1.06] tracking-[-0.04em] sm:text-[64px] lg:text-[80px]">
            <span className="block">Still doing</span>
            <span className="block"><Rolling words={BY_HAND} reduceMotion={reduceMotion} /></span>
            <span className="block">by hand?</span>
          </motion.h1>
          <motion.p initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.14, ease: EASE }} className="mx-auto mt-7 max-w-[52ch] text-[17px] leading-[1.55] sm:text-[19px]" style={{ color: STONE }}>
            Every hour of it is money quietly leaving your business — and a business that can't run without you. In 30 minutes I'll show you exactly where it leaks, what it's costing, and what it would take to make it run on its own.
          </motion.p>
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.22, ease: EASE }} className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Cta size="lg" innerRef={heroCtaRef} onClick={() => scrollTo("hero")}>Find my leaks, free</Cta>
            <Cta size="lg" kind="ghost" arrow={false} onClick={() => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" })}><Play size={12} className="fill-current" strokeWidth={0} />How it works</Cta>
          </motion.div>
          <motion.ul initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.4 }} className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-medium" style={{ color: STONE }}>
            <li className="flex items-center gap-2"><PlatformIcon platform="Upwork" size={13} />{PROOF.upwork} on Upwork</li><li className="flex items-center gap-2"><Stars size={11} />{PROOF.reviews} five-star reviews</li><li>Owners in {PROOF.countries} countries</li>
          </motion.ul>
        </div>
        <motion.div initial={reduceMotion ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.3, ease: EASE }} className="relative mx-auto mt-16 max-w-[1020px] px-6 sm:mt-20"><LeakReport /></motion.div>
      </section>

      {/* ========================================================= REVIEWS */}
      <section className="mx-auto max-w-[1120px] px-6 pt-24 sm:pt-28">
        <motion.div {...reveal()} className="flex flex-col items-center justify-between gap-5 sm:flex-row">
          <div className="flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-[12px] text-white" style={{ background: "#14A800" }}><PlatformIcon platform="Upwork" size={22} className="text-white" /></span><div><div className="flex items-center gap-2"><Stars size={13} /><span className="text-[14px] font-semibold">{PROOF.upwork} on Upwork</span></div><div className="text-[13px]" style={{ color: STONE }}>{PROOF.reviews} five-star reviews across platforms, every one verified</div></div></div>
          <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2">{(["Upwork", "Fiverr", "Trustpilot", "Clutch", "Google"] as const).map((p) => <span key={p} className="inline-flex items-center gap-2 text-[15px] font-bold" style={{ color: "#7A736B" }}><PlatformIcon platform={p} size={17} />{p}</span>)}</div>
        </motion.div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {picks.map((p, i) => (
            <motion.figure key={p.id} {...reveal(Math.min(i, 5) * 0.05)} className="card lift m-0 flex flex-col p-5">
              <div className="flex items-center justify-between"><Stars />{p.t!.platform && <span className="inline-flex items-center gap-1.5 text-[12px] font-medium" style={{ color: STONE }}><PlatformIcon platform={p.t!.platform} size={12} />{p.t!.platform}</span>}</div>
              <blockquote className="m-0 mt-3 flex-1 text-[14.5px] leading-[1.6]">“<Lit text={p.t!.quote.length > 260 ? p.t!.quote.slice(0, 257).trimEnd() + "…" : p.t!.quote} hl={p.hl} />”</blockquote>
              <figcaption className="mt-4 flex items-center gap-3"><Avatar name={p.t!.author} tone={tones[i % tones.length]} size={34} /><div className="min-w-0"><div className="truncate text-[13px] font-semibold">{p.t!.author}</div><div className="truncate text-[12px]" style={{ color: STONE }}>{p.t!.role}</div></div></figcaption>
            </motion.figure>
          ))}
        </div>
      </section>

      {/* ============================================================ FORM */}
      <section ref={formRef} id="audit" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <motion.div {...reveal()} className="mx-auto max-w-[680px] text-center"><Eyebrow>Takes about a minute</Eyebrow><h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[34px] font-bold leading-[1.04] tracking-[-0.035em] sm:text-[48px]">See your leak estimate before you book.</h2><p className="mx-auto mt-4 max-w-[46ch] text-[16px] leading-[1.55]" style={{ color: STONE }}>Three quick picks and the number appears on the right. Then tell me where to send the full report.</p></motion.div>
        <div className="mt-12 overflow-hidden rounded-[28px]" style={{ boxShadow: `0 1px 2px rgba(20,18,16,.04), 0 50px 100px -40px rgba(20,18,16,.35), 0 0 0 1px ${LINE}` }}>
          <div className="grid lg:grid-cols-[1fr_380px]">
            <div className="bg-white p-6 sm:p-9">
              {phase !== "booked" ? (
                <form onSubmit={submit} noValidate className="space-y-9">
                  <div className="absolute -left-[9999px] top-0" aria-hidden="true"><label htmlFor="audit_company_confirm">Leave this field empty</label><input id="audit_company_confirm" name="company_confirm" type="text" tabIndex={-1} autoComplete="off" value={contact.company_confirm} onChange={(e) => setContact((c) => ({ ...c, company_confirm: e.target.value }))} /></div>
                  <div>
                    <StepLabel n={1} done={tasks.length > 0} bad={touched && missing.includes("tasks")}>What do you still do by hand? <span className="font-normal" style={{ color: MUTE }}>Pick all that apply</span></StepLabel>
                    <div className="mt-4 flex flex-wrap gap-2 sm:pl-10">{TASKS.map((t) => <Chip key={t.id} big on={tasks.includes(t.id)} onClick={() => toggleTask(t.id)}>{t.label}</Chip>)}</div>
                  </div>
                  <div>
                    <StepLabel n={2} done={!!hours} bad={touched && missing.includes("hours")}>Hours a week it eats, roughly</StepLabel>
                    <div className="mt-4 flex flex-wrap gap-2 sm:pl-10">{HOURS.map((h) => <Chip key={h.id} big on={hoursId === h.id} onClick={() => { started(); setHoursId(h.id); }}>{h.label}</Chip>)}</div>
                  </div>
                  <div>
                    <StepLabel n={3} done={!!team} bad={touched && missing.includes("team")}>People in the business, including you</StepLabel>
                    <div className="mt-4 flex flex-wrap gap-2 sm:pl-10">{TEAM.map((t) => <Chip key={t.id} big on={teamId === t.id} onClick={() => { started(); setTeamId(t.id); }}>{t.label}</Chip>)}</div>
                  </div>
                  <div className="border-t pt-8" style={{ borderColor: LINE }}>
                    <StepLabel n={4} bad={touched && (missing.includes("name") || missing.includes("email"))}>Where should I send the full report?</StepLabel>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 sm:pl-10">
                      <input id="audit_name" className={input} style={inputStyle(touched && missing.includes("name"))} placeholder="Your name" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} autoComplete="name" aria-label="Your name" />
                      <input id="audit_email" type="email" inputMode="email" className={input} style={inputStyle(touched && missing.includes("email"))} placeholder="you@company.com" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} autoComplete="email" aria-label="Email" />
                    </div>
                    {touched && missing.length > 0 && <p role="alert" className="mt-3 text-[13.5px] font-medium sm:pl-10" style={{ color: ORANGE }}>{missing.includes("tasks") || missing.includes("hours") || missing.includes("team") ? "Finish the three picks above so the call is about your business, not a generic one." : missing.includes("email") && contact.email ? "That email doesn't look right." : "I need a name and an email to send the report to."}</p>}
                    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:pl-10">
                      <Cta type="submit" size="lg" disabled={phase === "submitting"} className="w-full sm:w-auto">{phase === "submitting" ? "One second…" : "Book my free 30-minute call"}</Cta>
                      <span className="text-[12.5px]" style={{ color: MUTE }}>Used to prepare your report. Nothing else, ever.</span>
                    </div>
                  </div>
                </form>
              ) : (
                <div>
                  <div className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: GREEN }}><span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ background: GREEN }}><Check size={12} strokeWidth={3} /></span>Got it, {contact.name.trim().split(" ")[0]}. Last step.</div>
                  <h3 style={{ fontFamily: DISPLAY }} className="mt-3 text-[26px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[30px]">Pick a time that suits you.</h3>
                  <p className="mt-2 text-[14.5px]" style={{ color: STONE }}>Thirty minutes, on video, in your timezone. The link lands in your inbox the moment you choose.</p>
                  <div className="calendly-inline-widget mt-4" data-url={calendlyUrl} style={{ minWidth: "320px", height: "680px" }} />
                  <div className="mt-2 text-center text-[12.5px]" style={{ color: MUTE }}>Calendar not loading? <a href={calendlyUrl} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4" style={{ color: INK }}>Open it in a new tab</a>.</div>
                </div>
              )}
            </div>

            {/* live estimate */}
            <div className="on-dark relative flex flex-col justify-between overflow-hidden p-7 sm:p-9" style={{ background: INK2, color: "#fff" }}>
              <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(236,91,43,0.5), transparent)" }} />
              <div className="relative">
                <div className="text-[12px] font-semibold uppercase tracking-[0.1em]" style={{ color: "rgba(255,255,255,0.5)" }}>Your leak estimate</div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span style={{ fontFamily: DISPLAY, color: perMonth ? "#fff" : "rgba(255,255,255,0.18)" }} className="text-[80px] font-bold leading-none tracking-[-0.05em] tabular-nums">{perMonth ? estimate : "—"}</span>
                  <span className="text-[15px]" style={{ color: "rgba(255,255,255,0.6)" }}>hrs / month</span>
                </div>
                <div className="mt-2 min-h-[22px] text-[14px]" style={{ color: "rgba(255,255,255,0.65)" }}>{perMonth ? `≈ ${days} working day${days > 1 ? "s" : ""} a month, spent on work the business should do itself.` : "Pick your hours and it appears here."}</div>
                <div className="mt-7 space-y-3">
                  <div className="rounded-[14px] p-4" style={{ background: "rgba(255,255,255,0.06)" }}>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: "rgba(255,255,255,0.5)" }}>Biggest leak, probably</div>
                    <AnimatePresence mode="wait" initial={false}><motion.div key={biggest?.id || "none"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25 }} className="mt-1.5 text-[15px] font-semibold" style={{ color: biggest ? "#FF8A5B" : "rgba(255,255,255,0.3)" }}>{biggest ? biggest.leak : "Pick what you do by hand"}</motion.div></AnimatePresence>
                  </div>
                  <div className="rounded-[14px] p-4" style={{ background: "rgba(255,255,255,0.06)" }}>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: "rgba(255,255,255,0.5)" }}>What the call gives you</div>
                    <ul className="mt-2 space-y-1.5 text-[13.5px]">{["All three leaks, with a cost on each", "The fix, and how long it takes", "A report you keep, whatever you decide"].map((l) => <li key={l} className="flex items-start gap-2"><Check size={13} strokeWidth={3} className="mt-[3px] flex-none" style={{ color: GREEN }} /><span style={{ color: "rgba(255,255,255,0.85)" }}>{l}</span></li>)}</ul>
                  </div>
                </div>
              </div>
              <div className="relative mt-8 flex items-center gap-3"><Avatar name="Zia Hussain" src={ZIA} size={44} /><div><div className="text-[14px] font-semibold">Zia Hussain</div><div className="text-[12.5px]" style={{ color: "rgba(255,255,255,0.6)" }}>I'll walk you through it myself on the call.</div></div></div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ HOW */}
      <section id="how" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <motion.div {...reveal()} className="mx-auto max-w-[680px] text-center"><Eyebrow>How it works</Eyebrow><h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">Thirty minutes with you. Then a report you keep.</h2></motion.div>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            { n: "01", t: "I find the leaks", d: "We walk through how your week actually runs. I ask the awkward questions: who does what by hand, where it waits, what only you know.", ui: <MiniFind /> },
            { n: "02", t: "I put a number on each", d: "Every leak gets a cost per month, so you can see which one actually matters and which one just annoys you.", ui: <MiniPrice /> },
            { n: "03", t: "You fix it, or don't", d: "The report lands within 24 hours: the fix for each leak and how long it takes. If it's worth doing, I'll say what it takes. Nobody chases you.", ui: <MiniFix /> },
          ].map((f, i) => (
            <motion.div key={f.n} {...reveal(i * 0.07)} className="card lift overflow-hidden">
              <div className="p-4" style={{ background: CREAM }}><div className="flex min-h-[212px] flex-col justify-center rounded-[16px] p-4" style={{ background: "rgba(255,255,255,0.55)" }}>{f.ui}</div></div>
              <div className="p-6"><div style={{ fontFamily: DISPLAY, color: ORANGE }} className="text-[13px] font-bold">{f.n}</div><h3 style={{ fontFamily: DISPLAY }} className="mt-2 text-[20px] font-bold tracking-[-0.02em]">{f.t}</h3><p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{f.d}</p></div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* =========================================================== FILMS */}
      <section id="proof" className="on-dark relative mt-24 scroll-mt-20 overflow-hidden sm:mt-32" style={{ background: INK, color: "#fff" }}>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[600px]" style={{ background: "radial-gradient(50% 60% at 50% 0%, rgba(236,91,43,0.35), transparent 70%)" }} />
        <div className="relative mx-auto max-w-[1120px] px-6 py-20 sm:py-28">
          <motion.div {...reveal()} className="mx-auto max-w-[640px] text-center"><Eyebrow dark>Owners who did this first</Eyebrow><h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">Don't take my word for it.</h2></motion.div>
          <div className="mx-auto mt-12 grid max-w-[960px] gap-5 sm:grid-cols-3">
            <motion.div {...reveal()}><Film id="josh" label="Owner, Fast Track · US" quote="It took them three weeks, after I'd tried for two years." /></motion.div>
            <motion.div {...reveal(0.06)}><Film id="reema" label="Repeat client · funnel and quiz system" quote="This is the first time it was built right." /></motion.div>
            <motion.div {...reveal(0.12)}><Film id="krystof" label="Payments client · off-session payments" quote="What they built is earning us more per customer." /></motion.div>
          </div>
          <motion.div {...reveal()} className="mx-auto mt-14 grid max-w-[880px] grid-cols-2 gap-6 sm:grid-cols-4">
            {[[PROOF.projects, "projects shipped"], [PROOF.clients, "owners helped"], [PROOF.countries, "countries"], [PROOF.reviews, "five-star reviews"]].map(([n, l]) => <div key={l} className="text-center"><div style={{ fontFamily: DISPLAY }} className="text-[40px] font-bold leading-none tracking-[-0.04em] sm:text-[48px]">{n}</div><div className="mt-2 text-[13.5px]" style={{ color: "rgba(255,255,255,0.6)" }}>{l}</div></div>)}
          </motion.div>
        </div>
      </section>

      {/* ============================================================= FAQ */}
      <section id="faq" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <motion.div {...reveal()}><Eyebrow>Before you book</Eyebrow><h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[40px]">The things owners ask me first.</h2><p className="mt-4 max-w-[36ch] text-[15px] leading-[1.6]" style={{ color: STONE }}>If yours isn't here, ask it on the call. There's no wrong question.</p></motion.div>
          <motion.div {...reveal(0.06)} className="space-y-3">
            {FAQ.map((item, i) => { const open = openFaq === i; return (
              <div key={item.q} className="card overflow-hidden">
                <button type="button" onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-[16px] font-semibold">{item.q}<span className="grid h-7 w-7 flex-none place-items-center rounded-full transition-transform duration-200" style={{ background: open ? INK : CREAM, color: open ? "#fff" : INK, transform: open ? "rotate(45deg)" : "none" }}><span className="block text-[18px] leading-none" aria-hidden="true">+</span></span></button>
                <div className="grid transition-[grid-template-rows] duration-300 ease-out" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}><div className="overflow-hidden"><div className="flex items-start gap-3 px-6 pb-6"><Avatar name="Zia Hussain" src={ZIA} size={28} /><p className="text-[14.5px] leading-[1.65]" style={{ color: STONE }}>{item.a}</p></div></div></div>
              </div>
            ); })}
          </motion.div>
        </div>
      </section>

      {/* ======================================================= FINAL ASK */}
      <section className="relative mx-auto max-w-[1120px] px-6 pb-10 pt-24 sm:pt-32">
        <div className="on-dark relative overflow-hidden rounded-[28px] px-6 py-16 text-center sm:py-24" style={{ background: INK2, color: "#fff" }}>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3" style={{ background: "radial-gradient(60% 80% at 50% 100%, rgba(236,91,43,0.55), transparent 70%)" }} />
          <motion.div {...reveal()} className="relative">
            <div className="mx-auto mb-6 flex w-fit items-center gap-3 rounded-full py-1.5 pl-1.5 pr-4" style={{ background: "rgba(255,255,255,0.1)" }}><Avatar name="Zia Hussain" src={ZIA} size={30} /><span className="text-[13px] font-medium">Zia Hussain · Zumetrix Labs</span></div>
            <h2 style={{ fontFamily: DISPLAY }} className="mx-auto max-w-[16ch] text-[34px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[52px]">Stop being the system. Find out what it's costing you.</h2>
            <p className="mx-auto mt-5 max-w-[40ch] text-[16px] leading-[1.55]" style={{ color: "rgba(255,255,255,0.7)" }}>Thirty minutes, three leaks, in writing. Free, and the report is yours whatever you decide.</p>
            <div className="mt-8 flex justify-center"><Cta size="lg" onClick={() => scrollTo("final")}>Find my leaks, free</Cta></div>
          </motion.div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1120px] flex-col gap-3 px-6 pb-10 text-[12.5px] sm:flex-row sm:items-center sm:justify-between" style={{ color: MUTE }}>
        <div className="flex items-center gap-2"><Mark size={22} color={STONE} /><span>© {new Date().getFullYear()} Zia Hussain · Zumetrix Labs · Karachi, working worldwide</span></div>
        <div className="flex gap-5"><span>hello@zumetrix.com</span><a href="/privacy-policy" className="underline underline-offset-4">Privacy</a></div>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-[max(12px,env(safe-area-inset-bottom))] transition-all duration-300 lg:hidden" style={{ opacity: stickyHidden ? 0 : 1, transform: stickyHidden ? "translateY(12px)" : "none", pointerEvents: stickyHidden ? "none" : "auto" }} aria-hidden={stickyHidden}>
        <Cta size="lg" className="w-full max-w-[420px] justify-between" onClick={() => scrollTo("sticky")} tabIndex={stickyHidden ? -1 : 0}>Find my leaks, free</Cta>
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
