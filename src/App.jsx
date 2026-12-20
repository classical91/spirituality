import { lazy, Suspense, useCallback, useLayoutEffect, useMemo } from 'react';
import HomePage from './HomePage';
import PageUpdated from './components/PageUpdated';
import PortalErrorBoundary from './components/PortalErrorBoundary';
import { portals, portalsById, portalsByPath } from './data/portals';
import { useRoute } from './hooks/useRoute';
import { getDailyReading } from './lib/dailyReading';
import { getRandomReading } from './lib/randomReading.js';
import {
  BIBLICAL_ROUTE,
  SACRED_SYSTEMS_PORTAL_IDS,
  portalPath,
} from './lib/portalPath.js';
import { atlasPageKey } from './lib/moralAtlas.js';
import { demonologyArticleIds } from './data/demonologyIds.js';

const Chakra3DVisualizer = lazy(() => import('./Chakra3DVisualizer'));
const BibleConceptAtlas = lazy(() => import('./BibleConceptAtlas'));
const InnerAtlas = lazy(() => import('./InnerAtlas'));
const WisdomHub = lazy(() => import('./WisdomHub'));
const WisdomAtlas = lazy(() => import('./WisdomAtlas'));
const AscendedMastersAtlas = lazy(() => import('./AscendedMastersAtlas'));
const NevillePortal = lazy(() => import('./NevillePortal'));
const SacredSystemsAtlas = lazy(() => import('./SacredSystemsAtlas'));
const SexualEnergyDashboard = lazy(() => import('./SexualEnergyDashboard'));
const DailyPracticePortal = lazy(() => import('./DailyPracticePortal'));
const RelationshipHub = lazy(() => import('./RelationshipHub'));
const TopicsPortal = lazy(() => import('./TopicsPortal'));
const SettingsPortal = lazy(() => import('./SettingsPortal'));


// The home page's title, as index.html ships it.
const DEFAULT_TITLE = 'Sacred Pathways | Personal Spiritual Toolkit';

const RELATIONSHIP_SECTION_REDIRECTS = new Set([
  'relationship-clarity', 'relationship-patterns',
  'security-vs-fear', 'mixed-signals', 'chasing-vs-receiving', 'pedestalizing',
  'trauma-bond-vs-true-love', 'attracted-vs-infatuated', 'attraction-pitfalls',
  'limerence', 'dating-operant-conditioning', 'investment-vs-vulnerability',
  'emotional-immaturity', 'closeness-vs-compatibility', 'crush-vs-love',
  'datable', 'courting-vs-dating', 'companionship',
  'reading-red-flags', 'love-bombing', 'control-and-isolation', 'gaslighting',
  'contempt-and-criticism', 'jealousy-and-possessiveness', 'future-faking',
  'standards', 'chosen-and-wanted', 'being-a-priority', 'safety-as-standard',
  'seen-and-valued', 'being-together-emotionally', 'financial-partnership',
  'boundaries', 'devotion', 'honest-direct', 'texting-urges',
  'types-of-intimacy', 'types-of-kisses', 'forms-of-cuddling',
  'mutual-interests', 'shared-experiences', 'milestones',
  'gestures-of-affection', 'quality-time', 'forms-of-connection',
  'emotions-of-being-together', 'forms-of-playfulness', 'core-beliefs-for-sex',
  'clarity-check', 'pause-check',
]);

// Marriage/Dynamics/Scripts ("Relationship Practice") used to live inside
// Sexual Energy; they now live in the Relationship Hub's "practice" tab.
const PRACTICE_SECTION_REDIRECTS = new Set(['foundations', 'marriage', 'dynamics', 'scripts', 'relationship-practice']);

const DEMONOLOGY_ARTICLE_IDS = new Set(demonologyArticleIds);

const COMPONENTS = {
  chakra: Chakra3DVisualizer,
  biblical: BibleConceptAtlas,
  inneratlas: InnerAtlas,
  wisdom: WisdomHub,
  wisdomteachers: WisdomAtlas,
  ascended: AscendedMastersAtlas,
  neville: NevillePortal,
  sacredsystems: SacredSystemsAtlas,
  sexualenergy: SexualEnergyDashboard,
  dailypractice: DailyPracticePortal,
  relationshiphub: RelationshipHub,
  topics: TopicsPortal,
};


// A persistent way back to the hub from anywhere in the site. Sits below modal
// overlays (z 50+) so it never covers a dialog, above ordinary page content.
function FloatingHomeButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Go to home"
      title="Home"
      className="floating-home"
      style={{
        position: 'fixed',
        right: 'max(16px, env(safe-area-inset-right))',
        bottom: 'max(16px, env(safe-area-inset-bottom))',
        zIndex: 45,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderRadius: 999,
        border: '1px solid rgba(255,255,255,0.18)',
        background: 'rgba(10,12,20,0.72)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        color: '#fff',
        fontSize: 14,
        fontWeight: 800,
        fontFamily: 'inherit',
        cursor: 'pointer',
        boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
      }}
    >
      <span style={{ fontSize: 16, lineHeight: 1 }} aria-hidden="true">⌂</span>
      <span className="floating-home-label">Home</span>
    </button>
  );
}

function AppLoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background: '#07090f',
        color: '#d8ceff',
        fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, sans-serif',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 28, lineHeight: 1, marginBottom: 12 }} aria-hidden="true">✦</div>
        <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
          Opening Sacred Pathways
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const [path, navigate] = route;
  const search = route.search;
  // /random picks once per visit: the URL is rewritten in place, so `path`
  // stays '/random' and a re-render must not pick a different reading.
  const randomReading = useMemo(() => (path === '/random' ? getRandomReading() : null), [path]);

  // ?section=heart -> "heart"; portals that recognize it open that section.
  const initialSection = useMemo(() => {
    if (!search) return undefined;
    try {
      return new URLSearchParams(search).get('section') || undefined;
    } catch {
      return undefined;
    }
  }, [search]);

  // Name the browser tab after the page. Read from window.location rather than
  // `path` because legacy routes rewrite the URL while rendering. A layout
  // effect, so a portal's own (passive) effect can refine it afterwards, as the
  // Relationship Hub does for its screens.
  useLayoutEffect(() => {
    const current = window.location.pathname;
    const portal = portalsByPath[current];
    document.title = portal
      ? `${portal.titleFlat} · Sacred Pathways`
      : current === '/settings'
        ? 'Settings · Sacred Pathways'
        : DEFAULT_TITLE;
  }, [path, search]);

  const goHome = useCallback(() => navigate('/'), [navigate]);
  // Called straight from onClick too, so anything but a string (the click
  // event) means "Settings, default tab".
  const goSettings = useCallback(
    (section) =>
      navigate(typeof section === 'string' ? `/settings?section=${encodeURIComponent(section)}` : '/settings'),
    [navigate]
  );

  // `replace` and `scroll` pass through to navigate(): a portal that keeps its
  // own state in the URL (the Demonology Atlas's open article) updates it
  // without jumping to the top of the page.
  const goPortal = useCallback(
    (portalId, { section, replace, scroll } = {}) => {
      // portalPath owns the folded-in portals: the two Sacred Moral Atlas
      // sections, the relationship hub, and the Sacred Systems tabs. It returns
      // null only for an unknown id or a portal that is really an outside link.
      const target = portalPath(portalId, { section });
      if (target) {
        navigate(target, { replace, scroll });
        return;
      }
      const portal = portalsById[portalId];
      if (portal?.external && portal.externalUrl) {
        window.open(portal.externalUrl, '_blank', 'noopener,noreferrer');
      }
    },
    [navigate]
  );

  // `homeView` is set true only by the final HomePage fallback below, so the
  // floating Home button shows on every other screen but not on home itself.
  let homeView = false;
  const content = renderRoute();
  // The boundary is keyed on the page actually shown. Legacy routes rewrite
  // the URL while rendering, so /demonology?section=x is already
  // /sacred-moral-atlas by now; keying on that keeps the first navigation
  // inside the page from remounting it.
  const boundaryKey = typeof window === 'undefined' ? path : window.location.pathname;
  const pageId = currentPageId();
  return (
    <>
      {/* Keyed on the route so navigating away clears a previous failure: the
          boundary remounts and the new page gets a clean render. */}
      <PortalErrorBoundary key={boundaryKey} onGoHome={goHome}>
        {/* Inside Suspense so the date arrives with the page, not under the
            loading screen. */}
        <Suspense fallback={<AppLoadingScreen />}>
          {content}
          <PageUpdated pageId={pageId} />
        </Suspense>
      </PortalErrorBoundary>
      {!homeView && <FloatingHomeButton onClick={goHome} />}
    </>
  );

  // Which page ended up on screen, for its "Last updated" line. Read after
  // renderRoute() because legacy routes rewrite the URL while rendering, so
  // /psychology has already become /inner-atlas by now.
  function currentPageId() {
    if (typeof window === 'undefined') return null;
    const current = window.location.pathname;
    if (current === '/') return 'home';
    if (current === '/settings') return 'settings';
    return portalsByPath[current]?.id ?? null;
  }

  function renderRoute() {
  // Settings is not a portal: it edits the library the portals draw from
  // rather than being a place to read, so it stays out of the home grid and
  // the search index and is reached from the home screen's gear instead.
  if (path === '/settings') {
    return <SettingsPortal onBack={goHome} initialSection={initialSection} />;
  }

  const activePortal = portalsByPath[path];
  // An external portal (Natal Affirmations) is a separate app that only keeps a
  // path here for its card. Someone landing on that path directly wants that
  // app, and there is no component to render for it.
  if (activePortal?.external) {
    if (typeof window !== 'undefined') window.location.replace(activePortal.externalUrl);
    return <AppLoadingScreen />;
  }
  if (activePortal) {
    // Normalize legacy alias paths (e.g. /frameworks) to the canonical route.
    if (path !== activePortal.path && typeof window !== 'undefined') {
      window.history.replaceState({}, '', activePortal.path + (search || ''));
    }
    // Backward-compat: relationship content that used to live inside Sexual
    // Energy (clarity/patterns/practice) now lives in the Relationship Hub.
    if (
      activePortal.id === 'sexualenergy' &&
      (RELATIONSHIP_SECTION_REDIRECTS.has(initialSection) || PRACTICE_SECTION_REDIRECTS.has(initialSection))
    ) {
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, '', `/relationship-hub?section=${encodeURIComponent(initialSection)}`);
      }
      return <RelationshipHub onBack={goHome} onNavigate={goPortal} initialSection={initialSection} />;
    }
    const Component = COMPONENTS[activePortal.id];
    // A new ?section= normally remounts the portal. In the Sacred Moral Atlas
    // every Demonology article shares one key, so opening another article (or
    // going Back to one) keeps the Atlas's filters and scroll position.
    const pageKey =
      activePortal.id === 'biblical'
        ? `${path}?${atlasPageKey(initialSection, DEMONOLOGY_ARTICLE_IDS)}`
        : `${path}${search || ''}`;
    return (
      <Component
        key={pageKey}
        onBack={goHome}
        onNavigate={goPortal}
        initialSection={initialSection}
      />
    );
  }

  // Legacy sub-portal routes from the previous Sexual Energy structure.
  if (path === '/sexual-energy/sexuality' || path === '/sexual-energy/self-mastery') {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', '/sexual-energy' + (search || ''));
    }
    return <SexualEnergyDashboard key="/sexual-energy" onBack={goHome} onNavigate={goPortal} initialSection={initialSection} />;
  }
  if (path === '/sexual-energy/relationships') {
    const section = initialSection || 'practice';
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', `/relationship-hub?section=${encodeURIComponent(section)}`);
    }
    return <RelationshipHub onBack={goHome} onNavigate={goPortal} initialSection={section} />;
  }

  // Natal Chart Decoder and Numerology now live as tabs inside the Sacred
  // Systems Atlas rather than as standalone portals.
  if (path === '/astrology') {
    const section = initialSection || 'natal-chart';
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', `/sacred-systems?section=${encodeURIComponent(section)}`);
    }
    return <SacredSystemsAtlas onBack={goHome} onNavigate={goPortal} initialSection={section} />;
  }
  if (path === '/numerology') {
    const section = initialSection || 'numerology';
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', `/sacred-systems?section=${encodeURIComponent(section)}`);
    }
    return <SacredSystemsAtlas onBack={goHome} onNavigate={goPortal} initialSection={section} />;
  }

  // Stable permalink: /today always resolves to whatever today's reading is,
  // redirecting to that teacher/section page (the same target the homepage
  // "Reading for Today" card opens). /random does the same with a reading
  // picked at random, so other apps can link to "a random read".
  if (path === '/today' || path === '/random') {
    const reading = path === '/random' ? randomReading : getDailyReading();
    const portal = reading ? portalsById[reading.portalId] : null;
    if (portal && (COMPONENTS[portal.id] || SACRED_SYSTEMS_PORTAL_IDS.has(portal.id))) {
      const section = reading.section;
      if (portal.id === 'sexualenergy' && section && PRACTICE_SECTION_REDIRECTS.has(section)) {
        const target = `/relationship-hub?section=${encodeURIComponent(section)}`;
        if (typeof window !== 'undefined') window.history.replaceState({}, '', target);
        return <RelationshipHub key={target} onBack={goHome} onNavigate={goPortal} initialSection={section} />;
      }
      if (SACRED_SYSTEMS_PORTAL_IDS.has(portal.id)) {
        const target = `/sacred-systems?section=${encodeURIComponent(section || portal.id)}`;
        if (typeof window !== 'undefined') window.history.replaceState({}, '', target);
        return <SacredSystemsAtlas key={target} onBack={goHome} onNavigate={goPortal} initialSection={section || portal.id} />;
      }
      const target = section
        ? `${portal.path}?section=${encodeURIComponent(section)}`
        : portal.path;
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, '', target);
      }
      const Component = COMPONENTS[portal.id];
      return (
        <Component key={target} onBack={goHome} onNavigate={goPortal} initialSection={section} />
      );
    }
    // No resolvable reading → fall back to the hub.
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', '/');
    }
    return <HomePage onNavigate={goPortal} onOpenSettings={goSettings} />;
  }

  // Backward-compat: old standalone routes redirect into InnerAtlas
  if (path === '/psychology') {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', '/inner-atlas?section=psychology');
    }
    return <InnerAtlas onBack={goHome} onNavigate={goPortal} initialSection="psychology" />;
  }
  if (path === '/relationships') {
    const section = initialSection || 'relationship-clarity';
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', `/relationship-hub?section=${encodeURIComponent(section)}`);
    }
    return <RelationshipHub onBack={goHome} onNavigate={goPortal} initialSection={section} />;
  }
  if (path === '/awareness') {
    const section = initialSection || 'awareness';
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', `/inner-atlas?section=${encodeURIComponent(section)}`);
    }
    return <InnerAtlas onBack={goHome} onNavigate={goPortal} initialSection={section} />;
  }
  if (path === '/consciousness-map') {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', '/inner-atlas?section=consciousness-map');
    }
    return <InnerAtlas onBack={goHome} onNavigate={goPortal} initialSection="consciousness-map" />;
  }
  if (path === '/inner-balance') {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', '/inner-atlas');
    }
    return <InnerAtlas onBack={goHome} onNavigate={goPortal} initialSection={initialSection} />;
  }
  // Angelology folded into the Biblical portal as its Angelology section.
  if (path === '/angelology') {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', `${BIBLICAL_ROUTE}?section=angels`);
    }
    return <BibleConceptAtlas onBack={goHome} onNavigate={goPortal} initialSection="angels" />;
  }
  if (path === '/demonology') {
    const section = initialSection || 'demonology-atlas';
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', `${BIBLICAL_ROUTE}?section=${encodeURIComponent(section)}`);
    }
    // Same key as the canonical route renders, so the Atlas stays mounted when
    // the visitor then opens another article.
    return (
      <BibleConceptAtlas
        key={`${BIBLICAL_ROUTE}?${atlasPageKey(section, DEMONOLOGY_ARTICLE_IDS)}`}
        onBack={goHome}
        onNavigate={goPortal}
        initialSection={section}
      />
    );
  }
  if (path === '/inferno' || path === '/dante-inferno') {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', `${BIBLICAL_ROUTE}?section=inferno`);
    }
    return <BibleConceptAtlas onBack={goHome} onNavigate={goPortal} initialSection="inferno" />;
  }
  if (path === '/infernal-codex') {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', `${BIBLICAL_ROUTE}?section=infernal-codex`);
    }
    return (
      <BibleConceptAtlas
        key={`${BIBLICAL_ROUTE}?${atlasPageKey('infernal-codex', DEMONOLOGY_ARTICLE_IDS)}`}
        onBack={goHome}
        onNavigate={goPortal}
        initialSection="infernal-codex"
      />
    );
  }

  if (path !== '/' && !portals.some((p) => p.path === path)) {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', '/');
    }
  }

  homeView = true;
  return <HomePage onNavigate={goPortal} onOpenSettings={goSettings} />;
  }
}
