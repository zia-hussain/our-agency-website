import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight, Check, ChevronDown, Star, X } from "lucide-react";
import SEO from "../../components/common/SEO";
import PlatformIcon from "../../components/common/PlatformIcon";
import { TESTIMONIALS } from "../../data/testimonials";
import { routeLead } from "../../services/leadRouter";
import { trackEvent } from "../../utils/analytics";
import { getFirstTouch, WEBSITE_CALENDLY_URL } from "../../utils/attribution";

/*
 * /audit — the page behind the link in Zia's Instagram bio.
 *
 * One job: an owner who tapped "Get my free audit: where you lose money"
 * lands here, recognises themself, applies in two minutes and books the
 * 30-minute call without leaving the page. Lives on zumetrix.com (same
 * backend: Airtable, GA4, Resend, Calendly) but in its own shell — no site
 * nav, no footer, no copper. Zia's brand book governs every pixel: cream,
 * ink, ONE Signal Orange highlight per section, Funnel Display for
 * headlines, Funnel Sans for everything else, white pills, his cut-out on
 * the cream with a soft shadow. Deliberately noindex (see vercel.json and
 * the sitemap script): everyone on this page came from Zia, so the numbers
 * mean something.
 *
 * Order, as decided on 3 Dec 2026: hero → how it works → form → reviews → FAQ.
 */

// ---------- brand tokens (scoped; nothing here leaks into the site) ----------
const CREAM = "#F6F3EE";
const PAPER = "#FFFFFF";
const INK = "#141210";
const ORANGE = "#EC5B2B";
const STONE = "#6C655C";
const LINE = "rgba(20,18,16,0.09)";
const DISPLAY = '"Funnel Display", ui-sans-serif, system-ui, -apple-system, sans-serif';
const SANS = '"Funnel Sans", ui-sans-serif, system-ui, -apple-system, sans-serif';

// Claims on this page. "countries" is the one number that has to be counted
// from real order history before the bio and this page both say it.
const PROOF = {
  countries: "20+",
  reviews: "80+",
  upwork: "5.0",
};

const ZIA_CALENDLY_URL: string =
  (import.meta.env.VITE_ZIA_CALENDLY_URL as string | undefined) || WEBSITE_CALENDLY_URL;

const LEAK_OPTIONS = [
  { id: "manual", label: "People doing by hand what software should do" },
  { id: "stuck", label: "We have software, but it's stuck or unreliable" },
  { id: "none", label: "No software yet. Spreadsheets, chats, memory" },
  { id: "unsure", label: "Not sure. That's why I'm here" },
] as const;

const URGENCY_OPTIONS = [
  { id: "month", label: "This month" },
  { id: "quarter", label: "Next quarter" },
  { id: "exploring", label: "Just exploring" },
] as const;

// Where each leak answer sends the lead inside Zumetrix — the same three
// doors the rest of the site uses, so the owner alert and the Airtable row
// read the same as every other lead.
const SITUATION_FOR_LEAK: Record<string, string> = {
  manual: "A workflow runs on people and spreadsheets",
  stuck: "A product exists (live, stuck, or inherited)",
  none: "Nothing is built yet",
  unsure: "Not sure",
};

const FAQ = [
  {
    q: "Is it actually free?",
    a: "Yes. Thirty minutes, no invoice, no obligation. I do it because roughly a third of audits turn into work for Zumetrix, and the other two thirds leave with something useful and remember who gave it to them.",
  },
  {
    q: "Who's on the call?",
    a: "Me, Zia. Not a sales rep. If your biggest leak sits deep in automation, my co-founder Omer joins — he builds that side of the company.",
  },
  {
    q: "What if we don't have any software yet?",
    a: "That is a leak too. Most of the businesses I audit run on WhatsApp, spreadsheets and someone's memory. We find where that breaks first and whether software is even the right fix.",
  },
  {
    q: "What happens after the audit?",
    a: "You get it in writing within 24 hours: the three leaks, what each costs you a month, and what fixing it would take. If one is worth fixing, I'll tell you what it takes — a fixed-scope sprint, a longer build, or honestly, nothing. No drip sequence, no chasing.",
  },
  {
    q: "Do you work with my industry?",
    a: `We've built for construction, cleaning, logistics, clinics, a meat ranch, restaurants, e-commerce and SaaS companies across ${PROOF.countries} countries. The leaks look the same everywhere: a handoff that depends on a person, a number nobody trusts, a tool that was never finished.`,
  },
  {
    q: "What do you need from me?",
    a: "Thirty minutes and honesty about how things really run, not how they're supposed to. Screens and numbers help. They aren't required.",
  },
];

type Phase = "idle" | "submitting" | "booked" | "failed";

interface FormState {
  business: string;
  leak: string;
  tools: string;
  task: string;
  urgency: string;
  name: string;
  email: string;
  whatsapp: string;
  company_confirm: string; // honeypot
}

const EMPTY: FormState = {
  business: "",
  leak: "",
  tools: "",
  task: "",
  urgency: "",
  name: "",
  email: "",
  whatsapp: "",
  company_confirm: "",
};

const Eyebrow: React.FC<{ children: React.ReactNode; id?: string }> = ({ children, id }) => (
  <div
    id={id}
    style={{ fontFamily: SANS, color: ORANGE }}
    className="text-[11px] font-bold uppercase tracking-[0.16em]"
  >
    {children}
  </div>
);

const Highlight: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span
    style={{ background: ORANGE, color: "#fff" }}
    className="inline-block rounded-[0.16em] px-[0.18em] leading-[1.08]"
  >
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

const AuditPage: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const formRef = useRef<HTMLDivElement>(null);
  const heroCtaRef = useRef<HTMLButtonElement>(null);
  const [heroCtaInView, setHeroCtaInView] = useState(true);
  const calendlyRef = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [formInView, setFormInView] = useState(false);
  const startedRef = useRef(false);

  // The page tells GA4 it exists; the rest of the funnel is measured step
  // by step so we can see exactly where Instagram people fall off.
  useEffect(() => {
    trackEvent("audit_view", { source: getFirstTouch().utmSource || "direct" });
  }, []);

  // Sticky mobile pill shows only between the hero button scrolling away and
  // the form arriving — never two "Start the free audit" buttons on screen.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ios: IntersectionObserver[] = [];
    if (formRef.current) {
      const io = new IntersectionObserver(([entry]) => setFormInView(entry.isIntersecting), { threshold: 0.15 });
      io.observe(formRef.current);
      ios.push(io);
    }
    if (heroCtaRef.current) {
      const io = new IntersectionObserver(([entry]) => setHeroCtaInView(entry.isIntersecting), { threshold: 0.5 });
      io.observe(heroCtaRef.current);
      ios.push(io);
    }
    return () => ios.forEach((io) => io.disconnect());
  }, []);

  const update = useCallback(
    (key: keyof FormState, value: string) => {
      if (!startedRef.current) {
        startedRef.current = true;
        trackEvent("audit_form_start");
      }
      setForm((f) => ({ ...f, [key]: value }));
    },
    []
  );

  const scrollToForm = (from: string) => {
    trackEvent("audit_cta_click", { from });
    formRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  const missing = useMemo(() => {
    const m: (keyof FormState)[] = [];
    if (!form.business.trim()) m.push("business");
    if (!form.leak) m.push("leak");
    if (!form.task.trim()) m.push("task");
    if (!form.urgency) m.push("urgency");
    if (!form.name.trim()) m.push("name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) m.push("email");
    return m;
  }, [form]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (phase === "submitting") return;
    if (form.company_confirm) return; // honeypot: say nothing, do nothing
    if (missing.length) {
      const first = document.querySelector<HTMLElement>(`[data-field="${missing[0]}"]`);
      first?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      return;
    }
    setPhase("submitting");
    setError(null);
    const leakLabel = LEAK_OPTIONS.find((o) => o.id === form.leak)?.label || form.leak;
    const urgencyLabel = URGENCY_OPTIONS.find((o) => o.id === form.urgency)?.label || form.urgency;
    const message = [
      `Business: ${form.business.trim()}`,
      `Leak: ${leakLabel}`,
      `Runs on: ${form.tools.trim() || "—"}`,
      `Task eating the most hours: ${form.task.trim()}`,
      `Wants it fixed: ${urgencyLabel}`,
    ].join("\n");

    const result = await routeLead({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.whatsapp.trim() || undefined,
      message,
      source: "free_audit",
      leadType: "audit",
      metadata: {
        situation: SITUATION_FOR_LEAK[form.leak] || "Not sure",
        projectType: "Free audit · where you lose money",
        audit: {
          business: form.business.trim(),
          leak: form.leak,
          tools: form.tools.trim(),
          task: form.task.trim(),
          urgency: form.urgency,
        },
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
    // routeLead() already fires generate_lead (method: lead_free_audit).
    trackEvent("audit_submitted", { leak: form.leak, urgency: form.urgency });
    setPhase("booked");
  };

  // Calendly inline, prefilled, with the visitor's acquisition source on the
  // booking. Loaded only once the application is in — nobody books before
  // they've answered, and the widget script never weighs on the first paint.
  const calendlyUrl = useMemo(() => {
    const url = new URL(ZIA_CALENDLY_URL);
    const ft = getFirstTouch();
    url.searchParams.set("hide_gdpr_banner", "1");
    url.searchParams.set("hide_event_type_details", "1");
    url.searchParams.set("background_color", "ffffff");
    url.searchParams.set("text_color", "141210");
    url.searchParams.set("primary_color", "ec5b2b");
    url.searchParams.set("name", form.name.trim());
    url.searchParams.set("email", form.email.trim());
    url.searchParams.set("utm_source", ft.utmSource || "site");
    url.searchParams.set("utm_medium", ft.utmMedium || "website");
    url.searchParams.set("utm_content", "free-audit");
    if (ft.utmCampaign) url.searchParams.set("utm_campaign", ft.utmCampaign);
    return url.toString();
  }, [form.name, form.email]);

  useEffect(() => {
    if (phase !== "booked") return;
    const onMessage = (e: MessageEvent) => {
      const type = (e.data && (e.data as { event?: string }).event) || "";
      if (typeof type === "string" && type === "calendly.event_scheduled") {
        trackEvent("audit_booked", { method: "calendly" });
        trackEvent("schedule_consultation", { method: "calendly", source: "free-audit" });
      }
    };
    window.addEventListener("message", onMessage);
    const id = "calendly-widget-script";
    if (!document.getElementById(id)) {
      const s = document.createElement("script");
      s.id = id;
      s.src = "https://assets.calendly.com/assets/external/widget.js";
      s.async = true;
      document.body.appendChild(s);
    }
    const t = window.setTimeout(() => {
      calendlyRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }, 80);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(t);
    };
  }, [phase, reduceMotion]);

  const reviews = useMemo(() => {
    const featured = TESTIMONIALS.filter((t) => t.featured);
    const rest = TESTIMONIALS.filter((t) => !t.featured);
    return [...featured, ...rest];
  }, []);
  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 9);

  const fieldBase =
    "w-full rounded-[14px] border bg-white px-4 py-3.5 text-[15px] leading-snug outline-none transition-colors duration-150 placeholder:text-[#9A9289] focus:border-[#141210]";
  const fieldStyle = (bad: boolean): React.CSSProperties => ({
    fontFamily: SANS,
    color: INK,
    borderColor: bad ? ORANGE : LINE,
  });
  const bad = (k: keyof FormState) => touched && missing.includes(k);

  const stickyHidden = formInView || heroCtaInView || phase === "booked";

  const reveal = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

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
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@600;700;800&family=Funnel+Sans:wght@400;500;600;700&display=swap"
        />
        <meta name="theme-color" content={CREAM} />
        <style>{`
          .zia-audit ::selection { background: ${ORANGE}; color: #fff; }
          /* The site's global heading rule paints headings in the dark
             theme's near-white; on cream that reads as a ghost. Ink here. */
          .zia-audit h1, .zia-audit h2, .zia-audit h3 { color: ${INK} !important; cursor: auto; scroll-margin-top: 24px; }
          .zia-audit a { color: inherit; }
          .zia-audit .glow { position: fixed; right: -12vw; bottom: -22vh; width: 64vw; height: 64vh; pointer-events: none; z-index: 0;
            background: radial-gradient(closest-side, rgba(236,91,43,.14), transparent 70%); }
          .zia-audit .pill-btn { transition: transform .18s cubic-bezier(.22,1,.36,1), box-shadow .25s ease, background-color .18s ease; }
          .zia-audit .pill-btn:hover { transform: translateY(-1px); box-shadow: 0 18px 36px -16px rgba(20,18,16,.45); }
          .zia-audit .pill-btn:active { transform: translateY(0); }
          .zia-audit .ink-btn:hover { background: #000; }
          .zia-audit .chip { transition: border-color .15s ease, background-color .15s ease, color .15s ease; }
          .zia-audit .chip:hover { border-color: rgba(20,18,16,.35); }
          .zia-audit .review-card { break-inside: avoid; }
          @media (prefers-reduced-motion: no-preference) {
            .zia-audit .dot::after { content: ""; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid rgba(47,179,107,.35); animation: zia-pulse 2s ease-out infinite; }
            @keyframes zia-pulse { 0% { transform: scale(.7); opacity: 1 } 100% { transform: scale(1.6); opacity: 0 } }
          }
        `}</style>
      </Helmet>

      <div className="glow" aria-hidden="true" />

      {/* ------------------------------------------------ 1 · HERO ---- */}
      <header className="relative z-10 overflow-hidden">
        <div className="mx-auto flex max-w-[1180px] flex-col px-6 pt-10 sm:px-10 lg:flex-row lg:items-end lg:gap-10 lg:px-12 lg:pt-16">
          <div className="relative z-10 flex-1 pb-10 lg:pb-24">
            <div className="mb-7 flex items-center justify-between lg:mb-12">
              <div style={{ fontFamily: DISPLAY }} className="text-[17px] font-bold tracking-[-0.02em]">
                Zia Hussain
              </div>
              <div style={{ color: STONE }} className="text-[12px] font-medium">
                Co-founder, Zumetrix Labs
              </div>
            </div>

            <Eyebrow>Free audit · 30 minutes · No pitch</Eyebrow>
            <h1
              style={{ fontFamily: DISPLAY }}
              className="mt-4 max-w-[12ch] text-[42px] font-bold leading-[0.98] tracking-[-0.035em] sm:text-[58px] lg:text-[72px]"
            >
              Your business should run <Highlight>without you.</Highlight>
            </h1>
            <p style={{ color: STONE }} className="mt-6 max-w-[46ch] text-[17px] leading-[1.55] sm:text-[18px]">
              Most don't. Somewhere, a person is still doing by hand what the business should do on its own — and it costs more than you think. In 30 minutes I'll show you exactly where.
            </p>

            <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <button
                ref={heroCtaRef}
                type="button"
                onClick={() => scrollToForm("hero")}
                className="pill-btn inline-flex items-center gap-3 rounded-full border bg-white py-2 pl-5 pr-2 text-[15px] font-semibold shadow-[0_12px_28px_-16px_rgba(20,18,16,0.4)]"
                style={{ borderColor: LINE, color: INK }}
              >
                <span className="dot relative block h-2 w-2 rounded-full" style={{ background: "#2FB36B" }} />
                Start the free audit
                <span className="ink-btn grid h-9 w-9 place-items-center rounded-full text-white transition-colors" style={{ background: INK }}>
                  <ArrowDown size={15} strokeWidth={2.5} />
                </span>
              </button>
              <span style={{ color: STONE }} className="text-[13px]">
                Two minutes to apply. I reply within 24 hours.
              </span>
            </div>

            <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-[13px] font-medium" style={{ color: INK }}>
              <li className="flex items-center gap-2">
                <PlatformIcon platform="Upwork" size={14} />
                {PROOF.upwork} on Upwork
              </li>
              <li className="flex items-center gap-2">
                <Stars />
                {PROOF.reviews} five-star reviews
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: ORANGE }} />
                Business owners in {PROOF.countries} countries
              </li>
            </ul>
          </div>

          <div className="relative -mx-6 mt-2 lg:mx-0 lg:mt-0 lg:w-[440px] lg:flex-none">
            <picture>
              <source srcSet="/profile_images/zia-cutout.webp" media="(min-width: 640px)" />
              <img
                src="/profile_images/zia-cutout-sm.webp"
                alt="Zia Hussain"
                width={900}
                height={809}
                fetchpriority="high"
                decoding="async"
                className="mx-auto block w-[78%] max-w-[420px] lg:w-full lg:max-w-none"
                style={{
                  filter: "drop-shadow(0 26px 30px rgba(20,18,16,0.22))",
                  // The cut-out dissolves into the cream instead of ending on
                  // a hard edge — masked on the image itself, so the dot grid
                  // behind it stays continuous (an overlay would paint a
                  // lighter rectangle over it).
                  WebkitMaskImage: "linear-gradient(to bottom, #000 78%, transparent 100%)",
                  maskImage: "linear-gradient(to bottom, #000 78%, transparent 100%)",
                }}
              />
            </picture>
          </div>
        </div>
        <div className="h-px w-full" style={{ background: LINE }} />
      </header>

      {/* ------------------------------------------ 2 · HOW IT WORKS ---- */}
      <section className="relative z-10 mx-auto max-w-[1180px] px-6 py-16 sm:px-10 lg:px-12 lg:py-24">
        <motion.div {...reveal()} className="max-w-[640px]">
          <Eyebrow>How it works</Eyebrow>
          <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[44px]">
            Three leaks. Thirty minutes. <Highlight>Written down.</Highlight>
          </h2>
          <p style={{ color: STONE }} className="mt-4 text-[16px] leading-[1.6]">
            For owners of businesses with 2 to 50 people, doing real volume, where things still run on WhatsApp, spreadsheets, memory, or software nobody fully trusts.
          </p>
        </motion.div>

        <div className="mt-10 grid gap-4 md:grid-cols-3 lg:mt-14">
          {[
            {
              n: "01",
              t: "Tell me how it runs today",
              d: "Five quick questions below. Two minutes, no account, nothing to book first. The more honest the answers, the sharper the audit.",
            },
            {
              n: "02",
              t: "We go through it together",
              d: "A 30-minute video call with me. I ask where the time goes, who touches what, and what breaks when they're off. No slides, no pitch.",
            },
            {
              n: "03",
              t: "You get the audit in writing",
              d: "One page within 24 hours: the three places you lose money, what each costs you a month, and what fixing it would take — whether you fix it with me or not.",
            },
          ].map((s, i) => (
            <motion.div
              key={s.n}
              {...reveal(i * 0.08)}
              className="rounded-[20px] border bg-white p-6 sm:p-7"
              style={{ borderColor: LINE, boxShadow: "0 1px 0 rgba(20,18,16,0.02)" }}
            >
              <div style={{ fontFamily: DISPLAY, color: ORANGE }} className="text-[13px] font-bold tracking-[0.02em]">
                {s.n}
              </div>
              <h3 style={{ fontFamily: DISPLAY }} className="mt-3 text-[21px] font-bold leading-[1.1] tracking-[-0.02em]">
                {s.t}
              </h3>
              <p style={{ color: STONE }} className="mt-3 text-[15px] leading-[1.6]">
                {s.d}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------- 3 · FORM ---- */}
      <section id="apply" ref={formRef} className="relative z-10 scroll-mt-6 px-6 pb-16 sm:px-10 lg:px-12 lg:pb-24">
        <div className="mx-auto max-w-[760px]">
          <motion.div {...reveal()} className="text-center">
            <Eyebrow>Start here</Eyebrow>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[44px]">
              Where does your business <Highlight>lose money?</Highlight>
            </h2>
            <p style={{ color: STONE }} className="mx-auto mt-4 max-w-[48ch] text-[16px] leading-[1.6]">
              Five questions, two minutes. Then pick a time for the call on the same page.
            </p>
          </motion.div>

          <div
            className="relative mt-10 overflow-hidden rounded-[24px] border bg-white"
            style={{ borderColor: LINE, boxShadow: "0 30px 60px -40px rgba(20,18,16,0.35)" }}
          >
            {phase !== "booked" ? (
              <form onSubmit={submit} noValidate className="p-6 sm:p-9">
                {/* honeypot */}
                <div className="absolute -left-[9999px] top-0" aria-hidden="true">
                  <label htmlFor="audit_company_confirm">Leave this field empty</label>
                  <input
                    id="audit_company_confirm"
                    name="company_confirm"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.company_confirm}
                    onChange={(e) => update("company_confirm", e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-8">
                  <div data-field="business">
                    <label htmlFor="audit_business" className="block text-[15px] font-semibold">
                      1 · What does the business do, and roughly how big is it?
                    </label>
                    <input
                      id="audit_business"
                      className={`${fieldBase} mt-3`}
                      style={fieldStyle(bad("business"))}
                      placeholder="e.g. Commercial cleaning, 14 staff, UK"
                      value={form.business}
                      onChange={(e) => update("business", e.target.value)}
                      autoComplete="organization"
                    />
                  </div>

                  <div data-field="leak">
                    <div className="text-[15px] font-semibold">2 · Where does it leak right now?</div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {LEAK_OPTIONS.map((o) => {
                        const on = form.leak === o.id;
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => update("leak", o.id)}
                            aria-pressed={on}
                            className="chip flex items-center justify-between gap-3 rounded-[14px] border px-4 py-3.5 text-left text-[14.5px] font-medium leading-snug"
                            style={{
                              borderColor: on ? ORANGE : bad("leak") ? ORANGE : LINE,
                              background: on ? "rgba(236,91,43,0.06)" : PAPER,
                              color: INK,
                              boxShadow: on ? "0 0 0 2px rgba(236,91,43,0.18)" : "none",
                            }}
                          >
                            {o.label}
                            <span
                              className="grid h-5 w-5 flex-none place-items-center rounded-full border"
                              style={{ borderColor: on ? ORANGE : "rgba(20,18,16,0.25)", background: on ? ORANGE : "transparent", color: "#fff" }}
                            >
                              {on && <Check size={12} strokeWidth={3} />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div data-field="tools">
                    <label htmlFor="audit_tools" className="block text-[15px] font-semibold">
                      3 · What do you run it on today?{" "}
                      <span style={{ color: STONE }} className="font-normal">
                        (optional)
                      </span>
                    </label>
                    <input
                      id="audit_tools"
                      className={`${fieldBase} mt-3`}
                      style={fieldStyle(false)}
                      placeholder="WhatsApp, Excel, QuickBooks, a custom app someone built…"
                      value={form.tools}
                      onChange={(e) => update("tools", e.target.value)}
                    />
                  </div>

                  <div data-field="task">
                    <label htmlFor="audit_task" className="block text-[15px] font-semibold">
                      4 · The one task that eats the most hours every week
                    </label>
                    <textarea
                      id="audit_task"
                      rows={3}
                      className={`${fieldBase} mt-3 resize-none`}
                      style={fieldStyle(bad("task"))}
                      placeholder="e.g. Every job gets typed into three places. Invoices go out late because one person does them all on Fridays."
                      value={form.task}
                      onChange={(e) => update("task", e.target.value)}
                    />
                  </div>

                  <div data-field="urgency">
                    <div className="text-[15px] font-semibold">5 · How soon do you want this fixed?</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {URGENCY_OPTIONS.map((o) => {
                        const on = form.urgency === o.id;
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => update("urgency", o.id)}
                            aria-pressed={on}
                            className="chip rounded-full border px-4 py-2.5 text-[14px] font-medium"
                            style={{
                              borderColor: on ? INK : bad("urgency") ? ORANGE : LINE,
                              background: on ? INK : PAPER,
                              color: on ? "#fff" : INK,
                            }}
                          >
                            {o.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="h-px w-full" style={{ background: LINE }} />

                  <div>
                    <div className="text-[15px] font-semibold">Where do I send the audit?</div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div data-field="name">
                        <input
                          id="audit_name"
                          className={fieldBase}
                          style={fieldStyle(bad("name"))}
                          placeholder="Your name"
                          value={form.name}
                          onChange={(e) => update("name", e.target.value)}
                          autoComplete="name"
                          aria-label="Your name"
                        />
                      </div>
                      <div data-field="email">
                        <input
                          id="audit_email"
                          type="email"
                          inputMode="email"
                          className={fieldBase}
                          style={fieldStyle(bad("email"))}
                          placeholder="Email"
                          value={form.email}
                          onChange={(e) => update("email", e.target.value)}
                          autoComplete="email"
                          aria-label="Email"
                        />
                      </div>
                      <div className="sm:col-span-2" data-field="whatsapp">
                        <input
                          id="audit_whatsapp"
                          type="tel"
                          inputMode="tel"
                          className={fieldBase}
                          style={fieldStyle(false)}
                          placeholder="WhatsApp number, if you'd rather I remind you there (optional)"
                          value={form.whatsapp}
                          onChange={(e) => update("whatsapp", e.target.value)}
                          autoComplete="tel"
                          aria-label="WhatsApp number (optional)"
                        />
                      </div>
                    </div>
                  </div>

                  {touched && missing.length > 0 && (
                    <p role="alert" className="-mt-3 text-[13.5px] font-medium" style={{ color: ORANGE }}>
                      {missing.includes("email") && form.email ? "That email doesn't look right. " : ""}
                      {missing.length === 1 ? "One answer is missing." : `${missing.length} answers are missing.`} They're marked above.
                    </p>
                  )}

                  <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="submit"
                      disabled={phase === "submitting"}
                      className="ink-btn pill-btn inline-flex items-center gap-3 rounded-full py-3.5 pl-6 pr-4 text-[15px] font-semibold text-white disabled:cursor-wait disabled:opacity-80"
                      style={{ background: INK }}
                    >
                      {phase === "submitting" ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                          Sending…
                        </>
                      ) : (
                        <>
                          Send and pick a time
                          <ArrowRight size={16} strokeWidth={2.5} />
                        </>
                      )}
                    </button>
                    <span style={{ color: STONE }} className="text-[12.5px]">
                      Used only to prepare and confirm your audit. Nothing else, ever.
                    </span>
                  </div>
                </div>
              </form>
            ) : (
              <div ref={calendlyRef} className="scroll-mt-6">
                <div className="p-6 pb-4 sm:p-9 sm:pb-5">
                  <div className="flex items-center gap-2" style={{ color: "#2FB36B" }}>
                    <span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ background: "#2FB36B" }}>
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span className="text-[13px] font-semibold">Got it, {form.name.trim().split(" ")[0]}. Your answers are with me.</span>
                  </div>
                  <h3 style={{ fontFamily: DISPLAY }} className="mt-4 text-[28px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[34px]">
                    Now pick a time that <Highlight>suits you.</Highlight>
                  </h3>
                  <p style={{ color: STONE }} className="mt-2 text-[15px] leading-[1.55]">
                    Thirty minutes, video. Times are shown in your timezone. The confirmation and link land in your inbox the moment you choose.
                  </p>
                </div>
                <div
                  className="calendly-inline-widget"
                  data-url={calendlyUrl}
                  style={{ minWidth: "320px", height: "700px" }}
                />
                <div className="px-6 pb-6 text-center text-[12.5px] sm:px-9" style={{ color: STONE }}>
                  Calendar not loading?{" "}
                  <a href={calendlyUrl} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4" style={{ color: INK }}>
                    Open it in a new tab
                  </a>{" "}
                  or email <span className="font-semibold" style={{ color: INK }}>hello@zumetrix.com</span>.
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------- 4 · REVIEWS ---- */}
      <section className="relative z-10 border-t px-6 py-16 sm:px-10 lg:px-12 lg:py-24" style={{ borderColor: LINE }}>
        <div className="mx-auto max-w-[1180px]">
          <motion.div {...reveal()} className="max-w-[640px]">
            <Eyebrow>What clients say</Eyebrow>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[44px]">
              Trusted by business owners in <Highlight>{PROOF.countries} countries.</Highlight>
            </h2>
            <p style={{ color: STONE }} className="mt-4 text-[16px] leading-[1.6]">
              Every review below is real and verified on the platform shown. Nothing rewritten, nothing merged.
            </p>
          </motion.div>

          <div className="mt-10 columns-1 gap-4 md:columns-2 lg:columns-3 lg:mt-14 [&>*]:mb-4">
            {visibleReviews.map((t, i) => (
              <motion.figure
                key={t.id}
                {...reveal(Math.min(i, 6) * 0.04)}
                className="review-card m-0 rounded-[20px] border bg-white p-6"
                style={{ borderColor: LINE }}
              >
                {t.rating ? <Stars /> : null}
                <blockquote className="m-0 mt-3 text-[15px] leading-[1.6]" style={{ color: INK }}>
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-4 flex items-center justify-between gap-3 text-[13px]">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{t.author}</div>
                    <div className="truncate" style={{ color: STONE }}>
                      {t.role}
                      {t.repeatClient ? " · Repeat client" : ""}
                    </div>
                  </div>
                  {t.platform && (
                    <div className="flex flex-none items-center gap-1.5 font-medium" style={{ color: STONE }}>
                      <PlatformIcon platform={t.platform} size={13} />
                      {t.platform}
                    </div>
                  )}
                </figcaption>
              </motion.figure>
            ))}
          </div>

          {!showAllReviews && reviews.length > 9 && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setShowAllReviews(true);
                  trackEvent("audit_reviews_expand");
                }}
                className="chip inline-flex items-center gap-2 rounded-full border bg-white px-5 py-3 text-[14px] font-semibold"
                style={{ borderColor: LINE, color: INK }}
              >
                Show all {reviews.length} reviews
                <ChevronDown size={15} strokeWidth={2.5} />
              </button>
            </div>
          )}

          <div className="mt-12 flex justify-center">
            <button
              type="button"
              onClick={() => scrollToForm("reviews")}
              className="pill-btn inline-flex items-center gap-3 rounded-full border bg-white py-2 pl-5 pr-2 text-[15px] font-semibold shadow-[0_12px_28px_-16px_rgba(20,18,16,0.4)]"
              style={{ borderColor: LINE, color: INK }}
            >
              <span className="dot relative block h-2 w-2 rounded-full" style={{ background: "#2FB36B" }} />
              Start the free audit
              <span className="ink-btn grid h-9 w-9 place-items-center rounded-full text-white transition-colors" style={{ background: INK }}>
                <ArrowRight size={15} strokeWidth={2.5} />
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------- 5 · FAQ ---- */}
      <section className="relative z-10 border-t px-6 py-16 sm:px-10 lg:px-12 lg:py-24" style={{ borderColor: LINE }}>
        <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <motion.div {...reveal()}>
            <Eyebrow>Questions</Eyebrow>
            <h2 style={{ fontFamily: DISPLAY }} className="mt-3 text-[32px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[40px]">
              The things people ask <Highlight>before they book.</Highlight>
            </h2>
          </motion.div>
          <motion.div {...reveal(0.06)} className="divide-y rounded-[20px] border bg-white" style={{ borderColor: LINE }}>
            {FAQ.map((item, i) => {
              const open = openFaq === i;
              return (
                <div key={item.q} style={{ borderColor: LINE }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : i)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-[16px] font-semibold"
                    style={{ color: INK }}
                  >
                    {item.q}
                    <span
                      className="grid h-7 w-7 flex-none place-items-center rounded-full border transition-transform duration-200"
                      style={{ borderColor: LINE, transform: open ? "rotate(45deg)" : "none", color: open ? ORANGE : INK }}
                    >
                      <X size={13} strokeWidth={2.5} style={{ transform: "rotate(45deg)" }} />
                    </span>
                  </button>
                  <div
                    className="grid transition-[grid-template-rows] duration-300 ease-out"
                    style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
                  >
                    <div className="overflow-hidden">
                      <p className="px-6 pb-6 text-[15px] leading-[1.65]" style={{ color: STONE }}>
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ----------------------------------------------------- FOOTER ---- */}
      <footer className="relative z-10 border-t px-6 py-8 sm:px-10 lg:px-12" style={{ borderColor: LINE }}>
        <div className="mx-auto flex max-w-[1180px] flex-col gap-3 text-[12.5px] sm:flex-row sm:items-center sm:justify-between" style={{ color: STONE }}>
          <div>
            <span style={{ fontFamily: DISPLAY, color: INK }} className="font-bold">
              Zia Hussain
            </span>{" "}
            · Co-founder, Zumetrix Labs · Karachi, working worldwide
          </div>
          <div className="flex gap-5">
            <span>hello@zumetrix.com</span>
            <a href="/privacy-policy" className="underline-offset-4 hover:underline">
              Privacy
            </a>
          </div>
        </div>
      </footer>

      {/* ----------------------------------- mobile sticky pill ---- */}
      <div
        className="fixed inset-x-0 bottom-0 z-20 flex justify-center px-6 pb-[max(16px,env(safe-area-inset-bottom))] transition-all duration-300 lg:hidden"
        style={{
          opacity: stickyHidden ? 0 : 1,
          transform: stickyHidden ? "translateY(12px)" : "none",
          pointerEvents: stickyHidden ? "none" : "auto",
        }}
        aria-hidden={stickyHidden}
      >
        <button
          type="button"
          onClick={() => scrollToForm("sticky")}
          tabIndex={stickyHidden ? -1 : 0}
          className="pill-btn inline-flex items-center gap-3 rounded-full border bg-white py-2 pl-5 pr-2 text-[15px] font-semibold shadow-[0_16px_36px_-14px_rgba(20,18,16,0.5)]"
          style={{ borderColor: LINE, color: INK }}
        >
          <span className="dot relative block h-2 w-2 rounded-full" style={{ background: "#2FB36B" }} />
          Start the free audit
          <span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: INK }}>
            <ArrowDown size={15} strokeWidth={2.5} />
          </span>
        </button>
      </div>

      {/* ---------------------------------------- failure popup ---- */}
      {phase === "failed" && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30 p-6" role="dialog" aria-modal="true" aria-labelledby="audit-fail-title">
          <div className="w-full max-w-[420px] rounded-[20px] bg-white p-7" style={{ color: INK }}>
            <h3 id="audit-fail-title" style={{ fontFamily: DISPLAY }} className="text-[22px] font-bold tracking-[-0.02em]">
              That didn't send.
            </h3>
            <p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: STONE }}>
              {error} Your answers are still here — try once more, or email them to <span className="font-semibold" style={{ color: INK }}>hello@zumetrix.com</span> and I'll reply myself.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setPhase("idle")}
                className="ink-btn rounded-full px-5 py-3 text-[14px] font-semibold text-white"
                style={{ background: INK }}
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditPage;
