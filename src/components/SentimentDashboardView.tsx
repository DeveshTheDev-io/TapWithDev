import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Loader2,
  MessageSquareReply,
  MonitorSmartphone,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import type {
  CardOrder,
  CustomerReview,
  ExecutiveInsights,
  NfcCardConfig,
  SentimentLabel,
  TapEvent,
} from '../types';
import { formatInr, formatShortDate, HARDWARE_CATALOG } from '../constants';
import { safeParseJson } from '../lib/storage';
import { DevicePreviewStudio } from './DevicePreviewStudio';

interface SentimentDashboardViewProps {
  cards: NfcCardConfig[];
  orders: CardOrder[];
  reviews: CustomerReview[];
  tapEvents: TapEvent[];
  activeCardId: string;
  onSelectCard: (cardId: string) => void;
  onReviewUpdated: (review: CustomerReview) => void;
  onOpenTapDemo: () => void;
}

const SENTIMENT_COLORS: Record<SentimentLabel, string> = {
  positive: '#16A34A',
  neutral: '#D97706',
  negative: '#DC2626',
};

export function SentimentDashboardView({
  cards,
  orders,
  reviews,
  tapEvents,
  activeCardId,
  onSelectCard,
  onReviewUpdated,
  onOpenTapDemo,
}: SentimentDashboardViewProps) {
  const [dashboardTab, setDashboardTab] = useState<'screens' | 'analytics'>('screens');
  const [scope, setScope] = useState<'active' | 'all'>('active');
  const [sentimentFilter, setSentimentFilter] = useState<'all' | SentimentLabel>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const activeCard = cards.find((c) => c.id === activeCardId) ?? cards[0];

  // Executive insights state
  const [insights, setInsights] = useState<ExecutiveInsights | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  // Per-review AI reply drafting state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [draftingReplyId, setDraftingReplyId] = useState<string | null>(null);
  const [publishingReplyId, setPublishingReplyId] = useState<string | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);

  const scopedReviews = useMemo(
    () => (scope === 'active' ? reviews.filter((r) => r.cardId === activeCardId) : reviews),
    [reviews, scope, activeCardId]
  );

  const scopedTaps = useMemo(
    () => (scope === 'active' ? tapEvents.filter((t) => t.cardId === activeCardId) : tapEvents),
    [tapEvents, scope, activeCardId]
  );

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedReviews.filter((r) => {
      if (sentimentFilter !== 'all' && r.sentiment.label !== sentimentFilter) return false;
      if (!q) return true;
      return (
        r.customerName.toLowerCase().includes(q) ||
        r.reviewText.toLowerCase().includes(q) ||
        r.sentiment.topics.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [scopedReviews, sentimentFilter, searchQuery]);

  const metrics = useMemo(() => {
    const totalReviews = scopedReviews.length;
    const avgRating =
      totalReviews > 0
        ? scopedReviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews
        : 0;
    const positiveCount = scopedReviews.filter((r) => r.sentiment.label === 'positive').length;
    const neutralCount = scopedReviews.filter((r) => r.sentiment.label === 'neutral').length;
    const negativeCount = scopedReviews.filter((r) => r.sentiment.label === 'negative').length;
    const positiveRate = totalReviews > 0 ? Math.round((positiveCount / totalReviews) * 100) : 0;
    const aiAssistedRate =
      totalReviews > 0
        ? Math.round((scopedReviews.filter((r) => r.aiAssisted).length / totalReviews) * 100)
        : 0;

    return {
      totalTaps: scopedTaps.length,
      totalReviews,
      avgRating,
      positiveCount,
      neutralCount,
      negativeCount,
      positiveRate,
      aiAssistedRate,
    };
  }, [scopedReviews, scopedTaps]);

  const sentimentBreakdownData = useMemo(
    () => [
      { name: 'Positive', count: metrics.positiveCount, fill: SENTIMENT_COLORS.positive },
      { name: 'Neutral', count: metrics.neutralCount, fill: SENTIMENT_COLORS.neutral },
      { name: 'Negative', count: metrics.negativeCount, fill: SENTIMENT_COLORS.negative },
    ],
    [metrics]
  );

  const channelTapData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ev of scopedTaps) {
      counts.set(ev.channel, (counts.get(ev.channel) ?? 0) + 1);
    }
    const labels: Record<string, string> = {
      review: 'Review Page',
      call: 'Call',
      whatsapp: 'WhatsApp',
      email: 'Email',
      instagram: 'Instagram',
      website: 'Website',
      youtube: 'YouTube',
      twitter: 'X / Twitter',
      facebook: 'Facebook',
      linkedin: 'LinkedIn',
      github: 'GitHub',
      telegram: 'Telegram',
      discord: 'Discord',
      paypal: 'PayPal',
      snapchat: 'Snapchat',
      skype: 'Skype',
      reddit: 'Reddit',
      gdrive: 'G Drive',
      dropbox: 'Dropbox',
      pinterest: 'Pinterest',
      behance: 'Behance',
      flipkart: 'Flipkart',
      indiamart: 'IndiaMart',
      justdial: 'Justdial',
      amazon: 'Amazon',
      meesho: 'Meesho',
      pdf: 'PDF',
      menu: 'Digital Menu',
      upi: 'UPI Pay',
      maps: 'Find Us',
      catalog: 'PDF Catalog',
      portfolio: 'Portfolio',
      paytm: 'Paytm',
      phonepe: 'PhonePe',
      gpay: 'G Pay',
      spotify: 'Spotify',
      makemytrip: 'MakeMyTrip',
      agoda: 'Agoda',
      tripadvisor: 'TripAdvisor',
      goibibo: 'Goibibo',
      oyo: 'OYO',
      linktree: 'Linktree',
      fiverr: 'Fiverr',
      booking: 'Booking.com',
      custom: 'Custom Link',
    };
    return Array.from(counts.entries())
      .map(([key, taps]) => ({
        channel: labels[key] ?? key,
        taps,
      }))
      .sort((a, b) => b.taps - a.taps);
  }, [scopedTaps]);

  const topicStats = useMemo(() => {
    const map = new Map<string, { total: number; scoreSum: number }>();
    for (const review of scopedReviews) {
      for (const topic of review.sentiment.topics) {
        const entry = map.get(topic) ?? { total: 0, scoreSum: 0 };
        entry.total += 1;
        entry.scoreSum += review.sentiment.score;
        map.set(topic, entry);
      }
    }
    return Array.from(map.entries())
      .map(([topic, data]) => ({
        topic,
        mentions: data.total,
        avgScore: data.scoreSum / data.total,
      }))
      .sort((a, b) => b.mentions - a.mentions)
      .slice(0, 6);
  }, [scopedReviews]);

  const handleGenerateInsights = async () => {
    setInsightsError(null);
    setLoadingInsights(true);
    try {
      const response = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: scope === 'active' ? activeCardId : undefined,
          reviews: scopedReviews,
        }),
      });
      const parsed = await safeParseJson<{ insights: ExecutiveInsights }>(response);
      if (!parsed.ok || !parsed.data?.insights) {
        throw new Error(parsed.error || 'Failed to generate AI executive summary.');
      }
      setInsights(parsed.data.insights);
    } catch (err) {
      setInsightsError(err instanceof Error ? err.message : 'Unable to generate AI briefing.');
    } finally {
      setLoadingInsights(false);
    }
  };

  const handleDraftReply = async (review: CustomerReview) => {
    setReplyError(null);
    setDraftingReplyId(review.id);
    try {
      const response = await fetch('/api/ai/suggest-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: review.businessName,
          customerName: review.customerName,
          reviewText: review.reviewText,
          rating: review.rating,
          sentimentLabel: review.sentiment.label,
        }),
      });
      const parsed = await safeParseJson<{ reply: string }>(response);
      if (!parsed.ok || !parsed.data?.reply) {
        throw new Error(parsed.error || 'Could not draft owner reply.');
      }
      setReplyDrafts((prev) => ({ ...prev, [review.id]: parsed.data!.reply }));
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'Unable to generate reply.');
    } finally {
      setDraftingReplyId(null);
    }
  };

  const handlePublishReply = async (reviewId: string) => {
    const ownerReply = (replyDrafts[reviewId] ?? '').trim();
    if (!ownerReply) return;
    setReplyError(null);
    setPublishingReplyId(reviewId);
    const existing = reviews.find((r) => r.id === reviewId);
    const fallbackUpdated: CustomerReview | null = existing
      ? { ...existing, ownerReply, repliedAt: new Date().toISOString() }
      : null;

    try {
      const response = await fetch(`/api/reviews/${reviewId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ownerReply }),
      });
      const parsed = await safeParseJson<{ review: CustomerReview }>(response);
      if (parsed.ok && parsed.data?.review && existing) {
        onReviewUpdated({ ...existing, ...parsed.data.review });
      } else if (fallbackUpdated) {
        onReviewUpdated(fallbackUpdated);
      }
      setReplyDrafts((prev) => {
        const next = { ...prev };
        delete next[reviewId];
        return next;
      });
    } catch {
      if (fallbackUpdated) {
        onReviewUpdated(fallbackUpdated);
      }
      setReplyDrafts((prev) => {
        const next = { ...prev };
        delete next[reviewId];
        return next;
      });
    } finally {
      setPublishingReplyId(null);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-6 lg:px-8 py-12 lg:py-16 space-y-10">
      {/* Header & Workspace Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-zinc-200">
        <div>
          <p className="text-xs font-medium text-zinc-500">
            AI Review Page Multi-Device Demo & Live Sentiment Workspace
          </p>
          <h1 className="mt-2 font-display text-3xl lg:text-4xl font-semibold tracking-tight text-zinc-950">
            TapwithDev Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 rounded-lg bg-zinc-100 border border-zinc-200">
            <button
              type="button"
              onClick={() => setDashboardTab('screens')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                dashboardTab === 'screens'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <MonitorSmartphone className="w-3.5 h-3.5" />
              AI Review Page Previews
            </button>
            <button
              type="button"
              onClick={() => setDashboardTab('analytics')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                dashboardTab === 'analytics'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Sentiment & Orders
            </button>
          </div>

          {(dashboardTab === 'screens' || scope === 'active') && (
            <select
              aria-label="Select business card"
              value={activeCardId}
              onChange={(e) => {
                onSelectCard(e.target.value);
                setInsights(null);
              }}
              className="px-3.5 py-2 text-xs font-medium text-zinc-900 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
            >
              {cards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.businessName}
                </option>
              ))}
            </select>
          )}

          {dashboardTab === 'analytics' && (
            <>
              <div className="inline-flex items-center p-1 rounded-lg bg-zinc-100 border border-zinc-200">
                <button
                  type="button"
                  onClick={() => setScope('active')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    scope === 'active'
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  Selected Card
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    scope === 'all'
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  All Businesses
                </button>
              </div>

              <button
                type="button"
                onClick={handleGenerateInsights}
                disabled={loadingInsights || scopedReviews.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {loadingInsights ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Analyzing Reviews...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate AI Briefing
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {dashboardTab === 'screens' && activeCard && (
        <DevicePreviewStudio card={activeCard} onOpenTapDemo={onOpenTapDemo} />
      )}

      {dashboardTab === 'analytics' && (
        <>

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <p className="text-xs text-zinc-500">Total NFC Taps</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
            {metrics.totalTaps}
          </p>
          <p className="mt-1 text-xs text-zinc-500">All card channels</p>
        </div>
        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <p className="text-xs text-zinc-500">Verified Reviews</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
            {metrics.totalReviews}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {metrics.aiAssistedRate}% AI-assisted
          </p>
        </div>
        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <p className="text-xs text-zinc-500">Average Rating</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
            {metrics.avgRating.toFixed(1)}
            <span className="text-sm font-normal text-zinc-400"> / 5.0</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500">Across live reviews</p>
        </div>
        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <p className="text-xs text-zinc-500">Positive Sentiment</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {metrics.positiveRate}%
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {metrics.positiveCount} positive · {metrics.neutralCount} neutral
          </p>
        </div>
        <div className="p-5 rounded-xl border border-zinc-200 bg-white col-span-2 lg:col-span-1">
          <p className="text-xs text-zinc-500">Needs Attention</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-red-700 tabular-nums">
            {metrics.negativeCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Negative reviews flagged</p>
        </div>
      </div>

      {/* Live AI Executive Briefing Panel */}
      {insightsError && (
        <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {insightsError}
        </p>
      )}

      {insights && (
        <div className="p-6 sm:p-7 rounded-xl border border-zinc-900 bg-zinc-950 text-white space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-800">
            <div>
              <p className="text-xs font-mono text-zinc-400">
                Gemini AI Executive Sentiment Briefing
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-white">
                {insights.headline}
              </h2>
            </div>
            <span className="text-xs font-mono text-zinc-400">
              Updated {formatShortDate(insights.generatedAt)}
            </span>
          </div>

          <p className="text-sm text-zinc-300 leading-relaxed">{insights.summary}</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div>
              <p className="text-xs font-semibold text-emerald-400">Top Strengths</p>
              <ul className="mt-2.5 space-y-2 text-xs text-zinc-300">
                {insights.topStrengths.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-400">Operational Watch Areas</p>
              <ul className="mt-2.5 space-y-2 text-xs text-zinc-300">
                {insights.watchAreas.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold text-blue-400">Recommended Actions</p>
              <ul className="mt-2.5 space-y-2 text-xs text-zinc-300">
                {insights.recommendedActions.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-950">
                Sentiment Distribution
              </h2>
              <p className="text-xs text-zinc-500">Classified reviews by polarity label</p>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sentimentBreakdownData}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#52525B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#71717A' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#F4F4F5' }}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E4E4E7',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {sentimentBreakdownData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-950">
                NFC Card Channel Engagement
              </h2>
              <p className="text-xs text-zinc-500">
                Tap distribution across Google Reviews and attached extra social links
              </p>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={channelTapData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#71717A' }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="channel"
                  width={96}
                  tick={{ fontSize: 12, fill: '#27272A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F4F4F5' }}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E4E4E7',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="taps" fill="#1D4ED8" radius={[0, 6, 6, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Topic Sentiment Table + Live Review Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Topic Sentiment Breakdown */}
        <div className="lg:col-span-4 p-6 rounded-xl border border-zinc-200 bg-white space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-950">
              Topic Polarity Index
            </h2>
            <p className="text-xs text-zinc-500">
              Average Gemini polarity score (-1.00 to +1.00) by recurring theme
            </p>
          </div>

          {topicStats.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4">
              Submit a customer review in Tap Demo to populate live topic metrics.
            </p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {topicStats.map((item) => (
                <div key={item.topic} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">{item.topic}</p>
                    <p className="text-xs text-zinc-500 tabular-nums">
                      {item.mentions} mention{item.mentions > 1 ? 's' : ''}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                      item.avgScore >= 0.25
                        ? 'text-emerald-700'
                        : item.avgScore <= -0.15
                          ? 'text-red-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {item.avgScore >= 0 ? '+' : ''}
                    {item.avgScore.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Real-Time Review Feed & AI Reply Composer */}
        <div className="lg:col-span-8 p-6 rounded-xl border border-zinc-200 bg-white space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-100">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-950">
                Live Review Stream ({filteredReviews.length})
              </h2>
              <p className="text-xs text-zinc-500">
                Filter by sentiment or draft owner replies with Gemini AI
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search reviews or topics..."
                  className="pl-8 pr-3 py-1.5 text-xs text-zinc-900 bg-[#FAFAFA] border border-zinc-200 rounded-md focus:outline-none focus:border-[#1D4ED8] w-48"
                />
              </div>

              <div className="inline-flex items-center p-0.5 rounded-md bg-zinc-100 border border-zinc-200">
                {(['all', 'positive', 'neutral', 'negative'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSentimentFilter(tab)}
                    className={`px-2.5 py-1 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap ${
                      sentimentFilter === tab
                        ? 'bg-white text-zinc-950 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {replyError && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {replyError}
            </p>
          )}

          {filteredReviews.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-zinc-600">
                No reviews match the current filter yet.
              </p>
              <button
                type="button"
                onClick={onOpenTapDemo}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors"
              >
                Submit a Live Test Review
              </button>
            </div>
          ) : (
            <div className="divide-y divide-zinc-200">
              {filteredReviews.map((review) => {
                const draftText = replyDrafts[review.id];
                return (
                  <article key={review.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
                        <span className="font-semibold text-zinc-950 text-sm">
                          {review.customerName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono text-zinc-800 tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {review.rating}.0
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-medium capitalize ${
                            review.sentiment.label === 'positive'
                              ? 'text-emerald-700'
                              : review.sentiment.label === 'negative'
                                ? 'text-red-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {review.sentiment.label} ({review.sentiment.score >= 0 ? '+' : ''}
                          {review.sentiment.score.toFixed(2)})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{review.sentiment.emotion}</span>
                        {review.aiAssisted && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>AI-Assisted Draft</span>
                          </>
                        )}
                      </div>
                      <span className="text-xs font-mono text-zinc-400 tabular-nums">
                        {formatShortDate(review.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm text-zinc-800 leading-relaxed">{review.reviewText}</p>

                    <div className="text-xs text-zinc-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium text-zinc-700">AI Summary:</span>
                      <span>{review.sentiment.summary}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-zinc-500">
                        Topics: {review.sentiment.topics.join(' · ')} · Urgency:{' '}
                        <span className="capitalize font-medium text-zinc-700">
                          {review.sentiment.urgency}
                        </span>
                      </span>

                      {!review.ownerReply && draftText === undefined && (
                        <button
                          type="button"
                          onClick={() => handleDraftReply(review)}
                          disabled={draftingReplyId === review.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-800 bg-[#FAFAFA] hover:bg-zinc-100 border border-zinc-200 rounded-md transition-colors whitespace-nowrap disabled:opacity-60"
                        >
                          {draftingReplyId === review.id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Drafting Reply...
                            </>
                          ) : (
                            <>
                              <MessageSquareReply className="w-3.5 h-3.5" />
                              Draft AI Reply
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {review.ownerReply && (
                      <div className="p-3.5 rounded-lg bg-[#FAFAFA] border border-zinc-200 text-xs text-zinc-700 space-y-1">
                        <p className="font-medium text-zinc-900">
                          Owner Reply · {review.repliedAt ? formatShortDate(review.repliedAt) : ''}
                        </p>
                        <p className="leading-relaxed">{review.ownerReply}</p>
                      </div>
                    )}

                    {draftText !== undefined && (
                      <div className="p-3.5 rounded-lg bg-[#FAFAFA] border border-zinc-200 space-y-2.5">
                        <textarea
                          rows={2}
                          value={draftText}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [review.id]: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-xs text-zinc-900 bg-white border border-zinc-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setReplyDrafts((prev) => {
                                const next = { ...prev };
                                delete next[review.id];
                                return next;
                              })
                            }
                            className="px-3 py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePublishReply(review.id)}
                            disabled={publishingReplyId === review.id}
                            className="px-3.5 py-1.5 text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-md transition-colors disabled:opacity-60"
                          >
                            {publishingReplyId === review.id ? 'Publishing...' : 'Publish Reply'}
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Confirmed Card Orders Table */}
      <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-zinc-950">
            NFC Card Orders & Provisioning Ledger
          </h2>
          <p className="text-xs text-zinc-500">
            Server-verified INR pricing (₹2,000 base review card + ₹1,000 per extra link + optional
            TapwithDev Premium Care)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500">
                <th className="py-2.5 pr-4 font-medium">Order ID</th>
                <th className="py-2.5 pr-4 font-medium">Business</th>
                <th className="py-2.5 pr-4 font-medium">Hardware</th>
                <th className="py-2.5 pr-4 font-medium text-right">Extra Links</th>
                <th className="py-2.5 pr-4 font-medium text-right">Qty</th>
                <th className="py-2.5 pr-4 font-medium">Premium Care</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 font-medium text-right">Total (INR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {orders.map((order) => {
                const hwName =
                  HARDWARE_CATALOG.find((h) => h.id === order.hardwareType)?.shortLabel ??
                  'Google Review Card';
                return (
                  <tr key={order.id} className="hover:bg-zinc-50/70">
                    <td className="py-3 pr-4 font-mono text-zinc-700 whitespace-nowrap">
                      {order.id}
                    </td>
                    <td className="py-3 pr-4 font-medium text-zinc-950 whitespace-nowrap">
                      {order.businessName}
                    </td>
                    <td className="py-3 pr-4 text-zinc-600 whitespace-nowrap">{hwName}</td>
                    <td className="py-3 pr-4 font-mono text-zinc-800 text-right tabular-nums">
                      {order.pricing.extraLinksCount}
                    </td>
                    <td className="py-3 pr-4 font-mono text-zinc-800 text-right tabular-nums">
                      {order.quantity}
                    </td>
                    <td className="py-3 pr-4 text-zinc-700 whitespace-nowrap">
                      {order.premiumUpgrade ? 'Included (24/7)' : 'Standard'}
                    </td>
                    <td className="py-3 pr-4 text-zinc-800 whitespace-nowrap">{order.status}</td>
                    <td className="py-3 font-mono font-semibold text-zinc-950 text-right tabular-nums whitespace-nowrap">
                      {formatInr(order.pricing.totalInr)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </section>
  );
}
