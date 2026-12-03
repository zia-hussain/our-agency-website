import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Blocks, Check, Code2, HandMetal, HelpCircle, Layers, MessageCircle, Pause, Play, ShieldAlert, Star, User, Users } from "lucide-react";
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
 * Written to the owner, not about us. The headline names their business
 * (the pill rolls through the kinds of business that land here) and their
 * Tuesday (WhatsApp and spreadsheets). The hero visual is a looping
 * before/after of one real job: in on WhatsApp → retyped, invoiced late,
 * paid late — versus → scheduled, invoiced the minute it's done, paid.
 * That IS what Zumetrix builds; no one has to read a paragraph to get it.
 *
 * Then: six reviews in a fixed-width grid, three looping "how it works"
 * cards, a chat with Zia instead of a form, three vertical client films,
 * FAQ, the ask. Warm ground throughout.
 *
 * Logic: three taps → first read → name + email → Calendly inline, prefilled.
 * routeLead fires generate_lead itself. Noindex by design.
 */

// ---------- tokens ----------
const BG = "#FBF6F1";
const CREAM = "#F5EEE6";
const INK = "#141210";
const ORANGE = "#EC5B2B";
const STONE = "#6B655D";
const MUTE = "#9A9289";
const LINE = "rgba(20,18,16,0.08)";
const GREEN = "#2FB36B";
const RED = "#D9452B";
const DISPLAY = '"Funnel Display", ui-sans-serif, system-ui, -apple-system, sans-serif';
const SANS = '"Funnel Sans", ui-sans-serif, system-ui, -apple-system, sans-serif';
const EASE = [0.22, 1, 0.36, 1] as const;

const PROOF = { countries: "20+", reviews: "80+", upwork: "5.0", projects: "60+", clients: "50+" };
const ZIA_CALENDLY_URL: string = (import.meta.env.VITE_ZIA_CALENDLY_URL as string | undefined) || WEBSITE_CALENDLY_URL;
const BUSINESSES = ["cleaning company", "clinic", "online store", "logistics firm", "bookkeeping firm", "agency"];
// The traced ZH monogram (Zia's own mark), 100×100.
const MARK_PATH = "M72.8 37.1 L72.2 36.9 L65.1 45.4 L64.6 46.4 L64.4 53.6 L55.2 62.6 L44.1 62.9 L43.9 62.0 L50.9 53.4 L41.5 53.1 L28.1 70.0 L28.1 71.0 L59.1 70.8 L72.8 56.4 Z M71.9 29.0 L40.8 29.2 L27.2 43.4 L27.2 62.9 L28.5 62.4 L35.4 53.4 L35.6 46.2 L45.0 37.1 L55.9 37.1 L55.9 38.1 L49.0 46.5 L58.2 46.9 L71.8 30.0 Z";
const ZIA = "/profile_images/zia-cutout-sm.webp";

// ---------- the check ----------
type Opt = { id: string; label: string; sub?: string; icon: React.ReactNode };
const RUNS_ON: Opt[] = [
  { id: "chat-sheets", label: "WhatsApp + spreadsheets", sub: "and my memory", icon: <MessageCircle size={18} /> },
  { id: "tools", label: "A few apps that don't talk", sub: "I'm the link between them", icon: <Blocks size={18} /> },
  { id: "custom", label: "Software someone built", sub: "custom, inherited or half-done", icon: <Code2 size={18} /> },
  { id: "mix", label: "A bit of everything", sub: "honestly, all of the above", icon: <Layers size={18} /> },
];
const LEAKS: Opt[] = [
  { id: "manual", label: "Too much typing", sub: "same job entered twice or more", icon: <HandMetal size={18} /> },
  { id: "stuck", label: "Software nobody trusts", sub: "we have it, we work around it", icon: <ShieldAlert size={18} /> },
  { id: "none", label: "It's all in my head", sub: "nothing written down", icon: <User size={18} /> },
  { id: "unsure", label: "Not sure", sub: "things just take too long", icon: <HelpCircle size={18} /> },
];
const TEAM: (Opt & { hours: string })[] = [
  { id: "s", label: "Just me, or up to 5", hours: "10–20", icon: <Users size={18} /> },
  { id: "m", label: "6 to 15", hours: "20–45", icon: <Users size={18} /> },
  { id: "l", label: "16 to 50", hours: "45–120", icon: <Users size={18} /> },
  { id: "xl", label: "More than 50", hours: "120+", icon: <Users size={18} /> },
];
const VERDICT: Record<string, { leak: string; why: string }> = {
  manual: { leak: "handoffs and double entry", why: "the same job typed into two or three places. Usually the cheapest leak to close" },
  stuck: { leak: "the software nobody trusts", why: "people rebuild the process in spreadsheets, so you pay for the tool and the workaround" },
  none: { leak: "you being the system", why: "nothing breaks until you're off. Then everything does" },
  unsure: { leak: "hidden handoffs", why: "when nobody can see where the time goes, it's the gaps between steps" },
};
const SITUATION_FOR_LEAK: Record<string, string> = { manual: "A workflow runs on people and spreadsheets", stuck: "A product exists (live, stuck, or inherited)", none: "Nothing is built yet", unsure: "Not sure" };
const FAQ = [
  { q: "Is it actually free, or is this a sales call?", a: "Free. No invoice, no obligation. Some calls turn into work for us; most don't, and you keep the page either way. If nothing's worth fixing, I'll say so." },
  { q: "I'm not technical. Will I understand it?", a: "That's the point of it. The page is written for the owner, not a developer: what's leaking, what it costs, what the fix is, how long it takes." },
  { q: "We don't have any software. Is it still for us?", a: "Especially. Most businesses I talk to run on WhatsApp, Excel and one person's memory. We find where that breaks first, and whether software is even the right fix." },
  { q: "What do I need to prepare?", a: "Nothing. Thirty minutes and honesty about how things really run. If you can share a screen, it helps. It isn't required." },
];

type Phase = "chat" | "submitting" | "booked" | "failed";
interface Answers { runsOn: string; leak: string; team: string }

// ---------- brand pieces ----------
const Mark: React.FC<{ size?: number; color?: string }> = ({ size = 34, color = INK }) => <svg width={size} height={size} viewBox="22 24 56 52" aria-hidden="true"><path d={MARK_PATH} fill={color} /></svg>;
const Logo: React.FC = () => (
  <a href="#top" className="flex items-center gap-2.5">
    <Mark size={36} />
    <span className="hidden leading-none sm:block"><span style={{ fontFamily: DISPLAY }} className="block text-[16px] font-bold tracking-[-0.02em]">Zia Hussain</span><span className="mt-0.5 block text-[11px] font-medium" style={{ color: MUTE }}>Zumetrix Labs</span></span>
  </a>
);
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
const Eyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-medium" style={{ color: INK, boxShadow: `inset 0 0 0 1px ${LINE}` }}><span className="dot relative block h-1.5 w-1.5 rounded-full" style={{ background: GREEN }} />{children}</span>;
const revealProps = (reduceMotion: boolean | null, delay = 0) => reduceMotion ? {} : { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.2 }, transition: { duration: 0.6, delay, ease: EASE } };
const Avatar: React.FC<{ name: string; src?: string; size?: number; tone?: string }> = ({ name, src, size = 40, tone = "#FBE3D9" }) => {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  return src ? <img src={src} alt="" width={size} height={size} loading="lazy" className="flex-none rounded-full object-cover object-top" style={{ width: size, height: size, background: CREAM }} /> : <span className="grid flex-none place-items-center rounded-full font-bold" style={{ width: size, height: size, background: tone, color: INK, fontFamily: DISPLAY, fontSize: size * 0.36 }}>{initials}</span>;
};

// The rolling business inside the dot pill; it lives on its own line so its
// width can change without moving anything else.
const RollingBusiness: React.FC<{ reduceMotion: boolean | null }> = ({ reduceMotion }) => {
  const [i, setI] = useState(0);
  useEffect(() => { if (reduceMotion) return; const t = window.setInterval(() => setI((n) => (n + 1) % BUSINESSES.length), 2400); return () => window.clearInterval(t); }, [reduceMotion]);
  return (
    <motion.span layout transition={{ duration: 0.45, ease: EASE }} className="inline-flex items-center gap-[0.24em] rounded-full pl-[0.4em] pr-[0.46em]" style={{ background: "rgba(236,91,43,0.13)", lineHeight: 1.12 }}>
      <span className="inline-block h-[0.26em] w-[0.26em] flex-none rounded-full" style={{ background: ORANGE }} />
      <span className="relative inline-grid overflow-hidden" style={{ lineHeight: 1.12 }}>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={BUSINESSES[i]} initial={{ y: "110%", opacity: 0, filter: "blur(6px)" }} animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }} exit={{ y: "-110%", opacity: 0, filter: "blur(6px)" }} transition={{ duration: 0.5, ease: EASE }} className="whitespace-nowrap" style={{ gridArea: "1 / 1", color: INK }}>{BUSINESSES[i]}</motion.span>
        </AnimatePresence>
      </span>
    </motion.span>
  );
};

// ---------- hero visual: one job, before and after (loops) ----------
const useLoop = (steps: number, ms: number, hold = 2) => {
  const [t, setT] = useState(0);
  useEffect(() => { const id = window.setInterval(() => setT((n) => (n + 1) % (steps + hold)), ms); return () => window.clearInterval(id); }, [steps, ms, hold]);
  return t;
};
const Step: React.FC<{ on: boolean; children: React.ReactNode }> = ({ on, children }) => (
  <motion.div initial={false} animate={on ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 10, scale: 0.98 }} transition={{ duration: 0.45, ease: EASE }}>{children}</motion.div>
);
const Bubble: React.FC<{ children: React.ReactNode; from?: string }> = ({ children, from = "Client · WhatsApp" }) => (
  <div className="rounded-[14px] rounded-tl-[4px] bg-white p-3 text-[12.5px] leading-snug" style={{ boxShadow: `0 0 0 1px ${LINE}` }}><div className="mb-1 text-[10.5px] font-semibold" style={{ color: "#1DAA61" }}>{from}</div>{children}</div>
);
const Row: React.FC<{ icon: React.ReactNode; title: string; sub: string; tone?: "ok" | "bad" | "mid" }> = ({ icon, title, sub, tone = "mid" }) => {
  const c = tone === "ok" ? GREEN : tone === "bad" ? RED : STONE;
  return <div className="flex items-center gap-3 rounded-[12px] bg-white p-3" style={{ boxShadow: `0 0 0 1px ${LINE}` }}><span className="grid h-8 w-8 flex-none place-items-center rounded-[9px] text-white" style={{ background: c }}>{icon}</span><div className="min-w-0"><div className="text-[12.5px] font-semibold leading-tight">{title}</div><div className="text-[11px]" style={{ color: c }}>{sub}</div></div></div>;
};
const BeforeAfter: React.FC = () => {
  const t = useLoop(5, 900, 3);
  return (
    <div className="overflow-hidden rounded-[22px] bg-white" style={{ boxShadow: "0 1px 2px rgba(20,18,16,0.05), 0 60px 120px -40px rgba(20,18,16,0.3), 0 0 0 1px rgba(20,18,16,0.06)" }}>
      <div className="grid md:grid-cols-2">
        <div className="p-5 sm:p-6" style={{ background: CREAM }}>
          <div className="flex items-center justify-between"><span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold" style={{ color: RED, boxShadow: `inset 0 0 0 1px ${LINE}` }}>Today</span><span className="text-[11px]" style={{ color: MUTE }}>one job, by hand</span></div>
          <div className="mt-4 space-y-2.5">
            <Step on={t >= 0}><Bubble>Hi, can you do a deep clean on Thursday? Same address as last time.</Bubble></Step>
            <Step on={t >= 1}><Row tone="mid" icon={<HandMetal size={14} />} title="You retype it into the spreadsheet" sub="and again into the calendar" /></Step>
            <Step on={t >= 2}><Row tone="mid" icon={<User size={14} />} title="Thursday: team asks 'which address?'" sub="you check your phone, again" /></Step>
            <Step on={t >= 3}><Row tone="bad" icon={<Code2 size={14} />} title="Invoice typed on Friday night" sub="6 days after the job" /></Step>
            <Step on={t >= 4}><Row tone="bad" icon={<Check size={14} />} title="Paid 37 days later" sub="after two reminders you wrote yourself" /></Step>
          </div>
        </div>
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between"><span className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-white" style={{ background: GREEN }}>After</span><span className="text-[11px]" style={{ color: MUTE }}>same job, with a system</span></div>
          <div className="mt-4 space-y-2.5">
            <Step on={t >= 0}><Bubble>Hi, can you do a deep clean on Thursday? Same address as last time.</Bubble></Step>
            <Step on={t >= 1}><Row tone="ok" icon={<Check size={14} />} title="Job #1042 created · Thu 10:00" sub="address pulled from last time" /></Step>
            <Step on={t >= 2}><Row tone="ok" icon={<MessageCircle size={14} />} title="Team gets the job on their phone" sub="'on the way' text sent to the client" /></Step>
            <Step on={t >= 3}><Row tone="ok" icon={<Code2 size={14} />} title="Invoice sent 2 minutes after 'done'" sub="with the card link" /></Step>
            <Step on={t >= 4}><Row tone="ok" icon={<Check size={14} />} title="Paid in 4 days" sub="you didn't touch it" /></Step>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-[12px] sm:px-6" style={{ borderColor: LINE, color: STONE }}>
        <span>The bit in the middle is what I build. The call finds where you need it.</span>
        <span className="inline-flex items-center gap-2"><Avatar name="Zia Hussain" src={ZIA} size={22} />Zia</span>
      </div>
    </div>
  );
};

// ---------- how it works: three looping mini-demos ----------
const loopIn = (i: number, total = 3, cycle = 7) => ({ opacity: [0, 1, 1, 0], y: [8, 0, 0, 0], transition: { duration: cycle, times: [0, 0.08, 0.82, 1], delay: (i / total) * cycle * 0.35, repeat: Infinity, ease: "easeOut" as const } });
const MiniFind: React.FC = () => (
  <div className="space-y-2">
    {[["Where do jobs come in?", "WhatsApp, mostly"], ["Who types them up?", "Me. Then Sara again"], ["When do invoices go?", "Fridays… usually"]].map(([q, a], i) => (
      <motion.div key={q} animate={loopIn(i)} className="flex items-start gap-2">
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
        <div className="flex justify-between text-[12px]"><span style={{ color: STONE }}>{n}</span><motion.span animate={{ opacity: [0, 0, 1, 1, 0], transition: { duration: 7, times: [0, 0.1 + i * 0.08, 0.2 + i * 0.08, 0.82, 1], repeat: Infinity } }} style={{ fontFamily: DISPLAY }} className="font-bold">{v}</motion.span></div>
        <div className="mt-1.5 h-[6px] w-full overflow-hidden rounded-full bg-white" style={{ boxShadow: `inset 0 0 0 1px ${LINE}` }}><motion.div animate={{ width: ["0%", `${p}%`, `${p}%`, "0%"], transition: { duration: 7, times: [0, 0.2 + i * 0.08, 0.82, 1], repeat: Infinity, ease: "easeOut" } }} className="h-full rounded-full" style={{ background: i === 1 ? ORANGE : INK }} /></div>
      </div>
    ))}
    <motion.div animate={{ opacity: [0, 0, 1, 1, 0], y: [6, 6, 0, 0, 0], transition: { duration: 7, times: [0, 0.4, 0.5, 0.82, 1], repeat: Infinity } }} className="flex items-center justify-between rounded-[10px] px-3 py-2 text-[12px] text-white" style={{ background: INK }}><span>Leaking, per month</span><span style={{ fontFamily: DISPLAY }} className="text-[15px] font-bold">$3,500</span></motion.div>
  </div>
);
const MiniFix: React.FC = () => (
  <div>
    <div className="grid grid-cols-3 gap-1.5 text-[10.5px] font-medium" style={{ color: MUTE }}>{["Week 1", "Week 2", "Week 3"].map((w) => <div key={w}>{w}</div>)}</div>
    <div className="mt-2 space-y-2">
      {[["Intake form", 0, 1, INK], ["Invoice on done", 0.3, 1.6, INK], ["'On the way' texts", 2, 3, ORANGE]].map(([t, a, b, c], i) => (
        <div key={String(t)} className="relative h-7 rounded-[8px] bg-white" style={{ boxShadow: `inset 0 0 0 1px ${LINE}` }}>
          <motion.div animate={{ scaleX: [0, 1, 1, 0], transition: { duration: 7, times: [0, 0.15 + i * 0.1, 0.82, 1], repeat: Infinity, ease: "easeOut" } }} className="absolute inset-y-0 flex origin-left items-center overflow-hidden whitespace-nowrap rounded-[8px] px-2.5 text-[11px] font-semibold text-white" style={{ left: `${(Number(a) / 3) * 100}%`, width: `${((Number(b) - Number(a)) / 3) * 100}%`, background: String(c) }}>{t}</motion.div>
        </div>
      ))}
    </div>
    <motion.div animate={{ opacity: [0, 0, 1, 1, 0], transition: { duration: 7, times: [0, 0.5, 0.6, 0.82, 1], repeat: Infinity } }} className="mt-3 flex items-center gap-2 text-[12px]"><span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ background: GREEN }}><Check size={11} strokeWidth={3.5} /></span><span className="font-medium">All three closed</span><span style={{ color: MUTE }}>· or you keep the page</span></motion.div>
  </div>
);

// ---------- vertical client films (the phone in the middle of each frame) ----------
const Film: React.FC<{ id: "josh" | "reema" | "krystof"; label: string; quote: string }> = ({ id, label, quote }) => {
  const f = TESTIMONIAL_FILMS[id];
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => { const v = ref.current; if (!v) return; if (v.paused) { document.querySelectorAll<HTMLVideoElement>(".zia-audit video").forEach((o) => { if (o !== v) o.pause(); }); v.play().then(() => { setPlaying(true); trackEvent("audit_proof_play", { film: id }); }).catch(() => undefined); } else { v.pause(); setPlaying(false); } };
  return (
    <div className="card overflow-hidden p-2.5">
      <div className="relative overflow-hidden rounded-[16px] bg-black" style={{ aspectRatio: "9 / 14" }}>
        <video ref={ref} poster={f.poster} preload="none" playsInline onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} className="absolute inset-0 h-full w-full object-cover" crossOrigin="anonymous"><source src={f.src} type="video/mp4" /><track kind="captions" srcLang="en" label="English" src={f.captionsSrc} default /></video>
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : `Play ${f.name}`} className="absolute inset-0 grid place-items-end p-3">
          <span className="cta inline-flex items-center gap-2 rounded-full bg-white py-1.5 pl-4 pr-1.5 text-[13px] font-semibold" style={{ color: INK }}>{playing ? "Pause" : "Play"}<span className="grid h-7 w-7 place-items-center rounded-full text-white" style={{ background: ORANGE }}>{playing ? <Pause size={11} className="fill-current" strokeWidth={0} /> : <Play size={11} className="ml-0.5 fill-current" strokeWidth={0} />}</span></span>
        </button>
      </div>
      <div className="px-2 pb-1.5 pt-3"><div className="text-[14px] font-semibold">{f.name}</div><div className="text-[12.5px]" style={{ color: STONE }}>{label}</div><div className="mt-2 text-[13px] leading-snug">“{quote}”</div></div>
    </div>
  );
};

// ---------- chat pieces ----------
const ZiaMsg: React.FC<{ children: React.ReactNode; reduceMotion: boolean | null }> = ({ children, reduceMotion }) => (
  <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="flex items-end gap-2.5">
    <Avatar name="Zia Hussain" src={ZIA} size={30} />
    <div className="max-w-[560px] rounded-[18px] rounded-bl-[6px] bg-white px-4 py-3 text-[15px] leading-[1.5]" style={{ boxShadow: `0 0 0 1px ${LINE}` }}>{children}</div>
  </motion.div>
);
const YouMsg: React.FC<{ children: React.ReactNode; reduceMotion: boolean | null }> = ({ children, reduceMotion }) => (
  <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }} className="flex justify-end"><div className="max-w-[420px] rounded-[18px] rounded-br-[6px] px-4 py-3 text-[15px] leading-[1.5] text-white" style={{ background: INK }}>{children}</div></motion.div>
);
const Typing: React.FC = () => <div className="flex items-end gap-2.5"><Avatar name="Zia Hussain" src={ZIA} size={30} /><div className="flex items-center gap-1 rounded-[18px] rounded-bl-[6px] bg-white px-4 py-3.5" style={{ boxShadow: `0 0 0 1px ${LINE}` }}>{[0, 1, 2].map((i) => <motion.span key={i} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }} className="block h-1.5 w-1.5 rounded-full" style={{ background: STONE }} />)}</div></div>;

// ---------- page ----------
const AuditPage: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const chatRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const heroCtaRef = useRef<HTMLButtonElement>(null);
  const [answers, setAnswers] = useState<Answers>({ runsOn: "", leak: "", team: "" });
  const [step, setStep] = useState(0); // 0..2 questions · 3 contact · 4 booked
  const [typing, setTyping] = useState(false);
  const [phase, setPhase] = useState<Phase>("chat");
  const [contact, setContact] = useState({ name: "", email: "", company_confirm: "" });
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showAll, setShowAll] = useState(false);
  const [chatInView, setChatInView] = useState(false);
  const [heroCtaInView, setHeroCtaInView] = useState(true);
  const startedRef = useRef(false);

  useEffect(() => { trackEvent("audit_view", { source: getFirstTouch().utmSource || "direct" }); }, []);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ios: IntersectionObserver[] = [];
    if (chatRef.current) { const io = new IntersectionObserver(([e]) => setChatInView(e.isIntersecting), { threshold: 0.1 }); io.observe(chatRef.current); ios.push(io); }
    if (heroCtaRef.current) { const io = new IntersectionObserver(([e]) => setHeroCtaInView(e.isIntersecting), { threshold: 0.5 }); io.observe(heroCtaRef.current); ios.push(io); }
    return () => ios.forEach((io) => io.disconnect());
  }, []);

  const scrollTo = (from: string) => { trackEvent("audit_cta_click", { from }); chatRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); };
  const advance = useCallback((next: number) => { setTyping(true); window.setTimeout(() => { setTyping(false); setStep(next); }, 650); }, []);
  const pick = useCallback((key: keyof Answers, value: string, next: number) => {
    if (!startedRef.current) { startedRef.current = true; trackEvent("audit_check_start"); }
    setAnswers((a) => { const n = { ...a, [key]: value }; if (n.runsOn && n.leak && n.team && !(a.runsOn && a.leak && a.team)) trackEvent("audit_check_complete", n); return n; });
    advance(next);
  }, [advance]);
  useEffect(() => { if (step > 0 || typing) endRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" }); }, [step, typing, reduceMotion]);

  const verdict = answers.leak ? VERDICT[answers.leak] : null;
  const team = TEAM.find((t) => t.id === answers.team);
  const missing = useMemo(() => { const m: string[] = []; if (!contact.name.trim()) m.push("name"); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) m.push("email"); return m; }, [contact]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setTouched(true);
    if (phase === "submitting" || contact.company_confirm) return;
    if (missing.length) return;
    setPhase("submitting"); setError(null);
    const label = (list: readonly Opt[], id: string) => list.find((o) => o.id === id)?.label || id;
    const message = [`Runs on: ${label(RUNS_ON, answers.runsOn)}`, `Leak: ${label(LEAKS, answers.leak)}`, `Team: ${label(TEAM, answers.team)}`, `Verdict shown: ${verdict?.leak} (${team?.hours} h/month)`].join("\n");
    const result = await routeLead({ name: contact.name.trim(), email: contact.email.trim(), message, source: "free_audit", leadType: "audit", metadata: { situation: SITUATION_FOR_LEAK[answers.leak] || "Not sure", projectType: "Free audit · where you lose money", audit: { ...answers, verdict: verdict?.leak, hours: team?.hours }, owner: "Zia", marketingConsent: false } });
    if (!result.success) { setPhase("failed"); setError(result.error || "Something went wrong on our side."); trackEvent("audit_submit_failed"); return; }
    // routeLead fires generate_lead (method: lead_free_audit).
    trackEvent("audit_submitted", { leak: answers.leak, team: answers.team });
    setPhase("booked"); advance(4);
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
    return () => window.removeEventListener("message", onMessage);
  }, [phase]);

  const reviews = useMemo(() => { const seen = new Set<string>(); return TESTIMONIALS.filter((t) => !/syed|omer/i.test(t.quote) && t.quote.length < 320 && !/client|team|^founder$/i.test(t.author) && !seen.has(t.author) && seen.add(t.author)); }, []);
  const stickyHidden = chatInView || heroCtaInView || phase === "booked";
  const reveal = (delay = 0) => revealProps(reduceMotion, delay);
  const tones = ["#FBE3D9", "#DDE9FB", "#E3F3E8", "#F3E8FB", "#FBF3D9", "#E8F1F3"];
  const input = "w-full rounded-[12px] bg-white px-4 text-[15px] leading-none outline-none placeholder:text-[#B5AEA5]";
  const inputStyle = (bad: boolean): React.CSSProperties => ({ fontFamily: SANS, color: INK, height: 50, boxShadow: `inset 0 0 0 1px ${bad ? ORANGE : "rgba(20,18,16,0.14)"}` });
  const Q: { key: keyof Answers; ask: string; opts: Opt[] }[] = [
    { key: "runsOn", ask: "Quick one so I come prepared: what does the business run on today?", opts: RUNS_ON },
    { key: "leak", ask: "And where does it hurt most right now?", opts: LEAKS },
    { key: "team", ask: "How many people are in the business, including you?", opts: TEAM },
  ];

  return (
    <div className="zia-audit min-h-screen" style={{ background: BG, color: INK, fontFamily: SANS }}>
      <SEO title="Still running your business on WhatsApp and spreadsheets? — Zia Hussain" description="A free 30-minute call with Zia Hussain, co-founder of Zumetrix Labs. You leave with the three places your business loses money, in writing. No pitch." url="https://zumetrix.com/audit" noIndex />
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
          .zia-audit .tile { transition: transform .2s cubic-bezier(.22,1,.36,1), box-shadow .2s ease, background-color .2s ease; }
          .zia-audit .tile:hover { transform: translateY(-2px); box-shadow: 0 16px 30px -18px rgba(20,18,16,.35), inset 0 0 0 1px rgba(20,18,16,.3); }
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
          <Logo />
          <nav className="hidden items-center gap-8 text-[14px] font-medium md:flex" style={{ color: STONE }}><a href="#how">How it works</a><a href="#proof">Clients</a><a href="#faq">FAQ</a></nav>
          <Cta kind="ink" onClick={() => scrollTo("nav")}><span className="sm:hidden">Free audit</span><span className="hidden sm:inline">Show me where it leaks</span></Cta>
        </div>
      </header>

      {/* =========================================================== HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[900px]" style={{ background: "radial-gradient(60% 50% at 50% 36%, rgba(236,91,43,0.18), transparent 70%)" }} />
        <div className="relative mx-auto max-w-[1120px] px-6 pt-16 text-center sm:pt-24 lg:pt-28">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}><Eyebrow>For owners who run it all from their phone</Eyebrow></motion.div>
          <motion.h1 initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.05, ease: EASE }} style={{ fontFamily: DISPLAY }} className="mx-auto mt-7 text-[40px] font-bold leading-[1.08] tracking-[-0.04em] sm:text-[56px] lg:text-[68px]">
            <span className="block">Still running your</span>
            <span className="block"><RollingBusiness reduceMotion={reduceMotion} /></span>
            <span className="block lg:whitespace-nowrap">on WhatsApp and spreadsheets?</span>
          </motion.h1>
          <motion.p initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.14, ease: EASE }} className="mx-auto mt-7 max-w-[50ch] text-[16.5px] leading-[1.55] sm:text-[18px]" style={{ color: STONE }}>
            Then it's leaking money somewhere: jobs typed twice, invoices that go out late, things only you know. Give me 30 minutes and I'll show you exactly where, in writing. Free, no pitch.
          </motion.p>
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.22, ease: EASE }} className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Cta size="lg" innerRef={heroCtaRef} onClick={() => scrollTo("hero")}>Show me where it leaks</Cta>
            <Cta size="lg" kind="ghost" arrow={false} onClick={() => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" })}><Play size={12} className="fill-current" strokeWidth={0} />How it works</Cta>
          </motion.div>
        </div>
        <motion.div initial={reduceMotion ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.3, ease: EASE }} className="relative mx-auto mt-16 max-w-[1020px] px-6 sm:mt-20">
          <div className="mb-4 text-center text-[13px] font-medium" style={{ color: STONE }}>One job. Your way today, and with a system behind it.</div>
          <BeforeAfter />
        </motion.div>
      </section>

      {/* ========================================================= REVIEWS */}
      <section className="mx-auto max-w-[1120px] px-6 pt-24 sm:pt-28">
        <motion.div {...reveal()} className="flex flex-col items-center justify-between gap-5 sm:flex-row">
          <div className="flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-[12px] text-white" style={{ background: "#14A800" }}><PlatformIcon platform="Upwork" size={22} className="text-white" /></span><div><div className="flex items-center gap-2"><Stars size={13} /><span className="text-[14px] font-semibold">{PROOF.upwork} on Upwork</span></div><div className="text-[13px]" style={{ color: STONE }}>{PROOF.reviews} five-star reviews · owners in {PROOF.countries} countries</div></div></div>
          <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2">{(["Upwork", "Fiverr", "Trustpilot", "Clutch", "Google"] as const).map((p) => <span key={p} className="inline-flex items-center gap-2 text-[15px] font-bold" style={{ color: "#7A736B" }}><PlatformIcon platform={p} size={17} />{p}</span>)}</div>
        </motion.div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(showAll ? reviews : reviews.slice(0, 6)).map((t, i) => (
            <motion.figure key={t.id} {...reveal(Math.min(i, 5) * 0.05)} className="card m-0 flex flex-col p-5">
              <div className="flex items-center justify-between"><Stars />{t.platform && <span className="inline-flex items-center gap-1.5 text-[12px] font-medium" style={{ color: STONE }}><PlatformIcon platform={t.platform} size={12} />{t.platform}</span>}</div>
              <blockquote className="m-0 mt-3 flex-1 text-[14.5px] leading-[1.55]">“{t.quote}”</blockquote>
              <figcaption className="mt-4 flex items-center gap-3"><Avatar name={t.author} tone={tones[i % tones.length]} size={34} /><div className="min-w-0"><div className="truncate text-[13px] font-semibold">{t.author}</div><div className="truncate text-[12px]" style={{ color: STONE }}>{t.role}{t.repeatClient ? " · repeat client" : ""}</div></div></figcaption>
            </motion.figure>
          ))}
        </div>
        {!showAll && <div className="mt-8 flex justify-center"><Cta kind="ghost" onClick={() => { setShowAll(true); trackEvent("audit_reviews_expand"); }}>Read more reviews</Cta></div>}
      </section>

      {/* ============================================================ HOW */}
      <section id="how" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <motion.div {...reveal()} className="mx-auto max-w-[680px] text-center"><Eyebrow>How it works</Eyebrow><h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">Thirty minutes with you. Then one page you keep.</h2></motion.div>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            { n: "01", t: "I find the leaks", d: "We walk through how your week actually runs. I ask the awkward questions: who types what, where it waits, what only you know.", ui: <MiniFind /> },
            { n: "02", t: "I put a number on each", d: "Every leak gets a cost per month, so you can see which one actually matters and which one just annoys you.", ui: <MiniPrice /> },
            { n: "03", t: "You fix it, or don't", d: "The page lands in your inbox within 24 hours: the fix for each leak and how long it takes. Yours whatever you decide.", ui: <MiniFix /> },
          ].map((f, i) => (
            <motion.div key={f.n} {...reveal(i * 0.07)} className="card lift overflow-hidden">
              <div className="p-4" style={{ background: CREAM }}><div className="flex min-h-[212px] flex-col justify-center rounded-[16px] p-4" style={{ background: "rgba(255,255,255,0.55)" }}>{f.ui}</div></div>
              <div className="p-6"><div style={{ fontFamily: DISPLAY, color: ORANGE }} className="text-[13px] font-bold">{f.n}</div><h3 style={{ fontFamily: DISPLAY }} className="mt-2 text-[20px] font-bold tracking-[-0.02em]">{f.t}</h3><p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{f.d}</p></div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ============================================================ CHAT */}
      <section ref={chatRef} id="audit" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <motion.div {...reveal()} className="mx-auto max-w-[640px] text-center"><Eyebrow>Takes about a minute</Eyebrow><h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">Tell me three things. I'll tell you where to look first.</h2></motion.div>
        <div className="mx-auto mt-12 max-w-[760px] overflow-hidden rounded-[26px]" style={{ background: CREAM, boxShadow: `0 1px 2px rgba(20,18,16,.04), 0 40px 80px -40px rgba(20,18,16,.25), 0 0 0 1px ${LINE}` }}>
          <div className="flex items-center justify-between border-b bg-white/70 px-5 py-3.5 backdrop-blur" style={{ borderColor: LINE }}>
            <div className="flex items-center gap-3"><Avatar name="Zia Hussain" src={ZIA} size={36} /><div><div className="text-[14px] font-semibold leading-tight">Zia Hussain</div><div className="flex items-center gap-1.5 text-[12px]" style={{ color: STONE }}><span className="dot relative block h-1.5 w-1.5 rounded-full" style={{ background: GREEN }} />Reads every one of these himself</div></div></div>
            <div className="text-[12px] font-medium" style={{ color: MUTE }}>{step < 3 ? `${step + 1} of 3` : step === 3 ? "Last step" : "Booked"}</div>
          </div>
          <div className="space-y-4 p-5 sm:p-7">
            {Q.map((q, qi) => (
              <React.Fragment key={q.key}>
                {step >= qi && !(typing && step === qi - 1) && <ZiaMsg reduceMotion={reduceMotion}>{q.ask}</ZiaMsg>}
                {step === qi && !typing && (
                  <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.15, ease: EASE }} className="grid gap-2.5 pl-0 sm:grid-cols-2 sm:pl-10">
                    {q.opts.map((o) => <button key={o.id} type="button" onClick={() => pick(q.key, o.id, qi + 1)} className="tile flex items-center gap-3 rounded-[14px] bg-white p-3.5 text-left" style={{ boxShadow: `inset 0 0 0 1px rgba(20,18,16,0.12)` }}><span className="grid h-9 w-9 flex-none place-items-center rounded-[10px]" style={{ background: CREAM, color: ORANGE }}>{o.icon}</span><span className="min-w-0"><span className="block text-[14px] font-semibold leading-tight">{o.label}</span>{o.sub && <span className="block text-[12px]" style={{ color: STONE }}>{o.sub}</span>}</span></button>)}
                  </motion.div>
                )}
                {answers[q.key] && (step > qi || (typing && step === qi)) && <YouMsg reduceMotion={reduceMotion}>{q.opts.find((o) => o.id === answers[q.key])?.label}</YouMsg>}
              </React.Fragment>
            ))}
            {step >= 3 && verdict && (
              <ZiaMsg reduceMotion={reduceMotion}>
                <span className="font-semibold">Got it. My first read: look at {verdict.leak}</span> — {verdict.why}. At {team?.label.toLowerCase()}, that's typically <span className="font-semibold">{team?.hours} hours a month</span>. The full page puts a number on it and finds the other two.
                {step === 3 && phase !== "booked" && <div className="mt-2" style={{ color: STONE }}>Where should I send it?</div>}
              </ZiaMsg>
            )}
            {step === 3 && phase !== "booked" && (
              <motion.form onSubmit={submit} noValidate initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.15, ease: EASE }} className="rounded-[18px] bg-white p-4 sm:ml-10 sm:p-5" style={{ boxShadow: `0 0 0 1px ${LINE}` }}>
                <div className="absolute -left-[9999px] top-0" aria-hidden="true"><label htmlFor="audit_company_confirm">Leave this field empty</label><input id="audit_company_confirm" name="company_confirm" type="text" tabIndex={-1} autoComplete="off" value={contact.company_confirm} onChange={(e) => setContact((c) => ({ ...c, company_confirm: e.target.value }))} /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input id="audit_name" className={input} style={inputStyle(touched && missing.includes("name"))} placeholder="Your name" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} autoComplete="name" aria-label="Your name" />
                  <input id="audit_email" type="email" inputMode="email" className={input} style={inputStyle(touched && missing.includes("email"))} placeholder="you@company.com" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} autoComplete="email" aria-label="Email" />
                </div>
                {touched && missing.length > 0 && <p role="alert" className="mt-3 text-[13px] font-medium" style={{ color: ORANGE }}>{missing.includes("email") && contact.email ? "That email doesn't look right." : "I need a name and an email to send the page to."}</p>}
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Cta type="submit" size="lg" disabled={phase === "submitting"} className="w-full sm:w-auto">{phase === "submitting" ? "One second…" : "Send it, and pick a time"}</Cta>
                  <span className="text-[12px]" style={{ color: MUTE }}>Used to prepare your audit. Nothing else, ever.</span>
                </div>
              </motion.form>
            )}
            {phase === "booked" && (
              <>
                <YouMsg reduceMotion={reduceMotion}>{contact.name.trim()} · {contact.email.trim()}</YouMsg>
                {step >= 4 && (
                  <>
                    <ZiaMsg reduceMotion={reduceMotion}>Thanks, {contact.name.trim().split(" ")[0]}. Last step: pick a time that suits you. Thirty minutes, on video, in your timezone.</ZiaMsg>
                    <div className="overflow-hidden rounded-[18px] bg-white sm:ml-10" style={{ boxShadow: `0 0 0 1px ${LINE}` }}>
                      <div className="calendly-inline-widget" data-url={calendlyUrl} style={{ minWidth: "320px", height: "660px" }} />
                      <div className="px-4 pb-4 text-center text-[12.5px]" style={{ color: MUTE }}>Calendar not loading? <a href={calendlyUrl} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4" style={{ color: INK }}>Open it in a new tab</a>.</div>
                    </div>
                  </>
                )}
              </>
            )}
            {typing && <Typing />}
            <div ref={endRef} />
          </div>
        </div>
      </section>

      {/* =========================================================== FILMS */}
      <section id="proof" className="mx-auto max-w-[1120px] scroll-mt-20 px-6 pt-24 sm:pt-32">
        <motion.div {...reveal()} className="mx-auto max-w-[640px] text-center"><Eyebrow>Owners who did this first</Eyebrow><h2 style={{ fontFamily: DISPLAY }} className="mt-5 text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">Don't take my word for it.</h2></motion.div>
        <div className="mx-auto mt-12 grid max-w-[960px] gap-5 sm:grid-cols-3">
          <motion.div {...reveal()}><Film id="josh" label="Owner, Fast Track · US" quote="It took them three weeks, after I'd tried for two years." /></motion.div>
          <motion.div {...reveal(0.06)}><Film id="reema" label="Repeat client · funnel and quiz system" quote="This is the first time it was built right." /></motion.div>
          <motion.div {...reveal(0.12)}><Film id="krystof" label="Payments client · off-session payments" quote="What they built is earning us more per customer." /></motion.div>
        </div>
        <motion.div {...reveal()} className="mx-auto mt-14 grid max-w-[880px] grid-cols-2 gap-6 sm:grid-cols-4">
          {[[PROOF.projects, "projects shipped"], [PROOF.clients, "owners helped"], [PROOF.countries, "countries"], [PROOF.reviews, "five-star reviews"]].map(([n, l]) => <div key={l} className="text-center"><div style={{ fontFamily: DISPLAY }} className="text-[40px] font-bold leading-none tracking-[-0.04em] sm:text-[48px]">{n}</div><div className="mt-2 text-[13.5px]" style={{ color: STONE }}>{l}</div></div>)}
        </motion.div>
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
        <div className="on-dark relative overflow-hidden rounded-[28px] px-6 py-16 text-center sm:py-24" style={{ background: "linear-gradient(160deg,#F2693B 0%,#D94E20 100%)", color: "#fff" }}>
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(255,255,255,0.22), transparent)" }} />
          <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(20,18,16,0.25), transparent)" }} />
          <motion.div {...reveal()} className="relative">
            <div className="mx-auto mb-6 flex w-fit items-center gap-3 rounded-full py-1.5 pl-1.5 pr-4" style={{ background: "rgba(255,255,255,0.16)" }}><Avatar name="Zia Hussain" src={ZIA} size={30} /><span className="text-[13px] font-medium">Zia Hussain · Zumetrix Labs</span></div>
            <h2 style={{ fontFamily: DISPLAY }} className="mx-auto max-w-[18ch] text-[34px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[52px]">Stop being the system. Find out where it's costing you.</h2>
            <p className="mx-auto mt-5 max-w-[40ch] text-[16px] leading-[1.55]" style={{ color: "rgba(255,255,255,0.85)" }}>Thirty minutes, three leaks, in writing. Free, and the page is yours whatever you decide.</p>
            <div className="mt-8 flex justify-center"><Cta size="lg" kind="white" onClick={() => scrollTo("final")}>Show me where it leaks</Cta></div>
          </motion.div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1120px] flex-col gap-3 px-6 pb-10 text-[12.5px] sm:flex-row sm:items-center sm:justify-between" style={{ color: MUTE }}>
        <div className="flex items-center gap-2"><Mark size={22} color={STONE} /><span>© {new Date().getFullYear()} Zia Hussain · Zumetrix Labs · Karachi, working worldwide</span></div>
        <div className="flex gap-5"><span>hello@zumetrix.com</span><a href="/privacy-policy" className="underline underline-offset-4">Privacy</a></div>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-[max(12px,env(safe-area-inset-bottom))] transition-all duration-300 lg:hidden" style={{ opacity: stickyHidden ? 0 : 1, transform: stickyHidden ? "translateY(12px)" : "none", pointerEvents: stickyHidden ? "none" : "auto" }} aria-hidden={stickyHidden}>
        <Cta size="lg" className="w-full max-w-[420px] justify-between" onClick={() => scrollTo("sticky")} tabIndex={stickyHidden ? -1 : 0}>Show me where it leaks</Cta>
      </div>

      {phase === "failed" && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-6" role="dialog" aria-modal="true" aria-labelledby="audit-fail-title">
          <div className="w-full max-w-[420px] rounded-[20px] bg-white p-7">
            <h3 id="audit-fail-title" style={{ fontFamily: DISPLAY }} className="text-[22px] font-bold tracking-[-0.02em]">That didn't send.</h3>
            <p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{error} Your answers are still here. Try once more, or email <span className="font-semibold" style={{ color: INK }}>hello@zumetrix.com</span>.</p>
            <div className="mt-6"><Cta kind="ink" arrow={false} onClick={() => setPhase("chat")}>Try again</Cta></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditPage;
