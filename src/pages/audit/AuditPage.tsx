import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight, Check, ChevronDown, Pause, Play, Star, Volume2, VolumeX } from "lucide-react";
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
 * The person tapped "Get my free audit: where you lose money" on their phone,
 * inside Instagram. They don't know Zia yet. The page has one job: get them
 * to a booked 30-minute call. The order is the argument:
 *
 *   1. Zia, on video (the medium they just came from), says what this is.
 *   2. "Is this you?" — they recognise themselves in one line.
 *   3. One real result with a face and numbers (Josh), not nine cards.
 *   4. The audit itself, shown: a real one-pager, details changed.
 *   5. A 60-second check that answers back BEFORE asking for anything,
 *      then a two-field ask, then Calendly on the same card.
 *   6. Why it's free, who Zia is. Reviews. FAQ. The ask once more.
 *
 * Own shell (no site nav/footer/copper). Zia's brand book: cream, ink, ONE
 * Signal Orange highlight per section, Funnel Display / Funnel Sans, white
 * cards, his cut-out on the cream. Noindex by design — everyone here came
 * from Zia, so the numbers mean something.
 */

// ---------- brand tokens (scoped) ----------
const CREAM = "#F6F3EE";
const PAPER = "#FFFFFF";
const INK = "#141210";
const ORANGE = "#EC5B2B";
const STONE = "#6C655C";
const LINE = "rgba(20,18,16,0.09)";
const GREEN = "#2FB36B";
const DISPLAY = '"Funnel Display", ui-sans-serif, system-ui, -apple-system, sans-serif';
const SANS = '"Funnel Sans", ui-sans-serif, system-ui, -apple-system, sans-serif';

// Claims. "countries" must be counted from real order history before it
// goes public; the bio and this page say the same number.
const PROOF = { countries: "20+", reviews: "80+", upwork: "5.0", projects: "60+", clients: "50+" };

// Zia's 40-second vertical: drop the file at this path and the hero swaps
// from the portrait to the film automatically. Until then, the portrait.
const HERO_VIDEO = { src: "/videos/zia-audit-intro.mp4", poster: "/images/video-posters/zia-audit-intro.jpg", captions: "/captions/zia-audit-intro.vtt" };

const ZIA_CALENDLY_URL: string =
  (import.meta.env.VITE_ZIA_CALENDLY_URL as string | undefined) || WEBSITE_CALENDLY_URL;

// ---------- the 60-second check ----------
const RUNS_ON = [
  { id: "chat-sheets", label: "WhatsApp and spreadsheets" },
  { id: "tools", label: "Off-the-shelf tools that don't talk to each other" },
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
    why: "The same job gets typed into two or three places, and the handoff between people is where it stalls. This is the most common leak I see, and usually the cheapest to close.",
  },
  stuck: {
    leak: "Software nobody trusts",
    why: "When a tool is half-finished or half-adopted, people quietly rebuild the process around it in spreadsheets. You pay for the tool and for the workaround.",
  },
  none: {
    leak: "The business lives in one person's head",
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
  {
    q: "Is it really free?",
    a: "Yes. Thirty minutes, no invoice, no obligation. Some of these calls turn into work for Zumetrix. Most leave with the page and remember who gave it to them. That's the deal.",
  },
  {
    q: "Who's on the call?",
    a: "Me. Not a sales rep, not a junior. If your biggest leak sits deep in automation, my co-founder Omer joins, because he builds that side.",
  },
  {
    q: "We don't have any software yet. Is this still for us?",
    a: "Especially for you. Most of the businesses I audit run on WhatsApp, spreadsheets and one person's memory. We find where that breaks first and whether software is even the right fix. Sometimes it isn't.",
  },
  {
    q: "What happens after?",
    a: "Within 24 hours you get the one-pager. If one of the leaks is worth fixing, I'll tell you what it takes: a fixed-scope sprint, a longer build, or nothing. No follow-up sequence. No chasing.",
  },
  {
    q: "What do you need from me?",
    a: "Thirty minutes and honesty about how things really run, not how they're supposed to. Screens and numbers help. They're not required.",
  },
];

type Phase = "check" | "verdict" | "submitting" | "booked" | "failed";

interface Answers {
  runsOn: string;
  leak: string;
  team: string;
}

const SAMPLE_AUDIT = {
  title: "Where you lose money",
  client: "Commercial cleaning company · 14 staff · UK",
  note: "Worked example of the page you receive. The business is a composite and the figures are typical, not a specific client's.",
  leaks: [
    {
      n: "01",
      name: "Every job is typed in three places",
      cost: "~$1,100 / month",
      detail: "Intake on WhatsApp, re-typed into the schedule, re-typed again for the invoice. 26 hours a month of an office manager's time, plus the errors.",
      fix: "One intake form that feeds scheduling and invoicing. About two weeks.",
    },
    {
      n: "02",
      name: "Invoices go out on Fridays, late",
      cost: "~$2,400 / month in cash delay",
      detail: "One person batches them weekly. Average invoice goes out 6 days after the job, paid 31 days after that.",
      fix: "Invoice generated when the job is marked done. Three days of work.",
    },
    {
      n: "03",
      name: "The owner answers every 'where's my team' call",
      cost: "~9 hours / month",
      detail: "Clients call because they can't see arrival times. The owner is the dashboard.",
      fix: "Automated 'on the way' message from the schedule. One day.",
    },
  ],
};

// ---------- small pieces ----------
const Eyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontFamily: SANS, color: ORANGE }} className="text-[11px] font-bold uppercase tracking-[0.16em]">
    {children}
  </div>
);

const Hl: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ background: ORANGE, color: "#fff" }} className="hl rounded-[0.16em] px-[0.18em] leading-[1.08]">
    {children}
  </span>
);

const Stars: React.FC = () => (
  <div className="flex gap-[3px]" aria-label="5 stars" style={{ color: ORANGE }}>
    {[0, 1, 2, 3, 4].map((i) => (
      <Star key={i} size={12} className="fill-current" strokeWidth={0} />
    ))}
  </div>
);

const Pill: React.FC<{ label: string; onClick: () => void; icon?: "down" | "right"; innerRef?: React.Ref<HTMLButtonElement>; tabIndex?: number }> = ({
  label,
  onClick,
  icon = "down",
  innerRef,
  tabIndex,
}) => (
  <button
    ref={innerRef}
    type="button"
    onClick={onClick}
    tabIndex={tabIndex}
    className="pill-btn inline-flex items-center gap-3 whitespace-nowrap rounded-full border bg-white py-2 pl-5 pr-2 text-[15px] font-semibold shadow-[0_12px_28px_-16px_rgba(20,18,16,0.4)]"
    style={{ borderColor: LINE, color: INK }}
  >
    <span className="dot relative block h-2 w-2 rounded-full" style={{ background: GREEN }} />
    {label}
    <span className="ink-btn grid h-9 w-9 place-items-center rounded-full text-white transition-colors" style={{ background: INK }}>
      {icon === "down" ? <ArrowDown size={15} strokeWidth={2.5} /> : <ArrowRight size={15} strokeWidth={2.5} />}
    </span>
  </button>
);

// Josh's clip: native video, poster, a play state that reads in the brand.
// Captions come from the real VTT so the words are his, not ours.
const ProofFilm: React.FC = () => {
  const film = TESTIMONIAL_FILMS.josh;
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => {
        setPlaying(true);
        trackEvent("audit_proof_play");
      }).catch(() => undefined);
    } else {
      v.pause();
      setPlaying(false);
    }
  };
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-black" style={{ aspectRatio: "16 / 9" }}>
      <video
        ref={ref}
        poster={film.poster}
        preload="metadata"
        playsInline
        muted={muted}
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        className="absolute inset-0 h-full w-full object-cover"
        crossOrigin="anonymous"
      >
        <source src={film.src} type="video/mp4" />
        <track kind="captions" srcLang="en" label="English" src={film.captionsSrc} default />
      </video>
      {!playing && (
        <button
          type="button"
          onClick={toggle}
          aria-label="Play Josh's film"
          className="absolute inset-0 grid place-items-center"
        >
          <span className="pill-btn inline-flex items-center gap-3 rounded-full bg-white py-2 pl-5 pr-2 text-[15px] font-semibold shadow-[0_18px_40px_-16px_rgba(0,0,0,0.6)]" style={{ color: INK }}>
            Watch Josh, 1:26
            <span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: ORANGE }}>
              <Play size={14} className="ml-0.5 fill-current" strokeWidth={0} />
            </span>
          </span>
        </button>
      )}
      {playing && (
        <div className="absolute bottom-3 left-3 flex gap-2">
          <button type="button" onClick={toggle} aria-label="Pause" className="grid h-10 w-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur">
            <Pause size={16} className="fill-current" />
          </button>
          <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className="grid h-10 w-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur">
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      )}
    </div>
  );
};

// Hero media: Zia's own vertical film when the file exists, his portrait
// until then. The check is a HEAD request once; no 404 ever reaches a user.
const HeroMedia: React.FC = () => {
  const [hasVideo, setHasVideo] = useState<boolean | null>(null);
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(HERO_VIDEO.src, { method: "HEAD" })
      .then((r) => alive && setHasVideo(r.ok && (r.headers.get("content-type") || "").startsWith("video")))
      .catch(() => alive && setHasVideo(false));
    return () => {
      alive = false;
    };
  }, []);
  if (hasVideo) {
    return (
      <div className="relative mx-auto w-[min(100%,340px)] overflow-hidden rounded-[26px] bg-black shadow-[0_40px_80px_-40px_rgba(20,18,16,0.5)]" style={{ aspectRatio: "9 / 16" }}>
        <video
          ref={ref}
          src={HERO_VIDEO.src}
          poster={HERO_VIDEO.poster}
          autoPlay
          muted={muted}
          loop
          playsInline
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="absolute inset-0 h-full w-full object-cover"
          crossOrigin="anonymous"
        >
          <track kind="captions" srcLang="en" label="English" src={HERO_VIDEO.captions} default />
        </video>
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setMuted((m) => !m);
              if (muted) trackEvent("audit_hero_unmute");
            }}
            className="pill-btn inline-flex items-center gap-2 rounded-full bg-white/95 py-2 pl-3.5 pr-2 text-[13px] font-semibold"
            style={{ color: INK }}
          >
            {muted ? "Tap for sound" : "Sound on"}
            <span className="grid h-7 w-7 place-items-center rounded-full text-white" style={{ background: muted ? ORANGE : INK }}>
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </span>
          </button>
          <button
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            onClick={() => (ref.current?.paused ? ref.current.play() : ref.current?.pause())}
            className="grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur"
          >
            {playing ? <Pause size={14} className="fill-current" /> : <Play size={14} className="ml-0.5 fill-current" />}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="relative">
      <picture>
        <source srcSet="/profile_images/zia-cutout.webp" media="(min-width: 640px)" />
        <img
          src="/profile_images/zia-cutout-sm.webp"
          alt="Zia Hussain"
          width={900}
          height={809}
          fetchpriority="high"
          decoding="async"
          className="mx-auto block w-[72%] max-w-[380px] lg:w-full lg:max-w-[440px]"
          style={{
            filter: "drop-shadow(0 26px 30px rgba(20,18,16,0.22))",
            WebkitMaskImage: "linear-gradient(to bottom, #000 70%, transparent 98%)",
            maskImage: "linear-gradient(to bottom, #000 70%, transparent 98%)",
          }}
        />
      </picture>
    </div>
  );
};

const AuditPage: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const checkRef = useRef<HTMLDivElement>(null);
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
  const startedRef = useRef(false);

  useEffect(() => {
    trackEvent("audit_view", { source: getFirstTouch().utmSource || "direct" });
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ios: IntersectionObserver[] = [];
    if (checkRef.current) {
      const io = new IntersectionObserver(([e]) => setCheckInView(e.isIntersecting), { threshold: 0.12 });
      io.observe(checkRef.current);
      ios.push(io);
    }
    if (heroCtaRef.current) {
      const io = new IntersectionObserver(([e]) => setHeroCtaInView(e.isIntersecting), { threshold: 0.5 });
      io.observe(heroCtaRef.current);
      ios.push(io);
    }
    return () => ios.forEach((io) => io.disconnect());
  }, []);

  const scrollTo = (el: HTMLElement | null, from: string) => {
    trackEvent("audit_cta_click", { from });
    el?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  const answer = useCallback((key: keyof Answers, value: string) => {
    if (!startedRef.current) {
      startedRef.current = true;
      trackEvent("audit_check_start");
    }
    setAnswers((a) => ({ ...a, [key]: value }));
  }, []);

  const complete = answers.runsOn && answers.leak && answers.team;
  const verdict = answers.leak ? VERDICT[answers.leak] : null;
  const hours = TEAM.find((t) => t.id === answers.team)?.hours;

  // Three taps done → the page answers back, then asks.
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
      `Verdict shown: ${verdict?.leak} (${hours} h/month)`,
    ]
      .filter(Boolean)
      .join("\n");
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
        audit: { ...answers, business: contact.business.trim(), verdict: verdict?.leak, hours },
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
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(t);
    };
  }, [phase, reduceMotion]);

  const reviews = useMemo(() => [...TESTIMONIALS.filter((t) => t.featured), ...TESTIMONIALS.filter((t) => !t.featured)], []);
  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 6);

  const stickyHidden = checkInView || heroCtaInView || phase === "booked";

  const reveal = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  const field = "w-full rounded-[14px] border bg-white px-4 py-3.5 text-[15px] leading-snug outline-none transition-colors duration-150 placeholder:text-[#9A9289] focus:border-[#141210]";
  const fieldStyle = (bad: boolean): React.CSSProperties => ({ fontFamily: SANS, color: INK, borderColor: bad ? ORANGE : LINE });

  const Choice: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode }> = ({ on, onClick, children }) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className="chip flex w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-3.5 text-left text-[14.5px] font-medium leading-snug"
      style={{
        borderColor: on ? ORANGE : LINE,
        background: on ? "rgba(236,91,43,0.06)" : PAPER,
        color: INK,
        boxShadow: on ? "0 0 0 2px rgba(236,91,43,0.18)" : "none",
      }}
    >
      {children}
      <span className="grid h-5 w-5 flex-none place-items-center rounded-full border" style={{ borderColor: on ? ORANGE : "rgba(20,18,16,0.25)", background: on ? ORANGE : "transparent", color: "#fff" }}>
        {on && <Check size={12} strokeWidth={3} />}
      </span>
    </button>
  );

  return (
    <div
      className="zia-audit min-h-screen"
      style={{
        background: CREAM,
        color: INK,
        fontFamily: SANS,
        backgroundImage: "radial-gradient(rgba(20,18,16,0.07) 0.8px, transparent 0.9px)",
        backgroundSize: "18px 18px",
      }}
    >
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
        <meta name="theme-color" content={CREAM} />
        <style>{`
          .zia-audit ::selection { background: ${ORANGE}; color: #fff; }
          .zia-audit h1, .zia-audit h2, .zia-audit h3 { color: ${INK} !important; cursor: auto; scroll-margin-top: 24px; }
          .zia-audit .hl { -webkit-box-decoration-break: clone; box-decoration-break: clone; }
          .zia-audit .glow { position: fixed; right: -12vw; bottom: -22vh; width: 64vw; height: 64vh; pointer-events: none; z-index: 0; background: radial-gradient(closest-side, rgba(236,91,43,.14), transparent 70%); }
          .zia-audit .pill-btn { transition: transform .18s cubic-bezier(.22,1,.36,1), box-shadow .25s ease, background-color .18s ease; }
          .zia-audit .pill-btn:hover { transform: translateY(-1px); box-shadow: 0 18px 36px -16px rgba(20,18,16,.45); }
          .zia-audit .pill-btn:active { transform: translateY(0); }
          .zia-audit .ink-btn:hover { background: #000; }
          .zia-audit .chip { transition: border-color .15s ease, background-color .15s ease, color .15s ease, box-shadow .15s ease; }
          .zia-audit .chip:hover { border-color: rgba(20,18,16,.35); }
          .zia-audit video::cue { background: rgba(0,0,0,.55); color: #fff; font-family: ${SANS}; font-size: 15px; }
          .zia-audit .paper { background: #fff; box-shadow: 0 1px 0 rgba(20,18,16,.03), 0 30px 60px -40px rgba(20,18,16,.35); }
          @media (prefers-reduced-motion: no-preference) {
            .zia-audit .dot::after { content: ""; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid rgba(47,179,107,.35); animation: zia-pulse 2s ease-out infinite; }
            @keyframes zia-pulse { 0% { transform: scale(.7); opacity: 1 } 100% { transform: scale(1.6); opacity: 0 } }
          }
        `}</style>
      </Helmet>

      <div className="glow" aria-hidden="true" />

      {/* ============================================ 1 · HERO ==== */}
      <header className="relative z-10 overflow-hidden">
        <div className="mx-auto max-w-[1180px] px-6 pt-8 sm:px-10 lg:px-12 lg:pt-12">
          <div className="flex items-center justify-between">
            <div style={{ fontFamily: DISPLAY }} className="text-[17px] font-bold tracking-[-0.02em]">Zia Hussain</div>
            <div style={{ color: STONE }} className="text-[12px] font-medium">Co-founder, Zumetrix Labs</div>
          </div>

          <div className="mt-10 grid gap-8 lg:mt-16 lg:grid-cols-[1fr_400px] lg:items-center lg:gap-x-14 lg:gap-y-0">
            <div>
              <Eyebrow>Free audit · 30 minutes · No pitch</Eyebrow>
              <h1 style={{ fontFamily: DISPLAY }} className="mt-4 max-w-[13ch] text-[40px] font-bold leading-[0.98] tracking-[-0.035em] sm:text-[56px] lg:text-[68px]">
                Your business is losing money in three places.<br /><span className="sm:whitespace-nowrap"><Hl>I'll show you which.</Hl></span>
              </h1>
            </div>
            <div className="lg:col-start-2 lg:row-span-2">
              <HeroMedia />
            </div>
            <div className="lg:col-start-1">
              <p style={{ color: STONE }} className="max-w-[44ch] text-[17px] leading-[1.55] sm:text-[18px] lg:mt-6">
                For owners who still do by hand what the business should do on its own. Thirty minutes with me, and you leave with the three leaks in writing. No deck, no pitch.
              </p>
              <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <Pill innerRef={heroCtaRef} label="Start the 60-second check" onClick={() => scrollTo(checkRef.current, "hero")} />
                <span style={{ color: STONE }} className="text-[13px]">Three taps. The page answers before it asks for anything.</span>
              </div>
              <ul className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-[13px] font-medium">
                <li className="flex items-center gap-2"><PlatformIcon platform="Upwork" size={14} />{PROOF.upwork} on Upwork</li>
                <li className="flex items-center gap-2"><Stars />{PROOF.reviews} five-star reviews</li>
                <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: ORANGE }} />Owners in {PROOF.countries} countries</li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-10 h-px w-full lg:mt-16" style={{ background: LINE }} />
      </header>

      {/* ====================================== 2 · IS THIS YOU ==== */}
      <section className="relative z-10 mx-auto max-w-[1180px] px-6 py-16 sm:px-10 lg:px-12 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
          <motion.div {...reveal()}>
            <Eyebrow>Is this you?</Eyebrow>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[44px]">
              You'd know it if <Hl>one of these</Hl> is yours.
            </h2>
            <p style={{ color: STONE }} className="mt-4 max-w-[40ch] text-[16px] leading-[1.6]">
              If one line below makes you wince, keep reading. If none do, I'm probably not your guy, and that's fine.
            </p>
          </motion.div>
          <motion.ul {...reveal(0.06)} className="divide-y rounded-[20px] border bg-white" style={{ borderColor: LINE }}>
            {[
              "Someone on your team retypes the same job into two or three places.",
              "You're the only person who knows how the whole thing actually works.",
              "Invoices go out late because one person does them all on Fridays.",
              "You bought software last year. Nobody really uses it.",
              "A client asks \"where's my order\" and someone has to go and look.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-4 px-6 py-5 text-[16px] leading-[1.45]" style={{ borderColor: LINE }}>
                <span className="mt-[3px] grid h-5 w-5 flex-none place-items-center rounded-full" style={{ background: "rgba(236,91,43,0.1)", color: ORANGE }}>
                  <Check size={12} strokeWidth={3} />
                </span>
                {line}
              </li>
            ))}
          </motion.ul>
        </div>
      </section>

      {/* ========================================== 3 · PROOF ==== */}
      <section className="relative z-10 border-t px-6 py-16 sm:px-10 lg:px-12 lg:py-24" style={{ borderColor: LINE }}>
        <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-16">
          <motion.div {...reveal()}>
            <ProofFilm />
          </motion.div>
          <motion.div {...reveal(0.08)}>
            <Eyebrow>One result, not a highlight reel</Eyebrow>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[44px]">
              Two years stuck. <Hl>Live in three weeks.</Hl>
            </h2>
            <p style={{ color: STONE }} className="mt-4 text-[16px] leading-[1.6]">
              Josh runs Fast Track, a racing community app in the US. His previous team spent two years on it and never got it running. We had it live in three weeks. Those are his words, on camera, not a line I wrote.
            </p>
            <p style={{ color: STONE }} className="mt-3 text-[14px] leading-[1.6]">
              Not every rescue takes three weeks. Time elapsed isn't a diagnosis. That's what the audit is for.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ================================= 4 · THE AUDIT ITSELF ==== */}
      <section className="relative z-10 border-t px-6 py-16 sm:px-10 lg:px-12 lg:py-24" style={{ borderColor: LINE }}>
        <div className="mx-auto max-w-[1180px]">
          <motion.div {...reveal()} className="max-w-[640px]">
            <Eyebrow>What you walk away with</Eyebrow>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[44px]">
              One page. Three leaks. <Hl>A number on each.</Hl>
            </h2>
            <p style={{ color: STONE }} className="mt-4 text-[16px] leading-[1.6]">
              This is the actual thing you get within 24 hours of the call. Here's what one looks like, for the kind of business I talk to most weeks.
            </p>
          </motion.div>

          <motion.div {...reveal(0.08)} className="paper mx-auto mt-10 max-w-[820px] rounded-[22px] border p-6 sm:p-10 lg:mt-14" style={{ borderColor: LINE }}>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-5" style={{ borderColor: LINE }}>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ORANGE }}>Audit · {SAMPLE_AUDIT.title}</div>
                <div className="mt-1 text-[14px] font-semibold">{SAMPLE_AUDIT.client}</div>
              </div>
              <div className="text-[12px]" style={{ color: STONE }}>Prepared by Zia Hussain · Zumetrix Labs</div>
            </div>
            <ol className="mt-2 divide-y" style={{ borderColor: LINE }}>
              {SAMPLE_AUDIT.leaks.map((l) => (
                <li key={l.n} className="grid gap-3 py-6 sm:grid-cols-[48px_1fr_auto] sm:gap-6" style={{ borderColor: LINE }}>
                  <div style={{ fontFamily: DISPLAY, color: ORANGE }} className="text-[14px] font-bold">{l.n}</div>
                  <div className="min-w-0">
                    <h3 style={{ fontFamily: DISPLAY }} className="text-[20px] font-bold leading-[1.1] tracking-[-0.02em]">{l.name}</h3>
                    <p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{l.detail}</p>
                    <p className="mt-2 text-[14.5px] leading-[1.6]"><span className="font-semibold">Fix:</span> <span style={{ color: STONE }}>{l.fix}</span></p>
                  </div>
                  <div className="sm:text-right">
                    <div className="text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: STONE }}>Costing you</div>
                    <div style={{ fontFamily: DISPLAY }} className="mt-1 text-[18px] font-bold tracking-[-0.02em] sm:whitespace-nowrap">{l.cost}</div>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-2 border-t pt-4 text-[12px]" style={{ borderColor: LINE, color: STONE }}>{SAMPLE_AUDIT.note}</div>
          </motion.div>
        </div>
      </section>

      {/* ============================= 5 · THE 60-SECOND CHECK ==== */}
      <section ref={checkRef} id="check" className="relative z-10 scroll-mt-6 border-t px-6 py-16 sm:px-10 lg:px-12 lg:py-24" style={{ borderColor: LINE }}>
        <div className="mx-auto max-w-[760px]">
          <motion.div {...reveal()} className="text-center">
            <Eyebrow>The 60-second check</Eyebrow>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[44px]">
              Three taps. <Hl>I'll tell you</Hl> where to look first.
            </h2>
            <p style={{ color: STONE }} className="mx-auto mt-4 max-w-[46ch] text-[16px] leading-[1.6]">
              No email needed for this part. Answer honestly and the page answers back.
            </p>
          </motion.div>

          <div className="paper mt-10 overflow-hidden rounded-[24px] border" style={{ borderColor: LINE }}>
            <div className="p-6 sm:p-9">
              <div className="flex flex-col gap-8">
                <div>
                  <div className="flex items-baseline justify-between gap-4"><span className="text-[15px] font-semibold">What does the business run on today?</span><span className="whitespace-nowrap text-[12px] font-semibold" style={{ color: answers.runsOn ? GREEN : STONE }}>{answers.runsOn ? "Done" : "1 of 3"}</span></div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {RUNS_ON.map((o) => <Choice key={o.id} on={answers.runsOn === o.id} onClick={() => answer("runsOn", o.id)}>{o.label}</Choice>)}
                  </div>
                </div>
                <div>
                  <div className="flex items-baseline justify-between"><span className="text-[15px] font-semibold">Where does it leak right now?</span><span className="whitespace-nowrap text-[12px] font-semibold" style={{ color: answers.leak ? GREEN : STONE }}>{answers.leak ? "Done" : "2 of 3"}</span></div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {LEAKS.map((o) => <Choice key={o.id} on={answers.leak === o.id} onClick={() => answer("leak", o.id)}>{o.label}</Choice>)}
                  </div>
                </div>
                <div>
                  <div className="flex items-baseline justify-between"><span className="text-[15px] font-semibold">How many people?</span><span className="whitespace-nowrap text-[12px] font-semibold" style={{ color: answers.team ? GREEN : STONE }}>{answers.team ? "Done" : "3 of 3"}</span></div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {TEAM.map((o) => {
                      const on = answers.team === o.id;
                      return (
                        <button key={o.id} type="button" onClick={() => answer("team", o.id)} aria-pressed={on} className="chip rounded-full border px-4 py-2.5 text-[14px] font-medium" style={{ borderColor: on ? INK : LINE, background: on ? INK : PAPER, color: on ? "#fff" : INK }}>
                          {o.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* The answer, then the ask, then the calendar — one card, no page change. */}
            <div ref={resultRef} className="scroll-mt-6">
              <AnimatePresence initial={false}>
                {phase !== "check" && verdict && (
                  <motion.div
                    key="verdict"
                    initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="border-t"
                    style={{ borderColor: LINE, background: "rgba(236,91,43,0.04)" }}
                  >
                    <div className="p-6 sm:p-9">
                      <div className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ORANGE }}>My read, from three taps</div>
                      <h3 style={{ fontFamily: DISPLAY }} className="mt-2 text-[26px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[32px]">
                        Look first at: <Hl>{verdict.leak}.</Hl>
                      </h3>
                      <p className="mt-3 text-[15.5px] leading-[1.6]" style={{ color: STONE }}>{verdict.why}</p>
                      <p className="mt-3 text-[15.5px] leading-[1.6]">
                        At {TEAM.find((t) => t.id === answers.team)?.label.toLowerCase()}, this kind of leak typically costs <span className="font-semibold">{hours} hours a month</span>. The full audit puts a number on it and finds the other two.
                      </p>
                    </div>

                    {phase !== "booked" ? (
                      <form onSubmit={submit} noValidate className="border-t bg-white p-6 sm:p-9" style={{ borderColor: LINE }}>
                        <div className="absolute -left-[9999px] top-0" aria-hidden="true">
                          <label htmlFor="audit_company_confirm">Leave this field empty</label>
                          <input id="audit_company_confirm" name="company_confirm" type="text" tabIndex={-1} autoComplete="off" value={contact.company_confirm} onChange={(e) => setContact((c) => ({ ...c, company_confirm: e.target.value }))} />
                        </div>
                        <div className="text-[15px] font-semibold">Want the full three-leak audit? Tell me where to send it, then pick a time.</div>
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
                          <button type="submit" disabled={phase === "submitting"} className="ink-btn pill-btn inline-flex items-center gap-3 rounded-full py-3.5 pl-6 pr-4 text-[15px] font-semibold text-white disabled:cursor-wait disabled:opacity-80" style={{ background: INK }}>
                            {phase === "submitting" ? (<><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />One second…</>) : (<>Pick a time for the call<ArrowRight size={16} strokeWidth={2.5} /></>)}
                          </button>
                          <span style={{ color: STONE }} className="text-[12.5px]">Used to prepare and confirm your audit. Nothing else, ever.</span>
                        </div>
                      </form>
                    ) : (
                      <div className="border-t bg-white" style={{ borderColor: LINE }}>
                        <div className="p-6 pb-3 sm:p-9 sm:pb-4">
                          <div className="flex items-center gap-2" style={{ color: GREEN }}>
                            <span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ background: GREEN }}><Check size={12} strokeWidth={3} /></span>
                            <span className="text-[13px] font-semibold">Got it, {contact.name.trim().split(" ")[0]}. Last step.</span>
                          </div>
                          <h3 style={{ fontFamily: DISPLAY }} className="mt-3 text-[26px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[32px]">Pick a time that <Hl>suits you.</Hl></h3>
                          <p style={{ color: STONE }} className="mt-2 text-[15px] leading-[1.55]">Thirty minutes, video. Times in your timezone. The link lands in your inbox the moment you choose.</p>
                        </div>
                        <div className="calendly-inline-widget" data-url={calendlyUrl} style={{ minWidth: "320px", height: "700px" }} />
                        <div className="px-6 pb-6 text-center text-[12.5px] sm:px-9" style={{ color: STONE }}>
                          Calendar not loading? <a href={calendlyUrl} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4" style={{ color: INK }}>Open it in a new tab</a> or email <span className="font-semibold" style={{ color: INK }}>hello@zumetrix.com</span>.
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

      {/* ======================================= 6 · WHY FREE ==== */}
      <section className="relative z-10 border-t px-6 py-16 sm:px-10 lg:px-12 lg:py-24" style={{ borderColor: LINE }}>
        <div className="mx-auto grid max-w-[1180px] items-center gap-10 lg:grid-cols-[auto_1fr] lg:gap-16">
          <motion.div {...reveal()} className="mx-auto w-[200px] lg:w-[260px]">
            <img src="/profile_images/zia-cutout-sm.webp" alt="" width={480} height={431} loading="lazy" decoding="async" className="w-full" style={{ filter: "drop-shadow(0 20px 24px rgba(20,18,16,0.2))", WebkitMaskImage: "linear-gradient(to bottom, #000 80%, transparent 100%)", maskImage: "linear-gradient(to bottom, #000 80%, transparent 100%)" }} />
          </motion.div>
          <motion.div {...reveal(0.06)}>
            <Eyebrow>Why it's free, and who I am</Eyebrow>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 max-w-[22ch] text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[40px]">
              Some of these calls turn into work. <Hl>That's the deal.</Hl>
            </h2>
            <p style={{ color: STONE }} className="mt-4 max-w-[58ch] text-[16px] leading-[1.6]">
              I'm Zia. I co-founded Zumetrix Labs in Karachi in 2025 with my brother Omer. Since then we've shipped {PROOF.projects} projects for {PROOF.clients} clients in {PROOF.countries} countries: a ranch, a racing community, SaaS products and a lot of service businesses that ran on WhatsApp and spreadsheets. The audit is how we meet people. Most of them leave with the page and nothing else, and that's fine. Some come back when the leak gets expensive enough.
            </p>
            <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-[13px] font-medium">
              <li className="flex items-center gap-2"><PlatformIcon platform="Upwork" size={14} />{PROOF.upwork} on Upwork</li>
              <li className="flex items-center gap-2"><PlatformIcon platform="Fiverr" size={14} />Level 2 on Fiverr</li>
              <li className="flex items-center gap-2"><PlatformIcon platform="Trustpilot" size={14} />Trustpilot</li>
              <li className="flex items-center gap-2"><PlatformIcon platform="Clutch" size={14} />Clutch</li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* ======================================== 7 · REVIEWS ==== */}
      <section className="relative z-10 border-t px-6 py-16 sm:px-10 lg:px-12 lg:py-24" style={{ borderColor: LINE }}>
        <div className="mx-auto max-w-[1180px]">
          <motion.div {...reveal()} className="max-w-[640px]">
            <Eyebrow>In their words</Eyebrow>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[44px]">
              {PROOF.reviews} reviews. <Hl>All of them real.</Hl>
            </h2>
            <p style={{ color: STONE }} className="mt-4 text-[16px] leading-[1.6]">Every one is verified on the platform shown. Nothing rewritten, nothing merged.</p>
          </motion.div>
          <div className="mt-10 columns-1 gap-4 md:columns-2 lg:columns-3 lg:mt-14 [&>*]:mb-4">
            {visibleReviews.map((t, i) => (
              <motion.figure key={t.id} {...reveal(Math.min(i, 6) * 0.04)} className="m-0 rounded-[20px] border bg-white p-6" style={{ borderColor: LINE, breakInside: "avoid" }}>
                {t.rating ? <Stars /> : null}
                <blockquote className="m-0 mt-3 text-[15px] leading-[1.6]">“{t.quote}”</blockquote>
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
              <button type="button" onClick={() => { setShowAllReviews(true); trackEvent("audit_reviews_expand"); }} className="chip inline-flex items-center gap-2 rounded-full border bg-white px-5 py-3 text-[14px] font-semibold" style={{ borderColor: LINE, color: INK }}>
                Show all {reviews.length}<ChevronDown size={15} strokeWidth={2.5} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ============================================ 8 · FAQ ==== */}
      <section className="relative z-10 border-t px-6 py-16 sm:px-10 lg:px-12 lg:py-24" style={{ borderColor: LINE }}>
        <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <motion.div {...reveal()}>
            <Eyebrow>Before you book</Eyebrow>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[40px]">The questions people ask <Hl>first.</Hl></h2>
            <div className="mt-8"><Pill label="Start the 60-second check" icon="right" onClick={() => scrollTo(checkRef.current, "faq")} /></div>
          </motion.div>
          <motion.div {...reveal(0.06)} className="divide-y rounded-[20px] border bg-white" style={{ borderColor: LINE }}>
            {FAQ.map((item, i) => {
              const open = openFaq === i;
              return (
                <div key={item.q} style={{ borderColor: LINE }}>
                  <button type="button" onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-[16px] font-semibold">
                    {item.q}
                    <span className="grid h-7 w-7 flex-none place-items-center rounded-full border transition-transform duration-200" style={{ borderColor: LINE, transform: open ? "rotate(45deg)" : "none", color: open ? ORANGE : INK }}>
                      <span className="block text-[18px] leading-none" aria-hidden="true">+</span>
                    </span>
                  </button>
                  <div className="grid transition-[grid-template-rows] duration-300 ease-out" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}>
                    <div className="overflow-hidden"><p className="px-6 pb-6 text-[15px] leading-[1.65]" style={{ color: STONE }}>{item.a}</p></div>
                  </div>
                </div>
              );
            })}
          </motion.div>
        </div>
      </section>

      <footer className="relative z-10 border-t px-6 py-8 sm:px-10 lg:px-12" style={{ borderColor: LINE }}>
        <div className="mx-auto flex max-w-[1180px] flex-col gap-3 text-[12.5px] sm:flex-row sm:items-center sm:justify-between" style={{ color: STONE }}>
          <div><span style={{ fontFamily: DISPLAY, color: INK }} className="font-bold">Zia Hussain</span> · Co-founder, Zumetrix Labs · Karachi, working worldwide</div>
          <div className="flex gap-5"><span>hello@zumetrix.com</span><a href="/privacy-policy" className="underline-offset-4 hover:underline">Privacy</a></div>
        </div>
      </footer>

      {/* sticky pill, phones only, only when no other CTA is on screen */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center px-6 pb-[max(16px,env(safe-area-inset-bottom))] transition-all duration-300 lg:hidden" style={{ opacity: stickyHidden ? 0 : 1, transform: stickyHidden ? "translateY(12px)" : "none", pointerEvents: stickyHidden ? "none" : "auto" }} aria-hidden={stickyHidden}>
        <Pill label="Start the 60-second check" onClick={() => scrollTo(checkRef.current, "sticky")} tabIndex={stickyHidden ? -1 : 0} />
      </div>

      {phase === "failed" && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30 p-6" role="dialog" aria-modal="true" aria-labelledby="audit-fail-title">
          <div className="w-full max-w-[420px] rounded-[20px] bg-white p-7">
            <h3 id="audit-fail-title" style={{ fontFamily: DISPLAY }} className="text-[22px] font-bold tracking-[-0.02em]">That didn't send.</h3>
            <p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>{error} Your answers are still here. Try once more, or email me at <span className="font-semibold" style={{ color: INK }}>hello@zumetrix.com</span>.</p>
            <div className="mt-6"><button type="button" onClick={() => setPhase("verdict")} className="ink-btn rounded-full px-5 py-3 text-[14px] font-semibold text-white" style={{ background: INK }}>Try again</button></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditPage;
