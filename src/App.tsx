import { lazy, Suspense, useEffect, useState } from 'react';
import { Lock, Menu, X } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import { ShimmerButton } from './components/ui/MotionPrimitives';
import type {
  AppStatePayload,
  CardFinish,
  CardOrder,
  CardServiceItem,
  CustomerReview,
  ExtraLink,
  HardwareFormFactor,
  HospitalityVenueMode,
  NfcCardConfig,
  SocialPlatformId,
} from './types';
import { calculateOrderPricing } from './types';
import { hydrateMergedState, safeParseJson, saveLocalState } from './lib/storage';
import { LandingAndBuilder } from './components/LandingAndBuilder';
import { TapDemoView } from './components/TapDemoView';
import { HospitalityView } from './components/HospitalityView';

const SentimentDashboardView = lazy(() =>
  import('./components/SentimentDashboardView').then((m) => ({
    default: m.SentimentDashboardView,
  }))
);
const AdminPanelView = lazy(() =>
  import('./components/AdminPanelView').then((m) => ({
    default: m.AdminPanelView,
  }))
);

type AppView = 'builder' | 'hospitality' | 'tap-demo' | 'dashboard' | 'admin';

const NAV_ITEMS: Array<{ id: Exclude<AppView, 'admin'>; label: string }> = [
  { id: 'builder', label: 'Card Builder' },
  { id: 'hospitality', label: 'Restaurants & Hotels' },
  { id: 'tap-demo', label: 'Tap Demo' },
  { id: 'dashboard', label: 'Dashboard' },
];

function getInitialViewFromHash(): AppView {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (hash === 'hospitality' || hash === 'restaurants' || hash === 'hotels') return 'hospitality';
  if (hash === 'tap-demo' || hash === 'demo') return 'tap-demo';
  if (hash === 'dashboard' || hash === 'analytics') return 'dashboard';
  if (hash === 'admin') return 'admin';
  return 'builder';
}

export default function App() {
  const [view, setView] = useState<AppView>(getInitialViewFromHash);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const [state, setState] = useState<AppStatePayload | null>(null);
  const [activeCardId, setActiveCardId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const updateStateAndPersist = (updater: (prev: AppStatePayload) => AppStatePayload) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveLocalState(next);
      return next;
    });
  };

  const fetchState = async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    let serverData: AppStatePayload | null = null;
    try {
      const response = await fetch('/api/state');
      const parsed = await safeParseJson<AppStatePayload>(response);
      if (parsed.ok && parsed.data && Array.isArray(parsed.data.cards)) {
        serverData = parsed.data;
      }
    } catch {
      // Gracefully fall back to localStorage / seed state when backend is unavailable.
    }

    const hydrated = hydrateMergedState(serverData);
    saveLocalState(hydrated);
    setState(hydrated);
    if (hydrated.cards.length > 0) {
      setActiveCardId((prev) => prev || hydrated.cards[0].id);
    }
    if (!silent) {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  useEffect(() => {
    const onHashChange = () => setView(getInitialViewFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navigateTo = (nextView: AppView) => {
    setView(nextView);
    setMobileMenuOpen(false);
    const targetHash = nextView === 'builder' ? '' : `#${nextView}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash || window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfigureHospitalityInBuilder = (venue: HospitalityVenueMode) => {
    const hospitalityCard =
      state?.cards.find((c) => c.id === 'card_saffron_bistro') ??
      state?.cards.find((c) =>
        c.category.toLowerCase().includes(venue === 'hotel' ? 'hotel' : 'restaurant')
      );
    if (hospitalityCard) {
      setActiveCardId(hospitalityCard.id);
    }
    navigateTo('builder');
    setTimeout(() => {
      document.getElementById('configurator')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const handleHospitalityInquiry = async (inq: {
    venueName: string;
    venueType: HospitalityVenueMode;
    tableCount: number;
    hardwareLabel: string;
    contactName: string;
    contactPhone: string;
    contactEmail: string;
    city: string;
    notes: string;
  }): Promise<CardOrder> => {
    const cardId = `card_hosp_${Date.now()}`;
    return handlePlaceOrder({
      cardId,
      businessName: inq.venueName,
      category: inq.venueType === 'hotel' ? 'Hotel & Hospitality' : 'Restaurant & Fine Dining',
      tagline:
        inq.venueType === 'hotel'
          ? 'Smart in-room NFC concierge, dining, housekeeping & reviews.'
          : 'On-table NFC menu, ordering, waiter call, instant bill pay & Google reviews.',
      cardPhone: inq.contactPhone,
      cardEmail: inq.contactEmail,
      location: inq.city,
      googleReviewUrl: `https://g.page/r/${inq.venueName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}/review`,
      hardwareType: 'restaurant-table-card',
      finish: 'obsidian-metal',
      accentColor: '#1D4ED8',
      extraLinks: [
        { id: `lnk_menu_${Date.now()}`, platform: 'menu', label: 'Digital Menu', url: 'https://tapwithdev.in/menu', enabled: true },
        { id: `lnk_upi_${Date.now()}`, platform: 'upi', label: 'Pay Bill (UPI)', url: 'https://tapwithdev.in/pay', enabled: true },
        { id: `lnk_wa_${Date.now()}`, platform: 'whatsapp', label: 'WhatsApp Desk', url: `https://wa.me/${inq.contactPhone.replace(/[^0-9]/g, '')}`, enabled: true },
      ],
      premiumUpgrade: true,
      aiReviewAssistantEnabled: true,
      quantity: Math.min(100, Math.max(1, inq.tableCount)),
      contactName: inq.contactName,
      contactEmail: inq.contactEmail,
      contactPhone: inq.contactPhone,
      shippingCity: inq.city,
      designNotes: `[${inq.hardwareLabel}] ${inq.notes}`,
    });
  };

  const handleOrderCardCta = () => {
    setMobileMenuOpen(false);
    if (view !== 'builder') {
      setView('builder');
      setTimeout(() => {
        document.getElementById('configurator')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById('configurator')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSaveCard = async (card: NfcCardConfig) => {
    let saved: NfcCardConfig = {
      ...card,
      updatedAt: new Date().toISOString(),
    };

    try {
      const response = await fetch('/api/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(card),
      });
      const parsed = await safeParseJson<{ card: NfcCardConfig }>(response);
      if (parsed.ok && parsed.data?.card) {
        saved = parsed.data.card;
      } else if (parsed.status === 400 && parsed.error) {
        throw new Error(parsed.error);
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('required')) {
        throw err;
      }
      // Keep client-side save resilient when offline or on static hosting.
    }

    updateStateAndPersist((prev) => {
      const exists = prev.cards.some((c) => c.id === saved.id);
      const cards = exists
        ? prev.cards.map((c) => (c.id === saved.id ? saved : c))
        : [saved, ...prev.cards];
      return { ...prev, cards };
    });
    setActiveCardId(saved.id);
  };

  const handlePlaceOrder = async (payload: {
    cardId: string;
    businessName: string;
    category: string;
    tagline: string;
    aboutBio?: string;
    cardPhone?: string;
    cardEmail?: string;
    location?: string;
    googleReviewUrl: string;
    hardwareType?: HardwareFormFactor;
    finish: CardFinish;
    accentColor: string;
    extraLinks: ExtraLink[];
    services?: CardServiceItem[];
    premiumUpgrade: boolean;
    aiReviewAssistantEnabled: boolean;
    quantity: number;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    shippingCity: string;
    designNotes: string;
  }): Promise<CardOrder> => {
    const now = new Date().toISOString();
    const enabledLinks = payload.extraLinks.filter((l) => l.enabled);
    const hardwareType = payload.hardwareType ?? 'review-card';

    let order: CardOrder = {
      id: `ord_twd_${Math.floor(1050 + Math.random() * 8900)}`,
      cardId: payload.cardId,
      businessName: payload.businessName,
      contactName: payload.contactName,
      contactEmail: payload.contactEmail,
      contactPhone: payload.contactPhone,
      shippingCity: payload.shippingCity || 'India',
      hardwareType,
      finish: payload.finish,
      quantity: payload.quantity,
      extraLinks: enabledLinks,
      premiumUpgrade: payload.premiumUpgrade,
      designNotes: payload.designNotes,
      pricing: calculateOrderPricing(
        enabledLinks.length,
        payload.quantity,
        payload.premiumUpgrade,
        hardwareType
      ),
      status: payload.premiumUpgrade ? 'In Design' : 'Confirmed',
      createdAt: now,
    };

    let savedCard: NfcCardConfig = {
      id: payload.cardId,
      slug:
        payload.businessName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'tapwithdev-card',
      businessName: payload.businessName,
      category: payload.category,
      tagline: payload.tagline,
      aboutBio: payload.aboutBio,
      contactPhone: payload.cardPhone,
      contactEmail: payload.cardEmail,
      location: payload.location,
      googleReviewUrl: payload.googleReviewUrl,
      hardwareType,
      finish: payload.finish,
      accentColor: payload.accentColor,
      extraLinks: payload.extraLinks,
      services: payload.services,
      premiumUpgrade: payload.premiumUpgrade,
      aiReviewAssistantEnabled: payload.aiReviewAssistantEnabled,
      createdAt: now,
      updatedAt: now,
    };

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const parsed = await safeParseJson<{ order: CardOrder; card: NfcCardConfig }>(response);
      if (parsed.ok && parsed.data?.order && parsed.data?.card) {
        order = parsed.data.order;
        savedCard = parsed.data.card;
      } else if (parsed.status === 400 && parsed.error) {
        throw new Error(parsed.error);
      }
    } catch (err) {
      if (err instanceof Error && (err.message.includes('required') || err.message.includes('email'))) {
        throw err;
      }
    }

    updateStateAndPersist((prev) => {
      const exists = prev.cards.some((c) => c.id === savedCard.id);
      const cards = exists
        ? prev.cards.map((c) => (c.id === savedCard.id ? savedCard : c))
        : [savedCard, ...prev.cards];
      return {
        ...prev,
        cards,
        orders: [order, ...prev.orders],
      };
    });
    setActiveCardId(savedCard.id);
    return order;
  };

  const handleRecordTap = async (cardId: string, channel: 'review' | SocialPlatformId) => {
    let event = {
      id: `tap_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      cardId,
      channel,
      timestamp: new Date().toISOString(),
    };
    try {
      const response = await fetch('/api/taps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId, channel }),
      });
      const parsed = await safeParseJson<{ event: typeof event }>(response);
      if (parsed.ok && parsed.data?.event) {
        event = parsed.data.event;
      }
    } catch {
      // Non-blocking telemetry fallback
    }
    updateStateAndPersist((prev) => ({
      ...prev,
      tapEvents: [event, ...prev.tapEvents].slice(0, 500),
    }));
  };

  const handleReviewSubmitted = (review: CustomerReview) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      reviews: [review, ...prev.reviews],
      tapEvents: [
        {
          id: `tap_local_${Date.now()}`,
          cardId: review.cardId,
          channel: 'review' as const,
          timestamp: review.createdAt,
        },
        ...prev.tapEvents,
      ].slice(0, 500),
    }));
  };

  const handleReviewUpdated = (updated: CustomerReview) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)),
    }));
  };

  const activeCard =
    state?.cards.find((c) => c.id === activeCardId) ?? state?.cards[0] ?? null;

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-zinc-950">
      {/* Floating Frosted Glass Navbar (Aceternity / 21st.dev inspired) */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'py-2 px-3 sm:px-6'
            : 'border-b border-zinc-200/80 glass-nav'
        }`}
      >
        <div
          className={`max-w-7xl mx-auto flex items-center justify-between gap-6 transition-all duration-300 ${
            scrolled
              ? 'h-14 px-4 sm:px-5 rounded-2xl glass-nav border border-zinc-200/90 shadow-[0_12px_36px_-18px_rgba(9,9,11,0.28)]'
              : 'h-16 px-6 lg:px-8'
          }`}
        >
          {/* Zone 1: Custom NFC emblem + wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('builder')}
            className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-zinc-950 whitespace-nowrap shrink-0 group"
          >
            <span className="w-7 h-7 rounded-lg bg-zinc-950 flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105">
              <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                <path
                  d="M6.5 17a9 9 0 019-9m-6 9a6 6 0 016-6m-3 6a3 3 0 013-3"
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
                <circle cx="15.5" cy="17" r="1.5" fill="#FFFFFF" />
              </svg>
            </span>
            <span>TapwithDev</span>
          </button>

          {/* Zone 2: Pill nav with animated sliding active indicator */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-zinc-100/80 border border-zinc-200/80 text-xs font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`relative px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-zinc-950' : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-[0_2px_8px_-2px_rgba(0,0,0,0.12)] border border-zinc-200/80"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Shimmer primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <ShimmerButton
              type="button"
              variant="obsidian"
              onClick={handleOrderCardCta}
              className="hidden sm:inline-flex px-4 py-2 text-xs whitespace-nowrap shrink-0"
            >
              Order Card
            </ShimmerButton>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 text-zinc-700 hover:text-zinc-950 rounded-md"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden mt-2 mx-auto max-w-7xl rounded-2xl border border-zinc-200 bg-white/95 backdrop-blur-md px-4 py-4 space-y-1.5 shadow-lg">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`block w-full text-left px-3.5 py-2.5 text-sm font-medium rounded-xl ${
                  view === item.id
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {item.label}
              </button>
            ))}
            <ShimmerButton
              type="button"
              variant="cobalt"
              onClick={handleOrderCardCta}
              className="w-full mt-2 px-4 py-2.5 text-sm"
            >
              Order Card
            </ShimmerButton>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {loading && (
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-20 space-y-6">
            <div className="h-10 w-80 bg-zinc-200/70 rounded-lg animate-pulse" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="h-72 bg-zinc-200/50 rounded-xl animate-pulse" />
              <div className="h-72 bg-zinc-200/50 rounded-xl animate-pulse" />
            </div>
          </div>
        )}

        {!loading && state && activeCard && (
          <>
            {view === 'builder' && (
              <LandingAndBuilder
                key={activeCard.id}
                activeCard={activeCard}
                onSaveCard={handleSaveCard}
                onPlaceOrder={handlePlaceOrder}
                onOpenHospitality={() => navigateTo('hospitality')}
                onOpenTapDemo={() => navigateTo('tap-demo')}
                onOpenDashboard={() => navigateTo('dashboard')}
              />
            )}

            {view === 'hospitality' && (
              <HospitalityView
                cards={state.cards}
                onReviewSubmitted={handleReviewSubmitted}
                onConfigureInBuilder={handleConfigureHospitalityInBuilder}
                onOrderInquiry={handleHospitalityInquiry}
                onOpenDashboard={() => navigateTo('dashboard')}
              />
            )}

            {view === 'tap-demo' && (
              <TapDemoView
                cards={state.cards}
                activeCard={activeCard}
                onSelectCard={setActiveCardId}
                onRecordTap={handleRecordTap}
                onReviewSubmitted={handleReviewSubmitted}
                onOpenHospitality={() => navigateTo('hospitality')}
                onOpenDashboard={() => navigateTo('dashboard')}
              />
            )}

            {view === 'dashboard' && (
              <Suspense
                fallback={
                  <div className="max-w-7xl mx-auto px-6 lg:px-8 py-20 space-y-6">
                    <div className="h-9 w-72 bg-zinc-200/70 rounded-lg animate-pulse" />
                    <div className="h-80 bg-zinc-200/50 rounded-xl animate-pulse" />
                  </div>
                }
              >
                <SentimentDashboardView
                  cards={state.cards}
                  orders={state.orders}
                  reviews={state.reviews}
                  tapEvents={state.tapEvents}
                  activeCardId={activeCard.id}
                  onSelectCard={setActiveCardId}
                  onReviewUpdated={handleReviewUpdated}
                  onOpenTapDemo={() => navigateTo('tap-demo')}
                />
              </Suspense>
            )}

            {view === 'admin' && (
              <Suspense
                fallback={
                  <div className="max-w-7xl mx-auto px-6 lg:px-8 py-20">
                    <div className="h-72 bg-zinc-200/50 rounded-xl animate-pulse" />
                  </div>
                }
              >
                <AdminPanelView
                  onBackToSite={() => navigateTo('builder')}
                  onOrdersChanged={() => fetchState(true)}
                />
              </Suspense>
            )}
          </>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-zinc-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-base font-bold tracking-tight text-zinc-950">
              TapwithDev
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Smart NFC Business Cards, Review Standees & AI Sentiment Analytics
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-600">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className="hover:text-zinc-950 transition-colors whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
            {/* Discreet hidden admin portal trigger */}
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              aria-label="Admin Console"
              title="Admin Console"
              className="inline-flex items-center gap-1 text-[11px] text-zinc-300 hover:text-zinc-500 transition-colors whitespace-nowrap"
            >
              <Lock className="w-3 h-3" />
              <span>·</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
}
