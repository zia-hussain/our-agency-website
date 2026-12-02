import { useEffect, useRef, lazy, Suspense } from "react";
import { Navigate, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig } from "framer-motion";
import Navigation from "./components/layout/Navigation";
import Footer from "./components/layout/Footer";
import ScrollToTop from "./components/common/ScrollToTop";
import BackToTop from "./components/common/BackToTop";
import StickyCTABar from "./components/common/StickyCTABar";
import Analytics from "./components/common/Analytics";
import { trackEvent } from "./utils/analytics";
import { captureFirstTouch } from "./utils/attribution";

const HomePage = lazy(() => import("./pages/HomePage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const FounderProfilePage = lazy(() => import("./pages/FounderProfilePage"));
const ServicesPage = lazy(() => import("./pages/ServicesPage"));
const StartPage = lazy(() => import("./pages/StartPage"));
const PortfolioPage = lazy(() => import("./pages/PortfolioPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const ArticlesPage = lazy(() => import("./pages/ArticlesPage"));
const ArticleDetailPage = lazy(() => import("./pages/ArticleDetailPage"));
const ProjectDetailPage = lazy(() => import("./pages/ProjectDetailPage"));
const RescueOrRebuildPage = lazy(() => import("./pages/RescueOrRebuildPage"));
const ProductRescueLandingPage = lazy(() => import("./pages/product-rescue/LandingPage"));
const ProductRescueApplyPage = lazy(() => import("./pages/product-rescue/ApplyPage"));
const ProductRescueConfirmedPage = lazy(() => import("./pages/product-rescue/ConfirmedPage"));
const IdeaToBuildLandingPage = lazy(() => import("./pages/idea-to-build/LandingPage"));
const IdeaToBuildApplyPage = lazy(() => import("./pages/idea-to-build/ApplyPage"));
const IdeaToBuildConfirmedPage = lazy(() => import("./pages/idea-to-build/ConfirmedPage"));
const ManualToSystemLandingPage = lazy(() => import("./pages/manual-to-system/LandingPage"));
const ManualToSystemApplyPage = lazy(() => import("./pages/manual-to-system/ApplyPage"));
const ManualToSystemConfirmedPage = lazy(() => import("./pages/manual-to-system/ConfirmedPage"));
const SaasDetailPage = lazy(() => import("./pages/service-detail/SaasDetailPage"));
const RescueDetailPage = lazy(() => import("./pages/service-detail/RescueDetailPage"));
const WebDetailPage = lazy(() => import("./pages/service-detail/WebDetailPage"));
const MobileDetailPage = lazy(() => import("./pages/service-detail/MobileDetailPage"));
const AutomationDetailPage = lazy(() => import("./pages/service-detail/AutomationDetailPage"));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage"));
const TermsOfServicePage = lazy(() => import("./pages/TermsOfServicePage"));
const AllProjectsPage = lazy(() => import("./pages/AllProjectsPage"));
const ClientStoriesPage = lazy(() => import("./pages/ClientStoriesPage"));
const ReviewPage = lazy(() => import("./pages/ReviewPage"));
const AuditPage = lazy(() => import("./pages/audit/AuditPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
      <p className="text-muted-foreground">Loading...</p>
    </div>
  </div>
);

function App() {
  const location = useLocation();
  // /review and /audit run in their own shell: no site nav, footer, sticky
  // bar or back-to-top. /audit is Zia's personal-brand landing page behind
  // the Instagram bio link — same backend, different skin.
  const isReviewRoute = location.pathname === '/review' || location.pathname === '/audit';
  const pageViewArmed = useRef(false);
  // /product-rescue/apply and /confirmed get the same treatment as /contact —
  // a self-contained flow of their own, not competing with a generic sticky
  // CTA bar. /product-rescue (the landing page) is included too: its whole
  // job is one CTA (Apply), and a second, different CTA (the generic
  // Schedule-a-call bar) floating on top of that would work against the
  // single-CTA discipline the rest of the page is built around. The same
  // reasoning applies to /idea-to-build and /manual-to-system — the two
  // other offers built on the same engine (2026-09-30 BUILD/AUTOMATE
  // expansion).
  const isUtilityRoute = [
    '/contact', '/privacy-policy', '/terms-of-service', '/start', '/client-stories',
    '/product-rescue', '/product-rescue/apply', '/product-rescue/confirmed',
    '/idea-to-build', '/idea-to-build/apply', '/idea-to-build/confirmed',
    '/manual-to-system', '/manual-to-system/apply', '/manual-to-system/confirmed',
  ].includes(location.pathname);
  const isProposalCaseStudy =
    location.pathname.startsWith('/portfolio/') &&
    new URLSearchParams(location.search).get('view') === 'proposal';
  const isNotFoundRoute = !([
    '/', '/about', '/services', '/start', '/offers', '/portfolio', '/portfolio/all', '/contact',
    '/articles', '/privacy-policy', '/terms-of-service', '/review', '/client-stories',
    '/rescue-or-rebuild', '/product-rescue', '/product-rescue/apply', '/product-rescue/confirmed',
    '/idea-to-build', '/idea-to-build/apply', '/idea-to-build/confirmed',
    '/manual-to-system', '/manual-to-system/apply', '/manual-to-system/confirmed',
    '/services/saas-mvp-development', '/services/product-rescue-stabilization', '/services/web-application-development',
    '/services/mobile-app-development', '/services/ai-automation-solutions',
    '/services/mvp-development', '/services/ai-automation', '/services/startup-mvp-development',
    '/services/enterprise-web-applications', '/services/digital-strategy-consulting',
  ].includes(location.pathname) ||
    location.pathname.startsWith('/portfolio/') ||
    location.pathname.startsWith('/articles/') ||
    location.pathname.startsWith('/founders/'));

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.style.scrollBehavior = reduceMotion ? "auto" : "smooth";

    return () => {
      document.documentElement.style.scrollBehavior = "auto";
    };
  }, []);

  // React Router changes don't trigger a native page load, so GA4 never sees
  // a page_view beyond the first one unless we fire it explicitly here (and
  // Analytics.tsx sets send_page_view:false specifically so GA4's own
  // automatic pageview on config doesn't double-count this one). /review is a
  // private per-proposal link and doesn't belong in "where did a qualified
  // lead come from" reporting. page_path is pathname-only so campaign query
  // strings don't fragment one page into dozens of distinct rows in
  // reporting; page_location keeps the full URL for UTM attribution, which
  // GA4 parses from there automatically.
  useEffect(() => {
    // /review stays out of reporting (private proposal links). /audit does
    // NOT: its whole point is measuring Instagram traffic.
    if (location.pathname === '/review') return;
    // First-touch attribution (utm_*, ?from=, entry path, referrer host) —
    // written once per session, read back by every form submit and website
    // Calendly link. See src/utils/attribution.ts.
    captureFirstTouch();
    const fire = () =>
      trackEvent('page_view', {
        page_path: location.pathname,
        page_location: window.location.href,
        page_title: document.title,
      });
    // Initial load: the prerendered <title> is already the right one, so
    // send straight away. Client-side navigations: the new route's SEO
    // component (react-helmet-async) writes the title a tick or two after
    // this effect runs, so the hit used to carry the PREVIOUS page's title
    // (/contact reported as "Software Development Services"). Wait for the
    // <title> node to change, with a short ceiling so a route that keeps the
    // same title still reports.
    if (!pageViewArmed.current) {
      pageViewArmed.current = true;
      fire();
      return;
    }
    const titleEl = document.querySelector('title');
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      observer.disconnect();
      window.clearTimeout(ceiling);
      fire();
    };
    const observer = new MutationObserver(finish);
    if (titleEl) observer.observe(titleEl, { childList: true, characterData: true, subtree: true });
    const ceiling = window.setTimeout(finish, 1200);
    return () => {
      done = true;
      observer.disconnect();
      window.clearTimeout(ceiling);
    };
  }, [location.pathname, location.search, isReviewRoute]);

  return (
    <MotionConfig reducedMotion="user">
    <div
      className="font-inter antialiased bg-cream text-charcoal relative overflow-x-hidden"
      style={{ paddingBottom: "var(--sticky-cta-height, 0px)" }}
    >
      <Analytics />
      <ScrollToTop />
      {!isReviewRoute && !isNotFoundRoute && <Navigation />}
      <main id="main">
      <Suspense fallback={<LoadingFallback />}>
        <AnimatePresence mode="wait">
          <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/founders/:slug" element={<FounderProfilePage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/mvp-development" element={<Navigate to="/services/saas-mvp-development" replace />} />
          <Route path="/services/ai-automation" element={<Navigate to="/services/ai-automation-solutions" replace />} />
          <Route path="/services/startup-mvp-development" element={<Navigate to="/services/saas-mvp-development" replace />} />
          <Route path="/services/enterprise-web-applications" element={<Navigate to="/services/web-application-development" replace />} />
          <Route path="/services/digital-strategy-consulting" element={<Navigate to="/contact" replace />} />
          <Route path="/services/saas-mvp-development" element={<SaasDetailPage />} />
          <Route path="/services/product-rescue-stabilization" element={<RescueDetailPage />} />
          <Route path="/services/web-application-development" element={<WebDetailPage />} />
          <Route path="/services/mobile-app-development" element={<MobileDetailPage />} />
          <Route path="/services/ai-automation-solutions" element={<AutomationDetailPage />} />
          <Route path="/start" element={<StartPage />} />
          <Route path="/offers" element={<Navigate to="/start" replace />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/portfolio/all" element={<AllProjectsPage />} />
          <Route path="/portfolio/:slug" element={<ProjectDetailPage />} />
          <Route path="/client-stories" element={<ClientStoriesPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/articles" element={<ArticlesPage />} />
          <Route path="/articles/:slug" element={<ArticleDetailPage />} />
          <Route path="/rescue-or-rebuild" element={<RescueOrRebuildPage />} />
          <Route path="/product-rescue" element={<ProductRescueLandingPage />} />
          <Route path="/product-rescue/apply" element={<ProductRescueApplyPage />} />
          <Route path="/product-rescue/confirmed" element={<ProductRescueConfirmedPage />} />
          <Route path="/idea-to-build" element={<IdeaToBuildLandingPage />} />
          <Route path="/idea-to-build/apply" element={<IdeaToBuildApplyPage />} />
          <Route path="/idea-to-build/confirmed" element={<IdeaToBuildConfirmedPage />} />
          <Route path="/manual-to-system" element={<ManualToSystemLandingPage />} />
          <Route path="/manual-to-system/apply" element={<ManualToSystemApplyPage />} />
          <Route path="/manual-to-system/confirmed" element={<ManualToSystemConfirmedPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-of-service" element={<TermsOfServicePage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/audit" element={<AuditPage />} />
          
          {/* 404 catch-all */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AnimatePresence>
      </Suspense>
      </main>
      {!isReviewRoute && !isNotFoundRoute && <Footer />}
      {!isReviewRoute && !isNotFoundRoute && <BackToTop />}
      {!isReviewRoute && !isNotFoundRoute && !isUtilityRoute && !isProposalCaseStudy && location.pathname !== '/' && <StickyCTABar />}
    </div>
    </MotionConfig>
  );
}

export default App;
