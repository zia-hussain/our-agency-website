import React, { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AnimatePresence, LayoutGroup, motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight, BarChart3, BellRing, CalendarDays, Check, FileText, HandCoins, Keyboard, Pause, Play, Receipt, Star, UserPlus } from "lucide-react";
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
 * One idea, said three times with the same vocabulary: the jobs an owner
 * still does by hand. The headline pill rolls through them; the hero
 * workflow shows a pulse switching each one from "by hand" to "runs
 * itself" while the hours-back counter climbs; the form asks which of them
 * are theirs and prints a receipt of what it costs a year.
 *
 * Order: pain (hero) → trust (reviews, best lines lit) → the form with its
 * live receipt → how it works → client films zoomed to the real faces →
 * FAQ → the ask.
 *
 * Logic: jobs + hours + team → live receipt → name + email → Calendly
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

// ---------- the vocabulary: the jobs owners still do by hand ----------
// The same jobs appear in the headline pill, the hero workflow and the form,
// so the page says one thing three times.
type Job = { id: string; label: string; leak: string; icon: React.ReactElement; hrs: number };
const JOBS: Job[] = [
  { id: "invoicing", label: "Invoicing", leak: "invoices going out late", icon: <Receipt size={18} />, hrs: 3 },
  { id: "chasing", label: "Chasing payments", leak: "payments chased by hand", icon: <HandCoins size={18} />, hrs: 2 },
  { id: "quoting", label: "Quoting", leak: "quotes written from scratch", icon: <FileText size={18} />, hrs: 2 },
  { id: "scheduling", label: "Scheduling", leak: "scheduling by phone and memory", icon: <CalendarDays size={18} />, hrs: 3 },
  { id: "entry", label: "Data entry", leak: "the same job typed twice", icon: <Keyboard size={18} />, hrs: 4 },
  { id: "followups", label: "Follow-ups", leak: "follow-ups that depend on you remembering", icon: <BellRing size={18} />, hrs: 2 },
  { id: "reporting", label: "Reporting", leak: "reports built by hand every week", icon: <BarChart3 size={18} />, hrs: 1 },
  { id: "onboarding", label: "Onboarding", leak: "onboarding done one message at a time", icon: <UserPlus size={18} />, hrs: 2 },
];
const FLOW = ["quoting", "scheduling", "entry", "invoicing", "followups", "reporting"].map((id) => JOBS.find((j) => j.id === id) as Job);
const TEAM = [
  { id: "t1", label: "Just me" },
  { id: "t2", label: "2–5" },
  { id: "t3", label: "6–15" },
  { id: "t4", label: "16+" },
];
const FILMS: { id: "josh" | "reema" | "krystof"; quote: string; role: string }[] = [
  { id: "josh", quote: "It took them 3 weeks, after I'd tried for 2 years.", role: "Owner & Founder, Fast Track USA" },
  { id: "reema", quote: "This is the first time it was built right.", role: "Repeat client · sales funnel" },
  { id: "krystof", quote: "What they built is making us more per customer.", role: "Payments client" },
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

// The rolling job in the dot pill. It sits on the first line beside "Still
// doing"; both are layout-animated so the line re-centres smoothly.
const Rolling: React.FC<{ words: string[]; reduceMotion: boolean | null }> = ({ words, reduceMotion }) => {
  const [i, setI] = useState(0);
  useEffect(() => { if (reduceMotion) return; const t = window.setInterval(() => setI((n) => (n + 1) % words.length), 2200); return () => window.clearInterval(t); }, [reduceMotion, words.length]);
  return (
    <motion.span layout transition={{ duration: 0.45, ease: EASE }} className="inline-flex items-center gap-[0.22em] rounded-full pl-[0.36em] pr-[0.42em] align-baseline" style={{ background: "rgba(236,91,43,0.14)", lineHeight: 1.14 }}>
      <motion.span layout="position" className="inline-block h-[0.24em] w-[0.24em] flex-none rounded-full" style={{ background: ORANGE }} />
      <span className="relative inline-grid overflow-hidden" style={{ lineHeight: 1.14 }}>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={words[i]} initial={{ y: "110%", opacity: 0, filter: "blur(6px)" }} animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }} exit={{ y: "-110%", opacity: 0, filter: "blur(6px)" }} transition={{ duration: 0.5, ease: EASE }} className="whitespace-nowrap" style={{ gridArea: "1 / 1", color: INK }}>{words[i]}</motion.span>
        </AnimatePresence>
      </span>
    </motion.span>
  );
};

// Count towards `to` from wherever the number currently is.
const useCountUp = (to: number, ms = 600) => {
  const [v, setV] = useState(to);
  const cur = useRef(to);
  useEffect(() => {
    const from = cur.current; if (from === to) return;
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms); const e = 1 - Math.pow(1 - p, 3); const n = Math.round(from + (to - from) * e); cur.current = n; setV(n); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return v;
};

// ---------- hero visual: the week, switching itself from "by hand" to "runs itself" ----------
// One pulse travels the line; each job it reaches flips from by-hand to
// automatic and its hours land in the counter. Then it resets and replays.
const Autopilot: React.FC<{ reduceMotion: boolean | null }> = ({ reduceMotion }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const [t, setT] = useState(reduceMotion ? 6 : 0);
  useEffect(() => { if (!inView || reduceMotion) return; const id = window.setInterval(() => setT((n) => (n + 1) % 11), 820); return () => window.clearInterval(id); }, [inView, reduceMotion]);
  const done = Math.min(FLOW.length, t);
  const all = done === FLOW.length;
  const back = FLOW.slice(0, done).reduce((a, j) => a + j.hrs, 0);
  const shown = useCountUp(back, 420);
  const head = done === 0 ? 0 : ((done - 1) / (FLOW.length - 1)) * 100;
  return (
    <div ref={ref} className="relative overflow-hidden rounded-[28px] bg-white" style={{ boxShadow: "0 0 0 1px rgba(20,18,16,0.06), 0 2px 6px rgba(20,18,16,0.04), 0 36px 70px -36px rgba(20,18,16,0.28)" }}>
      <div className="dotgrid pointer-events-none absolute inset-0" />
      <div className="relative flex flex-wrap items-end justify-between gap-5 px-6 pt-7 sm:px-10 sm:pt-9">
        <div>
          <div className="text-[12.5px] font-medium" style={{ color: STONE }}>Your week</div>
          <div className="relative mt-2 inline-grid grid-cols-2 rounded-full p-1 text-[13.5px] font-semibold" style={{ background: CREAM }}>
            <motion.span layout transition={{ duration: 0.45, ease: EASE }} className="absolute bottom-1 top-1 rounded-full" style={{ width: "calc(50% - 4px)", left: all ? "50%" : 4, background: all ? INK : "#fff", boxShadow: all ? "none" : "0 1px 2px rgba(20,18,16,0.12)" }} />
            <span className="relative z-10 px-4 py-1.5 transition-colors duration-300" style={{ color: all ? STONE : INK }}>By hand</span>
            <span className="relative z-10 px-4 py-1.5 transition-colors duration-300" style={{ color: all ? "#fff" : STONE }}>Runs itself</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[12.5px] font-medium" style={{ color: STONE }}>Hours back, every week</div>
          <div style={{ fontFamily: DISPLAY, color: back ? INK : "rgba(20,18,16,0.25)" }} className="mt-1 text-[48px] font-bold leading-none tracking-[-0.04em] tabular-nums transition-colors duration-300 sm:text-[56px]">{shown}<span className="text-[16px] font-semibold tracking-normal" style={{ color: MUTE }}> hrs</span></div>
        </div>
      </div>

      <div className="relative px-6 pb-8 pt-9 sm:px-10 sm:pb-10 sm:pt-12">
        <div className="relative">
          {/* the line and its pulse (desktop) */}
          <div className="absolute hidden h-[2px] rounded-full lg:block" style={{ left: "8.333%", right: "8.333%", top: 27, background: "rgba(20,18,16,0.08)" }}>
            <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${head}%`, background: ORANGE, transition: done === 0 ? "none" : "width .8s linear" }} />
            <div className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${head}%`, background: ORANGE, boxShadow: "0 0 0 5px rgba(236,91,43,0.18), 0 0 18px rgba(236,91,43,0.7)", opacity: done === 0 || all ? 0 : 1, transition: done === 0 ? "none" : "left .8s linear, opacity .3s" }} />
          </div>
          <ol className="relative grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-6 lg:gap-x-0">
            {FLOW.map((j, i) => { const on = i < done; return (
              <li key={j.id} className="flex items-center gap-3 lg:flex-col lg:gap-0 lg:text-center">
                <motion.div animate={on && !reduceMotion ? { scale: [1, 1.14, 1] } : { scale: 1 }} transition={{ duration: 0.45, ease: EASE }} className="relative grid h-14 w-14 flex-none place-items-center rounded-[16px]" style={{ background: on ? ORANGE : "#fff", color: on ? "#fff" : STONE, boxShadow: on ? "0 14px 26px -12px rgba(236,91,43,0.75), inset 0 1px 0 rgba(255,255,255,0.25)" : "inset 0 0 0 1px rgba(20,18,16,0.10), 0 1px 2px rgba(20,18,16,0.04)", transition: "background-color .3s ease, color .3s ease, box-shadow .3s ease" }}>{React.cloneElement(j.icon, { size: 22 })}<AnimatePresence>{on && !reduceMotion && i === done - 1 && <motion.span key="plus" initial={{ opacity: 0, y: 0 }} animate={{ opacity: [0, 1, 0], y: -34 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: "easeOut" }} className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap text-[13px] font-bold" style={{ color: ORANGE, fontFamily: DISPLAY }}>+{j.hrs} hrs</motion.span>}</AnimatePresence></motion.div>
                <div className="min-w-0 lg:mt-4">
                  <div className="text-[14.5px] font-semibold leading-tight">{j.label}</div>
                  <div className="mt-1.5 h-[22px]">
                    <AnimatePresence mode="wait" initial={false}>
                      {on
                        ? <motion.span key="on" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold" style={{ background: "rgba(47,179,107,0.12)", color: "#1E8A50" }}><Check size={11} strokeWidth={3.5} />Runs itself</motion.span>
                        : <motion.span key="off" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2 }} className="inline-flex items-center rounded-full px-2 py-0.5 text-[11.5px] font-medium" style={{ background: CREAM, color: STONE }}>By hand · {j.hrs} hrs</motion.span>}
                    </AnimatePresence>
                  </div>
                </div>
              </li>
            ); })}
          </ol>
        </div>
      </div>

      <div className="relative flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-[13px] sm:px-10" style={{ borderColor: LINE, color: STONE }}>
        <span>On the call I find which of these your business can run on its own, and what it's costing you until it does.</span>
        <span className="inline-flex items-center gap-2 font-medium" style={{ color: INK }}><Avatar name="Zia Hussain" src={ZIA} size={24} />Zia</span>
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

// ---------- client films, zoomed to the phone screen inside each frame ----------
// The source films are 16:9 with the client on a phone in the middle. We
// scale the video so only that screen shows: a real face, 9:16, no frame.
const Film: React.FC<{ id: "josh" | "reema" | "krystof"; quote: string; role: string; lift?: boolean }> = ({ id, quote, role, lift }) => {
  const f = TESTIMONIAL_FILMS[id];
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const toggle = () => { const v = ref.current; if (!v) return; if (v.paused) { document.querySelectorAll<HTMLVideoElement>(".zia-audit video").forEach((o) => { if (o !== v) o.pause(); }); v.play().then(() => { setStarted(true); setPlaying(true); trackEvent("audit_proof_play", { film: id }); }).catch(() => undefined); } else { v.pause(); setPlaying(false); } };
  return (
    <div className={`film relative w-[74vw] max-w-[320px] flex-none snap-center overflow-hidden rounded-[26px] bg-black sm:w-auto sm:max-w-none ${lift ? "lg:-translate-y-7" : ""}`} style={{ aspectRatio: "9 / 16", boxShadow: "0 0 0 1px rgba(20,18,16,0.06), 0 40px 70px -36px rgba(20,18,16,0.5)" }}>
      <video ref={ref} preload="none" playsInline onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} className="absolute max-w-none" style={{ width: "480%", left: "-190.6%", top: "-36%" }}><source src={f.src} type="video/mp4" /></video>
      <img src={`/images/video-posters/${id}-portrait.webp`} alt={`${f.name} on camera`} width={540} height={964} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300" style={{ opacity: started ? 0 : 1 }} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] transition-opacity duration-300" style={{ background: "linear-gradient(to top, rgba(10,8,6,0.98) 0%, rgba(10,8,6,0.96) 34%, rgba(10,8,6,0.6) 58%, transparent 100%)", opacity: playing ? 0 : 1 }} />
      <button type="button" onClick={toggle} aria-label={playing ? `Pause ${f.name}` : `Play ${f.name}`} className="absolute inset-0 flex flex-col justify-end p-5 text-left">
        <span className="absolute left-1/2 top-[38%] grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white transition-all duration-300" style={{ opacity: playing ? 0 : 1, transform: `translate(-50%,-50%) scale(${playing ? 0.8 : 1})`, boxShadow: "0 16px 36px -10px rgba(0,0,0,0.55)" }}><Play size={22} className="ml-1 fill-current" strokeWidth={0} style={{ color: ORANGE }} /></span>
        <span className="relative block transition-opacity duration-300" style={{ opacity: playing ? 0 : 1 }}>
          <span style={{ fontFamily: DISPLAY }} className="block text-[21px] font-bold leading-[1.12] tracking-[-0.02em] text-white">“{quote}”</span>
          <span className="mt-3 block text-[13.5px] font-semibold text-white">{f.name}</span>
          <span className="block text-[12.5px]" style={{ color: "rgba(255,255,255,0.7)" }}>{role}</span>
        </span>
        {playing && <span className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur"><Pause size={15} className="fill-current" strokeWidth={0} /></span>}
      </button>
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
  const [hoursWk, setHoursWk] = useState(8);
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

  const team = TEAM.find((t) => t.id === teamId);
  const chosen = JOBS.filter((j) => tasks.includes(j.id));
  const has = chosen.length > 0;
  const perMonth = has ? Math.round(hoursWk * 4.33) : 0;
  const daysYear = has ? Math.round((hoursWk * 52) / 8) : 0;
  const each = has ? hoursWk / chosen.length : 0;
  const biggest = chosen[0];
  const complete = has && !!team;
  useEffect(() => { if (complete) trackEvent("audit_check_complete", { tasks: tasks.join(","), hours: hoursWk, team: teamId }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [complete]);
  const monthShown = useCountUp(perMonth, 500);
  const daysShown = useCountUp(daysYear, 500);

  const missing = useMemo(() => { const m: string[] = []; if (!tasks.length) m.push("tasks"); if (!team) m.push("team"); if (!contact.name.trim()) m.push("name"); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) m.push("email"); return m; }, [tasks, team, contact]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setTouched(true);
    if (phase === "submitting" || contact.company_confirm) return;
    if (missing.length) return;
    setPhase("submitting"); setError(null);
    const message = [`By hand: ${chosen.map((j) => j.label).join(", ")}`, `Hours a week on it: ${hoursWk}`, `Team: ${team?.label}`, `Shown: ≈${perMonth} hrs/month, ${daysYear} working days/year · biggest leak probably ${biggest?.leak}`].join("\n");
    const result = await routeLead({ name: contact.name.trim(), email: contact.email.trim(), message, source: "free_audit", leadType: "audit", metadata: { situation: "A workflow runs on people and spreadsheets", projectType: "Free audit · where you lose money", audit: { tasks, hoursWk, team: team?.label, perMonth, daysYear, biggest: biggest?.id }, owner: "Zia", marketingConsent: false } });
    if (!result.success) { setPhase("failed"); setError(result.error || "Something went wrong on our side."); trackEvent("audit_submit_failed"); return; }
    // routeLead fires generate_lead (method: lead_free_audit).
    trackEvent("audit_submitted", { hours: hoursWk, team: teamId, tasks: tasks.length });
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
  const input = "w-full rounded-[14px] bg-white px-4 text-[15.5px] leading-none outline-none placeholder:text-[#B5AEA5]";
  const inputStyle = (bad: boolean): React.CSSProperties => ({ fontFamily: SANS, color: INK, height: 56, boxShadow: `inset 0 0 0 1px ${bad ? ORANGE : "rgba(20,18,16,0.14)"}` });
  const Q: React.FC<{ n: string; children: React.ReactNode; hint?: string; bad?: boolean }> = ({ n, children, hint, bad }) => (
    <div className="flex items-baseline justify-between gap-4">
      <div className="flex items-baseline gap-3"><span style={{ fontFamily: DISPLAY, color: bad ? ORANGE : MUTE }} className="text-[13px] font-bold tabular-nums">{n}</span><span style={{ fontFamily: DISPLAY, color: bad ? ORANGE : INK }} className="text-[19px] font-bold tracking-[-0.02em] sm:text-[21px]">{children}</span></div>
      {hint && <span className="hidden whitespace-nowrap text-[12.5px] sm:inline" style={{ color: MUTE }}>{hint}</span>}
    </div>
  );

  const receipt = (
              <div className="receipt mono bg-white px-6 pb-10 pt-7 text-[13px]" style={{ borderRadius: "14px 14px 0 0", color: INK }}>
                <div className="flex items-center justify-between"><Mark size={26} /><span className="text-[11px]" style={{ color: MUTE }}>LEAK ESTIMATE · NO. 0001</span></div>
                <div className="mt-4 border-t border-dashed pt-4" style={{ borderColor: "rgba(20,18,16,0.25)" }}>
                  <div className="text-[11px] font-bold tracking-[0.08em]" style={{ color: MUTE }}>DONE BY HAND, PER WEEK</div>
                  <div className="mt-2 min-h-[96px]">
                    <AnimatePresence initial={false}>
                      {chosen.map((j) => (
                        <motion.div key={j.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25, ease: EASE }} className="overflow-hidden"><div className="flex items-baseline py-[3px]"><span>{j.label}</span><span className="leader" /><span className="tabular-nums">{each.toFixed(1)} h</span></div></motion.div>
                      ))}
                    </AnimatePresence>
                    {!has && <div className="py-6 text-center text-[12.5px]" style={{ color: MUTE }}>← Tap what you do by hand</div>}
                  </div>
                </div>
                <div className="mt-2 border-t border-dashed pt-3" style={{ borderColor: "rgba(20,18,16,0.25)" }}>
                  <div className="flex items-baseline py-[3px]"><span>Per week</span><span className="leader" /><span className="tabular-nums">{has ? hoursWk : "—"} h</span></div>
                  <div className="flex items-baseline py-[3px]"><span>Per month</span><span className="leader" /><span className="tabular-nums">{has ? monthShown : "—"} h</span></div>
                </div>
                <div className="mt-3 border-t-2 pt-4" style={{ borderColor: INK }}>
                  <div className="text-[11px] font-bold tracking-[0.08em]" style={{ color: MUTE }}>TOTAL, EVERY YEAR</div>
                  <div className="mt-1 flex items-baseline gap-2"><span className="text-[46px] font-bold leading-none tracking-[-0.04em] tabular-nums" style={{ color: has ? ORANGE : "rgba(20,18,16,0.2)" }}>{has ? daysShown : "—"}</span><span className="text-[13px] font-medium">working days</span></div>
                  <div className="mt-2 text-[12px] leading-[1.5]" style={{ color: STONE }}>{has ? "spent on work the business could do on its own." : "appears as you tap."}</div>
                </div>
                <div className="mt-4 rounded-[10px] p-3 text-[12px] leading-[1.5]" style={{ background: CREAM }}>
                  <span className="font-bold">BIGGEST LEAK, PROBABLY: </span><AnimatePresence mode="wait" initial={false}><motion.span key={biggest?.id || "none"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} style={{ color: biggest ? INK : MUTE }}>{biggest ? biggest.leak : "tap a job to find out"}</motion.span></AnimatePresence>
                </div>
                <div className="mt-4 flex items-center gap-3 text-[11.5px]" style={{ color: STONE }}><Avatar name="Zia Hussain" src={ZIA} size={30} /><span>The call finds all three leaks and the fix for each. — Zia</span></div>
              </div>
  );

  return (
    <div className="zia-audit min-h-screen" style={{ background: BG, color: INK, fontFamily: SANS }}>
      <SEO title="Still doing it by hand? Find where your business leaks money — Zia Hussain" description="A free 30-minute call with Zia Hussain, co-founder of Zumetrix Labs. You leave with the three places your business loses money, in writing. No pitch." url="https://zumetrix.com/audit" noIndex />
      <Helmet>
        <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@600;700;800&family=Funnel+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" />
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
          .zia-audit .jobtile { transition: transform .18s cubic-bezier(.22,1,.36,1), box-shadow .18s ease, background-color .18s ease, color .18s ease; }
          .zia-audit .jobtile:hover { transform: translateY(-2px); }
          .zia-audit .jobtile:active { transform: scale(.98); }
          .zia-audit .seg { transition: color .2s ease; }
          .zia-audit input[type=text]:focus, .zia-audit input[type=email]:focus, .zia-audit input:not([type]):focus { box-shadow: inset 0 0 0 1.5px ${INK}, 0 0 0 4px rgba(20,18,16,0.06) !important; }
          .zia-audit .zr { -webkit-appearance: none; appearance: none; width: 100%; height: 10px; border-radius: 99px; outline: none; cursor: pointer; background: linear-gradient(to right, ${ORANGE} var(--p), rgba(20,18,16,0.10) var(--p)); }
          .zia-audit .zr::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 30px; height: 30px; border-radius: 50%; background: #fff; border: 2px solid ${INK}; box-shadow: 0 6px 14px -4px rgba(20,18,16,.45); transition: transform .15s ease; }
          .zia-audit .zr::-webkit-slider-thumb:hover { transform: scale(1.08); }
          .zia-audit .zr::-moz-range-thumb { width: 26px; height: 26px; border-radius: 50%; background: #fff; border: 2px solid ${INK}; box-shadow: 0 6px 14px -4px rgba(20,18,16,.45); }
          .zia-audit .zr:focus-visible { box-shadow: 0 0 0 4px rgba(236,91,43,.2); }
          .zia-audit .card { background: #fff; border-radius: 22px; box-shadow: 0 1px 2px rgba(20,18,16,.04), 0 0 0 1px ${LINE}; }
          .zia-audit .lift { transition: transform .25s cubic-bezier(.22,1,.36,1), box-shadow .25s ease; }
          .zia-audit .lift:hover { transform: translateY(-4px); box-shadow: 0 30px 50px -28px rgba(20,18,16,.3), 0 0 0 1px ${LINE}; }
          .zia-audit .dotgrid { background-image: radial-gradient(rgba(20,18,16,.09) 1px, transparent 1.2px); background-size: 22px 22px; -webkit-mask-image: radial-gradient(90% 90% at 50% 40%, #000 20%, transparent 100%); mask-image: radial-gradient(90% 90% at 50% 40%, #000 20%, transparent 100%); }
          .zia-audit .receipt { -webkit-mask: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 16px 100%; mask: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 16px 100%; }
          .zia-audit .mono { font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace; }
          .zia-audit .leader { flex: 1; border-bottom: 1.5px dotted rgba(20,18,16,.22); transform: translateY(-4px); margin: 0 8px; }
          .zia-audit .film { transition: transform .3s cubic-bezier(.22,1,.36,1), box-shadow .3s ease; }
          .zia-audit .noscroll::-webkit-scrollbar { display: none; } .zia-audit .noscroll { scrollbar-width: none; }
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
      <section className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[820px]" style={{ background: "radial-gradient(60% 50% at 50% 34%, rgba(236,91,43,0.17), transparent 70%)" }} />
        <div className="relative mx-auto max-w-[1120px] px-6 pt-16 text-center sm:pt-24 lg:pt-28">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}><Eyebrow>Free 30-minute leak audit · no pitch</Eyebrow></motion.div>
          <motion.h1 initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.05, ease: EASE }} style={{ fontFamily: DISPLAY }} className="mx-auto mt-7 text-[44px] font-bold leading-[1.1] tracking-[-0.04em] sm:text-[60px] lg:text-[80px]">
            <LayoutGroup>
              <span className="flex flex-wrap items-center justify-center gap-x-[0.24em] sm:flex-nowrap sm:whitespace-nowrap"><motion.span layout="position" transition={{ duration: 0.45, ease: EASE }}>Still doing</motion.span><Rolling words={BY_HAND} reduceMotion={reduceMotion} /></span>
              <span className="block">by hand?</span>
            </LayoutGroup>
          </motion.h1>
          <motion.p initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.14, ease: EASE }} className="mx-auto mt-7 max-w-[52ch] text-[17px] leading-[1.55] sm:text-[19px]" style={{ color: STONE }}>
            Every hour of it is money quietly leaving your business. In 30 minutes I'll show you exactly where it leaks, what it's costing, and what it would take to make it run without you.
          </motion.p>
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.22, ease: EASE }} className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Cta size="lg" innerRef={heroCtaRef} onClick={() => scrollTo("hero")}>Find my leaks, free</Cta>
            <Cta size="lg" kind="ghost" arrow={false} onClick={() => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" })}><Play size={12} className="fill-current" strokeWidth={0} />How it works</Cta>
          </motion.div>
          <motion.ul initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.4 }} className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-medium" style={{ color: STONE }}>
            <li className="flex items-center gap-2"><PlatformIcon platform="Upwork" size={13} />{PROOF.upwork} on Upwork</li><li className="flex items-center gap-2"><Stars size={11} />{PROOF.reviews} five-star reviews</li><li>Owners in {PROOF.countries} countries</li>
          </motion.ul>
        </div>
        <motion.div initial={reduceMotion ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.3, ease: EASE }} className="relative mx-auto mt-14 max-w-[1040px] px-6 sm:mt-20"><Autopilot reduceMotion={reduceMotion} /></motion.div>
      </section>

      {/* ========================================================= REVIEWS */}
      <section className="mx-auto max-w-[1120px] px-6 pt-28 sm:pt-32">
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
      <section ref={formRef} id="audit" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-28 sm:pt-32">
        <motion.div {...reveal()} className="mx-auto max-w-[680px] text-center"><Eyebrow>Takes about a minute</Eyebrow><h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[34px] font-bold leading-[1.04] tracking-[-0.035em] sm:text-[48px]">Add up what it's costing you.</h2><p className="mx-auto mt-4 max-w-[44ch] text-[16px] leading-[1.55]" style={{ color: STONE }}>Tap what you still do by hand. Your receipt builds itself on the right.</p></motion.div>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_400px] lg:items-start">
          {/* the questions */}
          <div className="card p-6 sm:p-9" style={{ borderRadius: 28 }}>
            {phase !== "booked" ? (
              <form onSubmit={submit} noValidate>
                <div className="absolute -left-[9999px] top-0" aria-hidden="true"><label htmlFor="audit_company_confirm">Leave this field empty</label><input id="audit_company_confirm" name="company_confirm" type="text" tabIndex={-1} autoComplete="off" value={contact.company_confirm} onChange={(e) => setContact((c) => ({ ...c, company_confirm: e.target.value }))} /></div>

                <Q n="01" hint="Pick all that apply" bad={touched && missing.includes("tasks")}>What do you still do by hand?</Q>
                <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {JOBS.map((j) => { const on = tasks.includes(j.id); return (
                    <button key={j.id} type="button" onClick={() => toggleTask(j.id)} aria-pressed={on} className="jobtile relative flex flex-col items-start gap-3 rounded-[16px] p-3.5 text-left" style={{ background: on ? INK : "#fff", color: on ? "#fff" : INK, boxShadow: on ? "0 16px 28px -16px rgba(20,18,16,0.6)" : "inset 0 0 0 1px rgba(20,18,16,0.12)" }}>
                      <span className="grid h-10 w-10 place-items-center rounded-[12px]" style={{ background: on ? ORANGE : CREAM, color: on ? "#fff" : STONE, transition: "background-color .18s ease, color .18s ease" }}>{j.icon}</span>
                      <span className="text-[14px] font-semibold leading-tight">{j.label}</span>
                      <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full" style={{ background: on ? "rgba(255,255,255,0.16)" : "transparent", boxShadow: on ? "none" : "inset 0 0 0 1.5px rgba(20,18,16,0.16)" }}>{on && <Check size={11} strokeWidth={3.5} />}</span>
                    </button>
                  ); })}
                </div>

                <div className="mt-10"><Q n="02">How many hours a week does it eat?</Q></div>
                <div className="mt-5 rounded-[18px] p-5" style={{ background: CREAM }}>
                  <div className="flex items-end justify-between"><div className="flex items-baseline gap-2"><span style={{ fontFamily: DISPLAY }} className="text-[44px] font-bold leading-none tracking-[-0.04em] tabular-nums">{hoursWk}{hoursWk === 40 ? "+" : ""}</span><span className="text-[14px]" style={{ color: STONE }}>hours a week, roughly</span></div></div>
                  <input id="audit_hours" type="range" min={1} max={40} step={1} value={hoursWk} onChange={(e) => { started(); setHoursWk(Number(e.target.value)); }} className="zr mt-5" style={{ ["--p" as string]: `${((hoursWk - 1) / 39) * 100}%` }} aria-label="Hours a week spent on manual work" />
                  <div className="mt-2 flex justify-between text-[11.5px]" style={{ color: MUTE }}><span>1</span><span>10</span><span>20</span><span>30</span><span>40+</span></div>
                </div>

                <div className="mt-10"><Q n="03" bad={touched && missing.includes("team")}>How many people, including you?</Q></div>
                <div className="relative mt-5 grid grid-cols-4 rounded-[16px] p-1.5" style={{ background: CREAM }}>
                  {TEAM.map((t) => { const on = teamId === t.id; return (
                    <button key={t.id} type="button" onClick={() => { started(); setTeamId(t.id); }} aria-pressed={on} className="seg relative z-10 rounded-[12px] py-3 text-[14.5px] font-semibold" style={{ color: on ? INK : STONE }}>
                      {on && <motion.span layoutId="seg" transition={{ duration: 0.35, ease: EASE }} className="absolute inset-0 -z-10 rounded-[12px] bg-white" style={{ boxShadow: "0 2px 6px rgba(20,18,16,0.12), 0 0 0 1px rgba(20,18,16,0.04)" }} />}{t.label}
                    </button>
                  ); })}
                </div>

                <div className="mt-10 lg:hidden" style={{ filter: "drop-shadow(0 18px 26px rgba(20,18,16,0.16))" }}>{receipt}</div>

                <div className="mt-10"><Q n="04" bad={touched && (missing.includes("name") || missing.includes("email"))}>Where should I send the full report?</Q></div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <input id="audit_name" className={input} style={inputStyle(touched && missing.includes("name"))} placeholder="Your name" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} autoComplete="name" aria-label="Your name" />
                  <input id="audit_email" type="email" inputMode="email" className={input} style={inputStyle(touched && missing.includes("email"))} placeholder="you@company.com" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} autoComplete="email" aria-label="Email" />
                </div>
                {touched && missing.length > 0 && <p role="alert" className="mt-3 text-[13.5px] font-medium" style={{ color: ORANGE }}>{missing.includes("tasks") ? "Tap at least one thing you still do by hand." : missing.includes("team") ? "Pick your team size so the call is about your business." : missing.includes("email") && contact.email ? "That email doesn't look right." : "I need a name and an email to send the report to."}</p>}
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Cta type="submit" size="lg" disabled={phase === "submitting"} className="w-full sm:w-auto">{phase === "submitting" ? "One second…" : "Book my free 30-minute call"}</Cta>
                  <span className="text-[12.5px]" style={{ color: MUTE }}>Used to prepare your report. Nothing else, ever.</span>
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

          {/* the receipt (desktop: sticky beside the form) */}
          <div className="hidden lg:sticky lg:top-24 lg:block">
            <div className="mx-auto max-w-[400px]" style={{ filter: "drop-shadow(0 30px 40px rgba(20,18,16,0.18)) drop-shadow(0 2px 3px rgba(20,18,16,0.08))", transform: "rotate(-1.2deg)" }}>{receipt}</div>
          </div>
        </div>
      </section>

      {/* ============================================================ HOW */}
      <section id="how" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-28 sm:pt-36">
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
      <section id="proof" className="scroll-mt-20 pt-28 sm:pt-36">
        <div className="mx-auto max-w-[1120px] px-6">
          <motion.div {...reveal()} className="mx-auto max-w-[640px] text-center"><Eyebrow>Client stories</Eyebrow><h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">Hear it from them.</h2><p className="mx-auto mt-4 max-w-[48ch] text-[16px] leading-[1.55]" style={{ color: STONE }}>Three owners, on camera, in their own words.</p></motion.div>
        </div>
        <motion.div {...reveal(0.06)} className="noscroll mx-auto mt-12 flex max-w-[1000px] snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-6 pt-8 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible lg:mt-14">
          {FILMS.map((f, i) => <Film key={f.id} id={f.id} quote={f.quote} role={f.role} lift={i === 1} />)}
        </motion.div>
        <motion.div {...reveal()} className="mx-auto mt-10 grid max-w-[880px] grid-cols-2 gap-6 px-6 sm:grid-cols-4">
          {[[PROOF.projects, "projects shipped"], [PROOF.clients, "owners helped"], [PROOF.countries, "countries"], [PROOF.reviews, "five-star reviews"]].map(([n, l]) => <div key={l} className="text-center"><div style={{ fontFamily: DISPLAY }} className="text-[40px] font-bold leading-none tracking-[-0.04em] sm:text-[48px]">{n}</div><div className="mt-2 text-[13.5px]" style={{ color: STONE }}>{l}</div></div>)}
        </motion.div>
      </section>

      {/* ============================================================= FAQ */}
      <section id="faq" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-28 sm:pt-36">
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
      <section className="relative mx-auto max-w-[1120px] px-6 pb-10 pt-28 sm:pt-36">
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
