import { useEffect, useState } from 'react';
import { Lock, Menu, X } from 'lucide-react';
import type {
  AppStatePayload,
  CardFinish,
  CardOrder,
  CardServiceItem,
  CustomerReview,
  ExtraLink,
  HardwareFormFactor,
  NfcCardConfig,
  SocialPlatformId,
} from './types';
import { calculateOrderPricing } from './types';
import { hydrateMergedState, safeParseJson, saveLocalState } from './lib/storage';
import { LandingAndBuilder } from './components/LandingAndBuilder';
import { TapDemoView } from './components/TapDemoView';
import { SentimentDashboardView } from './components/SentimentDashboardView';
import { AdminPanelView } from './components/AdminPanelView';

type AppView = 'builder' | 'tap-demo' | 'dashboard' | 'admin';

const NAV_ITEMS: Array<{ id: Exclude<AppView, 'admin'>; label: string }> = [
  { id: 'builder', label: 'Card Builder' },
  { id: 'tap-demo', label: 'Tap Demo' },
  { id: 'dashboard', label: 'Dashboard' },
];

export default function App() {
  const [view, setView] = useState<AppView>('builder');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const navigateTo = (nextView: AppView) => {
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-zinc-950">
      {/* Exact 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single clean wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('builder')}
            className="font-display text-xl font-bold tracking-tight text-zinc-950 whitespace-nowrap shrink-0"
          >
            TapwithDev
          </button>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-zinc-950 text-zinc-950'
                      : 'border-transparent text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleOrderCardCta}
              className="hidden sm:inline-flex px-4 py-2 text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Order Card
            </button>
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
          <div className="md:hidden border-t border-zinc-200 bg-white px-6 py-4 space-y-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`block w-full text-left px-3 py-2 text-sm font-medium rounded-md ${
                  view === item.id
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleOrderCardCta}
              className="w-full mt-2 px-4 py-2.5 text-sm font-medium text-white bg-zinc-950 rounded-lg"
            >
              Order Card
            </button>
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
                onOpenTapDemo={() => navigateTo('tap-demo')}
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
                onOpenDashboard={() => navigateTo('dashboard')}
              />
            )}

            {view === 'dashboard' && (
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
            )}

            {view === 'admin' && (
              <AdminPanelView
                onBackToSite={() => navigateTo('builder')}
                onOrdersChanged={() => fetchState(true)}
              />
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
  );
}
