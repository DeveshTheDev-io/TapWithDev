import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type {
  AppStatePayload,
  CardFinish,
  CardOrder,
  CustomerReview,
  ExtraLink,
  NfcCardConfig,
  SocialPlatformId,
} from './types';
import { LandingAndBuilder } from './components/LandingAndBuilder';
import { TapDemoView } from './components/TapDemoView';
import { SentimentDashboardView } from './components/SentimentDashboardView';
import { ArchitectureView } from './components/ArchitectureView';

type AppView = 'builder' | 'tap-demo' | 'dashboard' | 'architecture';

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'builder', label: 'Card Builder' },
  { id: 'tap-demo', label: 'Tap Demo' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'architecture', label: 'Architecture' },
];

export default function App() {
  const [view, setView] = useState<AppView>('builder');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [state, setState] = useState<AppStatePayload | null>(null);
  const [activeCardId, setActiveCardId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchState = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch('/api/state');
      if (!response.ok) {
        throw new Error('Could not connect to TapwithDev backend service.');
      }
      const data = (await response.json()) as AppStatePayload;
      setState(data);
      if (data.cards.length > 0) {
        setActiveCardId((prev) => prev || data.cards[0].id);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load application data.');
    } finally {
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
    const response = await fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(card),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to save NFC card profile.');
    }
    const saved = data.card as NfcCardConfig;
    setState((prev) => {
      if (!prev) return prev;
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
    googleReviewUrl: string;
    finish: CardFinish;
    accentColor: string;
    extraLinks: ExtraLink[];
    premiumUpgrade: boolean;
    aiReviewAssistantEnabled: boolean;
    quantity: number;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    shippingCity: string;
    designNotes: string;
  }): Promise<CardOrder> => {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to place NFC card order.');
    }
    const order = data.order as CardOrder;
    const savedCard = data.card as NfcCardConfig;

    setState((prev) => {
      if (!prev) return prev;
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
    try {
      const response = await fetch('/api/taps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId, channel }),
      });
      if (!response.ok) return;
      const data = await response.json();
      setState((prev) =>
        prev ? { ...prev, tapEvents: [data.event, ...prev.tapEvents] } : prev
      );
    } catch {
      // Ignore non-blocking telemetry failure
    }
  };

  const handleReviewSubmitted = (review: CustomerReview) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            reviews: [review, ...prev.reviews],
            tapEvents: [
              {
                id: `tap_local_${Date.now()}`,
                cardId: review.cardId,
                channel: 'review',
                timestamp: review.createdAt,
              },
              ...prev.tapEvents,
            ],
          }
        : prev
    );
  };

  const handleReviewUpdated = (updated: CustomerReview) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            reviews: prev.reviews.map((r) => (r.id === updated.id ? updated : r)),
          }
        : prev
    );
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

        {!loading && loadError && (
          <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-4">
            <h2 className="font-display text-2xl font-semibold text-zinc-950">
              Unable to load TapwithDev workspace
            </h2>
            <p className="text-sm text-zinc-600">{loadError}</p>
            <button
              type="button"
              onClick={fetchState}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors"
            >
              Retry Connection
            </button>
          </div>
        )}

        {!loading && !loadError && state && activeCard && (
          <>
            {view === 'builder' && (
              <LandingAndBuilder
                key={activeCard.id}
                activeCard={activeCard}
                onSaveCard={handleSaveCard}
                onPlaceOrder={handlePlaceOrder}
                onOpenTapDemo={() => navigateTo('tap-demo')}
                onOpenDashboard={() => navigateTo('dashboard')}
                onOpenArchitecture={() => navigateTo('architecture')}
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

            {view === 'architecture' && <ArchitectureView />}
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
              Sister brand of Cosmic Dev AI Agency · Smart NFC Review Cards & AI Sentiment Analytics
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
          </div>
        </div>
      </footer>
    </div>
  );
}
