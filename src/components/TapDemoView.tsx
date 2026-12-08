import { useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  Send,
  Star,
  Wand2,
  Wifi,
} from 'lucide-react';
import type { CustomerReview, NfcCardConfig, SocialPlatformId } from '../types';
import { safeParseJson } from '../lib/storage';

interface TapDemoViewProps {
  cards: NfcCardConfig[];
  activeCard: NfcCardConfig;
  onSelectCard: (cardId: string) => void;
  onRecordTap: (cardId: string, channel: 'review' | SocialPlatformId) => Promise<void>;
  onReviewSubmitted: (review: CustomerReview) => void;
  onOpenDashboard: () => void;
}

const EXPERIENCE_HIGHLIGHTS = [
  'Friendly Staff',
  'Fast Service',
  'Great Quality',
  'Clean Ambience',
  'Fair Pricing',
  'Easy Checkout',
  'Wait Time Issue',
  'Order Accuracy',
];

const TONE_OPTIONS = ['Natural & Warm', 'Short & Direct', 'Detailed'];

export function TapDemoView({
  cards,
  activeCard,
  onSelectCard,
  onRecordTap,
  onReviewSubmitted,
  onOpenDashboard,
}: TapDemoViewProps) {
  const [tapPulse, setTapPulse] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [rating, setRating] = useState(5);
  const [selectedHighlights, setSelectedHighlights] = useState<string[]>([
    'Friendly Staff',
    'Great Quality',
  ]);
  const [roughNote, setRoughNote] = useState('');
  const [tone, setTone] = useState(TONE_OPTIONS[0]);
  const [reviewText, setReviewText] = useState('');
  const [aiAssisted, setAiAssisted] = useState(false);

  const [drafting, setDrafting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSubmitted, setLastSubmitted] = useState<CustomerReview | null>(null);
  const [lastClickedChannel, setLastClickedChannel] = useState<string | null>(null);

  const enabledLinks = activeCard.extraLinks.filter((l) => l.enabled);

  const toggleHighlight = (tag: string) => {
    setSelectedHighlights((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const triggerSimulatedTap = async () => {
    setTapPulse(true);
    setTimeout(() => setTapPulse(false), 600);
    await onRecordTap(activeCard.id, 'review');
  };

  const handleDraftWithAi = async () => {
    setErrorMsg(null);
    setDrafting(true);
    try {
      const response = await fetch('/api/ai/assist-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: activeCard.businessName,
          category: activeCard.category,
          rating,
          highlights: selectedHighlights,
          notes: roughNote,
          tone,
        }),
      });
      const parsed = await safeParseJson<{ draft: string }>(response);
      if (!parsed.ok || !parsed.data?.draft) {
        throw new Error(parsed.error || 'Failed to generate AI review draft.');
      }
      setReviewText(parsed.data.draft);
      setAiAssisted(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI review assistant.');
    } finally {
      setDrafting(false);
    }
  };

  const handleCopyDraft = async () => {
    if (!reviewText.trim()) return;
    try {
      await navigator.clipboard.writeText(reviewText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!reviewText.trim()) {
      setErrorMsg('Write a short review or click "Draft Review with AI" first.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: activeCard.id,
          businessName: activeCard.businessName,
          customerName: customerName.trim() || 'Walk-in Customer',
          rating,
          reviewText: reviewText.trim(),
          aiAssisted,
          highlights: selectedHighlights,
        }),
      });
      const parsed = await safeParseJson<{ review: CustomerReview }>(response);
      if (!parsed.ok || !parsed.data?.review) {
        throw new Error(parsed.error || 'Failed to analyze and submit review.');
      }
      const created = parsed.data.review;
      setLastSubmitted(created);
      onReviewSubmitted(created);
      setReviewText('');
      setRoughNote('');
      setCustomerName('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExtraLinkTap = async (channel: SocialPlatformId, label: string) => {
    setLastClickedChannel(label);
    await onRecordTap(activeCard.id, channel);
  };

  return (
    <section className="max-w-7xl mx-auto px-6 lg:px-8 py-12 lg:py-16">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-zinc-200">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-zinc-500">Live Customer Journey Simulator</p>
          <h1 className="mt-2 font-display text-3xl lg:text-4xl font-semibold tracking-tight text-zinc-950">
            Experience the NFC tap-to-review page and Gemini AI assistant.
          </h1>
          <p className="mt-3 text-sm lg:text-base text-zinc-600">
            Every review submitted here runs real-time Gemini sentiment classification on the server
            and streams directly into your merchant analytics dashboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="demo-card-select" className="text-xs font-medium text-zinc-600">
            Active Business Card:
          </label>
          <select
            id="demo-card-select"
            value={activeCard.id}
            onChange={(e) => {
              onSelectCard(e.target.value);
              setLastSubmitted(null);
            }}
            className="px-3.5 py-2 text-sm font-medium text-zinc-900 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
          >
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.businessName}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: How the Tap Flow Works + Live Sentiment Result */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-zinc-950">
                  Simulate Smartphone NFC Tap
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Endpoint: <span className="font-mono">tapwithdev.in/{activeCard.slug}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={triggerSimulatedTap}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Wifi className="w-3.5 h-3.5 rotate-90" />
                Tap Card
              </button>
            </div>

            <ol className="space-y-4 text-sm text-zinc-600 pt-2 border-t border-zinc-100">
              <li className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-zinc-400 pt-0.5">01</span>
                <span>
                  Customer holds their phone near your TapwithDev card—no app install or QR camera
                  focus required.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-zinc-400 pt-0.5">02</span>
                <span>
                  They select a star rating and tap a few highlights, then click{' '}
                  <strong className="font-medium text-zinc-900">Draft Review with AI</strong> to
                  polish their feedback in seconds.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-zinc-400 pt-0.5">03</span>
                <span>
                  Submitting logs the review, classifies sentiment and operational urgency in real
                  time, and invites the customer to explore your extra social links.
                </span>
              </li>
            </ol>
          </div>

          {lastClickedChannel && (
            <div className="p-4 rounded-xl border border-zinc-200 bg-white text-xs text-zinc-700">
              Recorded live click on <strong className="text-zinc-950">{lastClickedChannel}</strong>{' '}
              — channel tap distribution updated in Dashboard.
            </div>
          )}

          {lastSubmitted && (
            <div className="p-6 rounded-xl border border-zinc-900 bg-zinc-950 text-white space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-zinc-400">
                  Live Gemini Sentiment Result
                </span>
                <span className="text-xs font-mono tabular-nums text-zinc-300">
                  Score {lastSubmitted.sentiment.score >= 0 ? '+' : ''}
                  {lastSubmitted.sentiment.score.toFixed(2)} · {lastSubmitted.sentiment.confidence}%
                  confidence
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                <span
                  className={`font-semibold capitalize ${
                    lastSubmitted.sentiment.label === 'positive'
                      ? 'text-emerald-400'
                      : lastSubmitted.sentiment.label === 'negative'
                        ? 'text-red-400'
                        : 'text-amber-400'
                  }`}
                >
                  {lastSubmitted.sentiment.label} Sentiment
                </span>
                <span className="text-zinc-500">·</span>
                <span className="text-zinc-200">Emotion: {lastSubmitted.sentiment.emotion}</span>
                <span className="text-zinc-500">·</span>
                <span className="text-zinc-200 capitalize">
                  Urgency: {lastSubmitted.sentiment.urgency}
                </span>
              </div>

              <p className="text-sm text-zinc-300 leading-relaxed">
                {lastSubmitted.sentiment.summary}
              </p>

              <p className="text-xs text-zinc-400">
                Detected topics: {lastSubmitted.sentiment.topics.join(' · ')}
              </p>

              <button
                type="button"
                onClick={onOpenDashboard}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap"
              >
                Inspect in Sentiment Dashboard
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Customer Mobile Tap Viewport */}
        <div className="lg:col-span-7 flex justify-center">
          <div
            className={`w-full max-w-md rounded-2xl border bg-white shadow-sm transition-transform duration-200 overflow-hidden ${
              tapPulse ? 'scale-[1.015] border-[#1D4ED8]' : 'border-zinc-200'
            }`}
          >
            {/* Top Brand Accent Header */}
            <div
              className="h-2 w-full"
              style={{ backgroundColor: activeCard.accentColor }}
            />
            <div className="p-6 sm:p-7 space-y-6">
              <div>
                <p className="text-xs text-zinc-500">{activeCard.category}</p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-zinc-950 tracking-tight">
                  {activeCard.businessName}
                </h2>
                <p className="mt-1.5 text-sm text-zinc-600">{activeCard.tagline}</p>
              </div>

              {/* Review Form */}
              <form onSubmit={handleSubmitReview} className="space-y-5 pt-4 border-t border-zinc-100">
                <div>
                  <span className="block text-xs font-medium text-zinc-700 mb-2">
                    How was your visit today?
                  </span>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating(value)}
                        aria-label={`Rate ${value} out of 5 stars`}
                        className="p-1.5 rounded-md hover:bg-zinc-100 transition-colors"
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            value <= rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-zinc-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 font-mono text-xs font-medium text-zinc-500 tabular-nums">
                      {rating}.0 / 5
                    </span>
                  </div>
                </div>

                {activeCard.aiReviewAssistantEnabled && (
                  <div className="space-y-3.5 p-4 rounded-xl bg-[#FAFAFA] border border-zinc-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-900">
                        AI Review Assistant
                      </span>
                      <div className="flex items-center gap-1">
                        {TONE_OPTIONS.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setTone(t)}
                            className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                              tone === t
                                ? 'bg-zinc-950 text-white'
                                : 'text-zinc-600 hover:bg-zinc-200/70'
                            }`}
                          >
                            {t.split(' ')[0]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {EXPERIENCE_HIGHLIGHTS.map((item) => {
                        const active = selectedHighlights.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => toggleHighlight(item)}
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                              active
                                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                            }`}
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      type="text"
                      value={roughNote}
                      onChange={(e) => setRoughNote(e.target.value)}
                      placeholder="Optional rough note (e.g. cold brew was crisp, quick checkout)"
                      className="w-full px-3 py-2 text-xs text-zinc-900 bg-white border border-zinc-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                    />

                    <button
                      type="button"
                      onClick={handleDraftWithAi}
                      disabled={drafting}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-60"
                    >
                      {drafting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Drafting Authentic Review...
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-3.5 h-3.5" />
                          Draft Review with AI
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="customer-review-box"
                      className="text-xs font-medium text-zinc-700"
                    >
                      Your Review
                    </label>
                    {reviewText && (
                      <button
                        type="button"
                        onClick={handleCopyDraft}
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? 'Copied' : 'Copy for Google'}
                      </button>
                    )}
                  </div>
                  <textarea
                    id="customer-review-box"
                    rows={4}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Write your experience or tap 'Draft Review with AI' above..."
                    className="w-full px-3.5 py-2.5 text-sm text-zinc-950 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                  />

                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your name (optional)"
                    className="w-full px-3.5 py-2 text-sm text-zinc-950 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Running Real-Time Sentiment Analysis...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Submit Review & Analyze Sentiment
                    </>
                  )}
                </button>
              </form>

              {/* Extra Linked Channels */}
              {enabledLinks.length > 0 && (
                <div className="pt-5 border-t border-zinc-200 space-y-2.5">
                  <p className="text-xs font-medium text-zinc-500">
                    Connect with {activeCard.businessName}
                  </p>
                  <div className="space-y-2">
                    {enabledLinks.map((link) => (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => handleExtraLinkTap(link.platform, link.label)}
                        className="w-full flex items-center justify-between px-4 py-3 rounded-lg border border-zinc-200 bg-[#FAFAFA] hover:bg-zinc-100 text-left transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-950 truncate">{link.label}</p>
                          <p className="text-xs font-mono text-zinc-500 truncate">{link.url}</p>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-zinc-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-400">
                <span>Powered by TapwithDev</span>
                <span>Cosmic Dev AI Agency</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
