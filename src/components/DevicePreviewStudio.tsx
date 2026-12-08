import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Laptop,
  Loader2,
  MapPin,
  Monitor,
  QrCode,
  Send,
  Smartphone,
  Sparkles,
  Star,
  Tablet,
  Wand2,
  Wifi,
} from 'lucide-react';
import type { NfcCardConfig, SentimentAnalysis } from '../types';
import { HARDWARE_CATALOG } from '../constants';
import { safeParseJson } from '../lib/storage';
import { downloadBusinessVCard } from '../lib/vcard';
import { PlatformIcon } from './PlatformIcon';

export type DeviceTarget = 'all' | 'phone' | 'tablet' | 'mac' | 'laptop';

interface DeviceSpec {
  id: Exclude<DeviceTarget, 'all'>;
  label: string;
  shortTitle: string;
  osLabel: string;
  viewport: string;
  aspectRatio: string;
  triggerMethod: string;
  layoutArchitecture: string;
  interactionSpec: string;
  aboveTheFold: string;
  bestFor: string;
  highlights: string[];
}

const DEVICE_SPECS: Record<Exclude<DeviceTarget, 'all'>, DeviceSpec> = {
  phone: {
    id: 'phone',
    label: 'Customer Phone',
    shortTitle: 'iOS & Android Mobile AI Review Page',
    osLabel: 'iOS Safari / Android Chrome',
    viewport: '390 × 844 px (Mobile Portrait)',
    aspectRatio: '9 : 19.5 · Single-Column Review Flow',
    triggerMethod: 'Instant NFC tap (NTAG424) or QR scan — opens AI Review Page in < 1.2s',
    layoutArchitecture:
      'Top brand accent, business header, 1–5 star rating row, AI Review Assistant (tone + experience highlight chips + "Draft Review with AI"), editable review box, and one-tap "Submit & Copy for Google" button.',
    interactionSpec: '44–48px touch targets, single-thumb reach, under 15-second review completion',
    aboveTheFold: 'Business Name, 5-Star Selector, AI Highlight Chips & "Draft Review with AI" CTA',
    bestFor: 'Walk-in customers tapping at checkout counters, dining tables, or reception desks',
    highlights: [
      'Opens directly to the AI Review Page with zero app install or login friction',
      'Customers tap 2–3 highlight chips and get an authentic AI-drafted review in 1 tap',
      'Live Gemini sentiment classification scores polarity, emotion, and urgency instantly',
    ],
  },
  tablet: {
    id: 'tablet',
    label: 'Tablet Screen',
    shortTitle: 'iPad & Countertop Kiosk AI Review View',
    osLabel: 'iPadOS / Android Tablet',
    viewport: '768 × 1024 px (2-Column Review Split)',
    aspectRatio: '3 : 4 · Guided Review + Live Sentiment Preview',
    triggerMethod: 'Reception counter tablet stand, NFC tap, or customer check-out kiosk',
    layoutArchitecture:
      'Balanced 2-column split: left side displays business identity, star rating, and AI highlight/tone controls; right side holds the live AI-drafted review editor, sentiment preview, and secondary social links.',
    interactionSpec: 'Comfortable 15–16px typography, side-by-side star & draft controls, zero scrolling',
    aboveTheFold: 'Star Rating + AI Assistant Chips + Live Draft Box + Submit & Copy for Google',
    bestFor: 'Salon reception kiosks, clinic feedback stations, and hotel front-desk checkouts',
    highlights: [
      'Split layout keeps star selection and the AI-drafted review visible simultaneously',
      'Ideal for shared counter tablets where customers leave feedback before leaving',
      'Includes quick secondary pills for WhatsApp, Instagram, and vCard save below',
    ],
  },
  mac: {
    id: 'mac',
    label: 'Mac Screen',
    shortTitle: 'macOS Safari AI Review Experience',
    osLabel: 'macOS Safari Desktop',
    viewport: '1440 × 900 px (Retina Widescreen)',
    aspectRatio: '16 : 10 · 12-Column Review Studio',
    triggerMethod: 'Follow-up review link (tapwithdev.in/slug), email receipt CTA, or AirDrop/Handoff',
    layoutArchitecture:
      '12-column desktop review canvas: sticky left business identity card with Google Review score summary & QR mobile handoff, paired with a wide AI Review Composer and real-time Sentiment Result panel on the right.',
    interactionSpec: 'Retina subpixel typography, keyboard-friendly star/chip navigation, instant copy',
    aboveTheFold: 'Business Summary + QR Handoff + Full AI Review Assistant & Live Sentiment Panel',
    bestFor: 'Post-visit email review follow-ups, B2B client testimonials, and desktop handoff',
    highlights: [
      'Built-in QR code lets macOS visitors hand off the AI Review flow to their iPhone',
      'Wide composer displays tone selection, highlight tags, and live sentiment output cleanly',
      'One-click Copy button transfers the AI-polished review straight to Google Maps',
    ],
  },
  laptop: {
    id: 'laptop',
    label: 'Laptop Screen',
    shortTitle: '13"–14" Windows / Ultrabook AI Review View',
    osLabel: 'Windows Chrome / Edge',
    viewport: '1280 × 800 px (Standard Laptop)',
    aspectRatio: '16 : 10 · Adaptive 2-Zone Review Layout',
    triggerMethod: 'Direct review link from WhatsApp Web, invoice footer, or Google Business message',
    layoutArchitecture:
      'Adaptive 2-zone widescreen review layout engineered for 1280px–1366px laptop displays: compact header strip on top, AI Review Assistant & star rating on the left, live drafted review & sentiment output on the right.',
    interactionSpec: 'Zero horizontal overflow, entire AI Review flow fits above the fold on 800px height',
    aboveTheFold: 'Business Header + Star Rating + AI Assistant + Drafted Review + Submit CTA',
    bestFor: 'Customers replying from work laptops via WhatsApp Web or email review links',
    highlights: [
      'Fits the complete star-to-AI-draft-to-submit workflow inside a single laptop viewport',
      'High-contrast editorial inputs work cleanly under bright office or showroom lighting',
      'Secondary connected platform pills sit neatly beneath the primary review submission card',
    ],
  },
};

const DEMO_HIGHLIGHTS = [
  'Friendly Staff',
  'Fast Service',
  'Great Quality',
  'Clean Ambience',
  'Fair Pricing',
  'Easy Checkout',
  'Wait Time Issue',
  'Order Accuracy',
];

const DEMO_TONES = ['Natural', 'Short', 'Detailed'] as const;

interface DevicePreviewStudioProps {
  card: NfcCardConfig;
  onOpenTapDemo: () => void;
}

function buildSampleAiReview(
  businessName: string,
  rating: number,
  highlights: string[],
  tone: (typeof DEMO_TONES)[number]
): string {
  const picked = highlights.length > 0 ? highlights.slice(0, 3).join(', ').toLowerCase() : 'overall service';
  if (rating === 1) {
    return `Disappointing visit to ${businessName}. Experienced noticeable friction with ${picked}, and the overall service fell well below expectations.`;
  }
  if (rating === 2) {
    return `Visited ${businessName} recently, but the experience fell short—especially around ${picked}. Hoping to see clear improvements next time.`;
  }
  if (rating === 3) {
    return `Decent overall visit to ${businessName}, though ${picked} left room for improvement. A few adjustments would easily make this a 4 or 5 star experience.`;
  }
  if (tone === 'Short') {
    return `Great experience at ${businessName}! Loved the ${picked}. Quick NFC tap made sharing feedback effortless.`;
  }
  if (tone === 'Detailed') {
    return `Had a genuinely wonderful visit to ${businessName} today. What stood out most was the ${picked}—everything felt attentive and seamless from start to finish. Tapped their NFC card at checkout and left this review in seconds!`;
  }
  return `Really enjoyed my visit to ${businessName}! The ${picked} made the whole experience stand out, and I would gladly recommend them to others.`;
}

/**
 * Interactive demo of the Customer AI Review Page tailored to Phone, Tablet, Mac, and Laptop viewports.
 */
function AiReviewPagePreview({
  card,
  layout,
  onSaveVCard,
  onActionFeedback,
}: {
  card: NfcCardConfig;
  layout: Exclude<DeviceTarget, 'all'>;
  onSaveVCard: () => void;
  onActionFeedback: (msg: string) => void;
}) {
  const [rating, setRating] = useState(5);
  const [tone, setTone] = useState<(typeof DEMO_TONES)[number]>('Natural');
  const [selectedHighlights, setSelectedHighlights] = useState<string[]>([
    'Friendly Staff',
    'Great Quality',
  ]);
  const [reviewText, setReviewText] = useState(() =>
    buildSampleAiReview(card.businessName, 5, ['Friendly Staff', 'Great Quality'], 'Natural')
  );
  const [submittedSentiment, setSubmittedSentiment] = useState<{
    label: string;
    score: string;
    emotion: string;
    confidence: number;
  } | null>(null);
  const [draftingAi, setDraftingAi] = useState(false);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setReviewText(
      buildSampleAiReview(card.businessName, 5, ['Friendly Staff', 'Great Quality'], 'Natural')
    );
    setSubmittedSentiment(null);
  }, [card.id, card.businessName]);

  const enabledLinks = card.extraLinks.filter((l) => l.enabled);
  const hardwareLabel =
    HARDWARE_CATALOG.find((h) => h.id === card.hardwareType)?.shortLabel ?? 'Smart NFC Card';

  const handleRatingChange = (value: number) => {
    setRating(value);
    setSubmittedSentiment(null);
    if (value <= 2) {
      setSelectedHighlights(['Wait Time Issue', 'Order Accuracy']);
    } else if (value === 3) {
      setSelectedHighlights(['Great Quality', 'Wait Time Issue']);
    } else {
      setSelectedHighlights(['Friendly Staff', 'Great Quality']);
    }
  };

  const toggleHighlight = (tag: string) => {
    setSelectedHighlights((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleDraftDemo = async () => {
    setDraftingAi(true);
    setSubmittedSentiment(null);
    try {
      const res = await fetch('/api/ai/assist-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: card.businessName,
          category: card.category,
          tagline: card.tagline,
          services: (card.services ?? []).map((s) => s.title),
          rating,
          highlights: selectedHighlights,
          tone,
        }),
      });
      const parsed = await safeParseJson<{ draft: string }>(res);
      if (parsed.ok && parsed.data?.draft) {
        setReviewText(parsed.data.draft);
        onActionFeedback(`Gemini Flash-Lite drafted a ${tone.toLowerCase()} review for ${card.businessName}`);
        return;
      }
    } catch {
      // Fallback below if offline
    } finally {
      setDraftingAi(false);
    }
    const draft = buildSampleAiReview(card.businessName, rating, selectedHighlights, tone);
    setReviewText(draft);
    onActionFeedback(`AI drafted ${tone.toLowerCase()} review for ${card.businessName}`);
  };

  const handleSubmitDemo = async () => {
    setAnalyzingAi(true);
    try {
      const res = await fetch('/api/ai/analyze-sentiment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: card.businessName,
          rating,
          reviewText,
        }),
      });
      const parsed = await safeParseJson<{ sentiment: SentimentAnalysis }>(res);
      if (parsed.ok && parsed.data?.sentiment) {
        const s = parsed.data.sentiment;
        const formatted = {
          label: s.label.charAt(0).toUpperCase() + s.label.slice(1),
          score: `${s.score >= 0 ? '+' : ''}${s.score.toFixed(2)}`,
          emotion: s.emotion,
          confidence: s.confidence,
        };
        setSubmittedSentiment(formatted);
        onActionFeedback(`Live Gemini sentiment scored (${formatted.label} · ${formatted.score})`);
        return;
      }
    } catch {
      // Fallback below if offline
    } finally {
      setAnalyzingAi(false);
    }
    const sentiment =
      rating >= 4
        ? { label: 'Positive', score: '+0.94', emotion: 'Delighted', confidence: 96 }
        : rating === 3
          ? { label: 'Neutral', score: '+0.08', emotion: 'Mixed', confidence: 88 }
          : { label: 'Negative', score: '-0.68', emotion: 'Frustrated', confidence: 93 };
    setSubmittedSentiment(sentiment);
    onActionFeedback(`Simulated AI sentiment scored (${sentiment.label} · ${sentiment.score})`);
  };

  const handleCopyDemo = async () => {
    try {
      await navigator.clipboard.writeText(reviewText);
    } catch {
      // ignore clipboard errors in sandboxed iframes
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
    onActionFeedback('Copied AI review draft for Google Maps');
  };

  const renderBusinessHeader = (compactText = false) => (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium text-zinc-500 truncate">{card.category}</span>
        <span className="px-2 py-0.5 text-[9px] font-mono rounded-full bg-zinc-100 text-zinc-700 shrink-0">
          {hardwareLabel}
        </span>
      </div>
      <h3
        className={`font-display font-semibold text-zinc-950 leading-tight ${
          compactText ? 'text-base' : 'text-lg'
        }`}
      >
        {card.businessName}
      </h3>
      <p className="text-[11px] text-zinc-600 leading-snug">{card.tagline}</p>
      {card.location && (
        <p className="inline-flex items-center gap-1 text-[10px] text-zinc-500">
          <MapPin className="w-3 h-3 shrink-0" />
          {card.location}
        </p>
      )}
    </div>
  );

  const renderStarRating = () => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-zinc-800">How was your visit today?</span>
        <span className="font-mono text-[11px] font-medium text-zinc-500 tabular-nums">
          {rating}.0 / 5
        </span>
      </div>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => handleRatingChange(value)}
            aria-label={`Demo rate ${value} stars`}
            className="p-1 rounded hover:bg-zinc-100 transition-colors"
          >
            <Star
              className={`w-5 h-5 ${
                value <= rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-300'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );

  const renderAiAssistantBox = () => (
    <div className="p-3 rounded-xl bg-[#FAFAFA] border border-zinc-200 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-900">
          <Sparkles className="w-3 h-3 text-[#1D4ED8]" />
          AI Review Assistant
        </span>
        <div className="flex items-center gap-1">
          {DEMO_TONES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTone(t)}
              className={`px-2 py-0.5 text-[10px] font-medium rounded transition-colors ${
                tone === t ? 'bg-zinc-950 text-white' : 'text-zinc-600 hover:bg-zinc-200/70'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        {DEMO_HIGHLIGHTS.map((tag) => {
          const active = selectedHighlights.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleHighlight(tag)}
              className={`px-2 py-1 text-[10px] font-medium rounded-md border transition-colors ${
                active
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleDraftDemo}
        disabled={draftingAi}
        className="w-full py-2 px-3 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
      >
        {draftingAi ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Drafting with Gemini...
          </>
        ) : (
          <>
            <Wand2 className="w-3.5 h-3.5" />
            Draft Review with AI
          </>
        )}
      </button>
    </div>
  );

  const renderReviewComposerAndSubmit = () => (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-zinc-700">Your AI-Polished Review</span>
        <button
          type="button"
          onClick={handleCopyDemo}
          className="inline-flex items-center gap-1 text-[10px] font-medium text-zinc-600 hover:text-zinc-950"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copied' : 'Copy for Google'}
        </button>
      </div>
      <textarea
        rows={3}
        value={reviewText}
        onChange={(e) => setReviewText(e.target.value)}
        aria-label="Demo AI review text"
        className="w-full px-3 py-2 text-[11px] text-zinc-900 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#1D4ED8] leading-relaxed"
      />
      <button
        type="button"
        onClick={handleSubmitDemo}
        disabled={analyzingAi}
        className="w-full py-2 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
      >
        {analyzingAi ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Analyzing Sentiment...
          </>
        ) : (
          <>
            <Send className="w-3.5 h-3.5" />
            Submit Review & Analyze Sentiment
          </>
        )}
      </button>

      {submittedSentiment && (
        <div className="p-2.5 rounded-lg bg-zinc-950 text-white text-[10px] flex items-center justify-between gap-2">
          <span>
            AI Sentiment:{' '}
            <strong
              className={
                submittedSentiment.label === 'Positive'
                  ? 'text-emerald-400'
                  : submittedSentiment.label === 'Negative'
                    ? 'text-red-400'
                    : 'text-amber-400'
              }
            >
              {submittedSentiment.label}
            </strong>{' '}
            · {submittedSentiment.emotion}
          </span>
          <span className="font-mono text-zinc-300">
            {submittedSentiment.score} ({submittedSentiment.confidence}%)
          </span>
        </div>
      )}
    </div>
  );

  const renderConnectedPills = (maxCount: number, cols: string) =>
    enabledLinks.length > 0 ? (
      <div className="pt-2.5 border-t border-zinc-100 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Quick Channels ({enabledLinks.length})
          </span>
          <button
            type="button"
            onClick={onSaveVCard}
            className="inline-flex items-center gap-1 text-[10px] font-medium text-zinc-700 hover:text-zinc-950"
          >
            <Download className="w-3 h-3" /> Save vCard
          </button>
        </div>
        <div className={`grid ${cols} gap-1.5`}>
          {enabledLinks.slice(0, maxCount).map((lnk) => (
            <button
              key={lnk.id}
              type="button"
              onClick={() => onActionFeedback(`Opened ${lnk.label}`)}
              className="px-2.5 py-1.5 rounded-full border border-zinc-200/90 bg-gradient-to-b from-white to-zinc-100/90 shadow-sm hover:border-zinc-300 flex items-center gap-1.5 text-left"
            >
              <PlatformIcon platform={lnk.platform} className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[10px] font-semibold text-zinc-900 truncate">{lnk.label}</span>
            </button>
          ))}
        </div>
      </div>
    ) : null;

  // 1. Phone Layout
  if (layout === 'phone') {
    return (
      <div className="bg-white text-zinc-950 min-h-full">
        <div className="h-1.5 w-full bg-[#1D4ED8]" />
        <div className="p-4 space-y-3.5">
          {renderBusinessHeader(true)}
          <div className="pt-2.5 border-t border-zinc-100 space-y-3">
            {renderStarRating()}
            {renderAiAssistantBox()}
            {renderReviewComposerAndSubmit()}
          </div>
          {renderConnectedPills(6, 'grid-cols-2')}
        </div>
      </div>
    );
  }

  // 2. Tablet Layout (2-Column Review Split)
  if (layout === 'tablet') {
    return (
      <div className="bg-[#FAFAFA] text-zinc-950 min-h-full">
        <div className="h-2 w-full bg-[#1D4ED8]" />
        <div className="p-5 grid grid-cols-12 gap-4 items-start">
          <div className="col-span-5 bg-white p-4 rounded-xl border border-zinc-200 space-y-3.5">
            {renderBusinessHeader()}
            <div className="pt-3 border-t border-zinc-100 space-y-3">
              {renderStarRating()}
              {renderAiAssistantBox()}
            </div>
          </div>

          <div className="col-span-7 bg-white p-4 rounded-xl border border-zinc-200 space-y-3.5">
            {renderReviewComposerAndSubmit()}
            {renderConnectedPills(6, 'grid-cols-2')}
          </div>
        </div>
      </div>
    );
  }

  // 3. Mac & Laptop Adaptive Widescreen AI Review Layouts
  const isMac = layout === 'mac';
  return (
    <div className="bg-[#FAFAFA] text-zinc-950 min-h-full">
      <div className="h-1.5 w-full bg-[#1D4ED8]" />
      <div className={`p-5 ${isMac ? 'grid grid-cols-12 gap-5' : 'space-y-4'}`}>
        {/* Left Sidebar (Mac) or Top Header Bar (Laptop) */}
        <div
          className={
            isMac
              ? 'col-span-4 bg-white p-4 rounded-xl border border-zinc-200 space-y-3.5'
              : 'bg-white p-4 rounded-xl border border-zinc-200 flex flex-wrap items-center justify-between gap-4'
          }
        >
          <div className={isMac ? '' : 'max-w-md'}>{renderBusinessHeader()}</div>

          {isMac && (
            <>
              <div className="p-3 rounded-lg bg-[#FAFAFA] border border-zinc-200 space-y-1">
                <p className="text-[11px] font-semibold text-zinc-900">AI Review Flow Active</p>
                <p className="text-[10px] text-zinc-500 leading-relaxed">
                  Select a star rating, tap highlights, and generate an authentic Google review in
                  under 15 seconds.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#FAFAFA] border border-zinc-200 flex items-center gap-3">
                <div className="p-2 rounded-md bg-white border border-zinc-200 shrink-0">
                  <QrCode className="w-7 h-7 text-zinc-900" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-zinc-900">Phone Handoff</p>
                  <p className="text-[10px] text-zinc-500">
                    Scan to finish review on iPhone or Android
                  </p>
                </div>
              </div>
            </>
          )}

          {!isMac && (
            <button
              type="button"
              onClick={onSaveVCard}
              className="px-3 py-2 rounded-lg bg-zinc-950 text-white text-[11px] font-medium inline-flex items-center gap-1.5 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Save Contact (.vcf)
            </button>
          )}
        </div>

        {/* Main AI Review Workspace */}
        <div className={isMac ? 'col-span-8 space-y-4' : 'grid grid-cols-12 gap-4 items-start'}>
          <div
            className={`${
              isMac ? '' : 'col-span-6'
            } bg-white p-4 rounded-xl border border-zinc-200 space-y-3.5`}
          >
            {renderStarRating()}
            {renderAiAssistantBox()}
            {isMac && renderReviewComposerAndSubmit()}
          </div>

          <div
            className={`${
              isMac ? '' : 'col-span-6'
            } bg-white p-4 rounded-xl border border-zinc-200 space-y-3.5`}
          >
            {!isMac && renderReviewComposerAndSubmit()}
            {renderConnectedPills(isMac ? 9 : 6, isMac ? 'grid-cols-3' : 'grid-cols-2')}
          </div>
        </div>
      </div>
    </div>
  );
}

function DeviceHardwareFrame({
  device,
  card,
  compact = false,
  onSaveVCard,
  onActionFeedback,
}: {
  device: Exclude<DeviceTarget, 'all'>;
  card: NfcCardConfig;
  compact?: boolean;
  onSaveVCard: () => void;
  onActionFeedback: (msg: string) => void;
}) {
  if (device === 'phone') {
    return (
      <div className={`mx-auto ${compact ? 'max-w-[295px]' : 'max-w-[350px]'} w-full`}>
        <div className="rounded-[2.2rem] bg-zinc-950 p-2.5 shadow-xl border border-zinc-800">
          <div className="rounded-[1.75rem] overflow-hidden bg-white border border-zinc-200">
            <div className="bg-zinc-950 text-white px-5 py-2 flex items-center justify-between text-[10px] font-mono">
              <span>9:41</span>
              <span className="w-16 h-3.5 rounded-full bg-zinc-800 inline-block" aria-hidden="true" />
              <span className="inline-flex items-center gap-1">
                <Wifi className="w-3 h-3" /> 5G
              </span>
            </div>
            <div className="px-3 py-1.5 bg-zinc-100 border-b border-zinc-200 text-[10px] font-mono text-zinc-600 text-center truncate">
              tapwithdev.in/{card.slug}/review
            </div>
            <div className={`${compact ? 'max-h-[410px]' : 'max-h-[560px]'} overflow-y-auto`}>
              <AiReviewPagePreview
                card={card}
                layout="phone"
                onSaveVCard={onSaveVCard}
                onActionFeedback={onActionFeedback}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (device === 'tablet') {
    return (
      <div className="w-full">
        <div className="rounded-[1.6rem] bg-zinc-950 p-3 shadow-xl border border-zinc-800">
          <div className="flex items-center justify-center pb-2">
            <span className="w-2 h-2 rounded-full bg-zinc-700" aria-hidden="true" />
          </div>
          <div className="rounded-xl overflow-hidden bg-white border border-zinc-200">
            <div className="px-4 py-1.5 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between text-[10px] font-mono text-zinc-600">
              <span>iPadOS Safari · 768 × 1024</span>
              <span className="truncate">https://tapwithdev.in/{card.slug}/review</span>
            </div>
            <div className={`${compact ? 'max-h-[380px]' : 'max-h-[540px]'} overflow-y-auto`}>
              <AiReviewPagePreview
                card={card}
                layout="tablet"
                onSaveVCard={onSaveVCard}
                onActionFeedback={onActionFeedback}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (device === 'mac') {
    return (
      <div className="w-full">
        <div className="rounded-t-2xl bg-zinc-950 p-3 shadow-xl border border-zinc-800">
          <div className="rounded-lg overflow-hidden bg-white border border-zinc-700">
            <div className="px-3.5 py-2 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              </div>
              <div className="flex-1 max-w-xs mx-auto px-3 py-0.5 rounded bg-white border border-zinc-200 text-[10px] font-mono text-zinc-600 text-center truncate">
                https://tapwithdev.in/{card.slug}/review
              </div>
              <span className="text-[10px] font-mono text-zinc-400 shrink-0">macOS</span>
            </div>
            <div className={`${compact ? 'max-h-[360px]' : 'max-h-[520px]'} overflow-y-auto`}>
              <AiReviewPagePreview
                card={card}
                layout="mac"
                onSaveVCard={onSaveVCard}
                onActionFeedback={onActionFeedback}
              />
            </div>
          </div>
        </div>
        <div className="h-4 bg-zinc-300 rounded-b-lg border-x border-b border-zinc-400" />
        <div className="mx-auto w-24 h-6 bg-gradient-to-b from-zinc-300 to-zinc-400" />
        <div className="mx-auto w-40 h-2 rounded-full bg-zinc-400" />
      </div>
    );
  }

  // Laptop Frame
  return (
    <div className="w-full">
      <div className="mx-3 rounded-t-xl bg-zinc-900 p-2.5 shadow-xl border border-zinc-800">
        <div className="rounded-md overflow-hidden bg-white">
          <div className="px-3 py-1.5 bg-zinc-900 text-zinc-300 flex items-center justify-between text-[10px] font-mono">
            <span className="px-2.5 py-0.5 rounded-t bg-white text-zinc-900 truncate max-w-[200px]">
              AI Review · {card.businessName}
            </span>
            <span className="text-zinc-400">1280 × 800</span>
          </div>
          <div className="px-3 py-1 bg-zinc-100 border-b border-zinc-200 text-[10px] font-mono text-zinc-600 truncate">
            https://tapwithdev.in/{card.slug}/review
          </div>
          <div className={`${compact ? 'max-h-[340px]' : 'max-h-[500px]'} overflow-y-auto`}>
            <AiReviewPagePreview
              card={card}
              layout="laptop"
              onSaveVCard={onSaveVCard}
              onActionFeedback={onActionFeedback}
            />
          </div>
        </div>
      </div>
      <div className="h-3.5 bg-gradient-to-b from-zinc-300 to-zinc-400 rounded-b-xl border border-zinc-400 flex items-center justify-center">
        <div className="w-14 h-1 rounded-full bg-zinc-500/60" />
      </div>
    </div>
  );
}

export function DevicePreviewStudio({ card, onOpenTapDemo }: DevicePreviewStudioProps) {
  const [selectedDevice, setSelectedDevice] = useState<DeviceTarget>('all');
  const [previewToast, setPreviewToast] = useState<string | null>(null);

  const handleActionFeedback = (msg: string) => {
    setPreviewToast(msg);
    setTimeout(() => setPreviewToast(null), 2400);
  };

  const handleSaveVCard = () => {
    downloadBusinessVCard(card);
    handleActionFeedback(`Downloaded ${card.slug}.vcf contact file`);
  };

  const deviceButtons: Array<{
    id: DeviceTarget;
    label: string;
    icon: typeof Monitor;
    meta: string;
  }> = [
    { id: 'all', label: 'All 4 Screens', icon: Monitor, meta: 'Side-by-side' },
    { id: 'phone', label: 'Phone', icon: Smartphone, meta: '390×844' },
    { id: 'tablet', label: 'Tablet', icon: Tablet, meta: '768×1024' },
    { id: 'mac', label: 'Mac', icon: Monitor, meta: '1440×900' },
    { id: 'laptop', label: 'Laptop', icon: Laptop, meta: '1280×800' },
  ];

  const activeSpec = selectedDevice === 'all' ? null : DEVICE_SPECS[selectedDevice];

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-xl border border-zinc-200 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-zinc-500">
            AI Review Page Multi-Device Demo · {card.businessName}
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold text-zinc-950">
            Live AI Review Page preview across Customer Phone, Tablet, Mac & Laptop
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {deviceButtons.map((btn) => {
            const Icon = btn.icon;
            const active = selectedDevice === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setSelectedDevice(btn.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                  active
                    ? 'border-zinc-950 bg-zinc-950 text-white'
                    : 'border-zinc-200 bg-[#FAFAFA] text-zinc-700 hover:border-zinc-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{btn.label}</span>
                <span className={`text-[10px] font-mono ${active ? 'text-zinc-300' : 'text-zinc-400'}`}>
                  {btn.meta}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {previewToast && (
        <div className="px-4 py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-medium flex items-center justify-between">
          <span>AI Review Demo: {previewToast}</span>
          <span className="font-mono text-zinc-400">tapwithdev.in/{card.slug}/review</span>
        </div>
      )}

      {selectedDevice === 'all' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Customer Phone */}
          <div className="lg:col-span-4 p-5 rounded-xl border border-zinc-200 bg-white space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-mono text-[#1D4ED8]">{DEVICE_SPECS.phone.viewport}</p>
                <h3 className="mt-0.5 font-display text-base font-semibold text-zinc-950">
                  1. Customer Phone
                </h3>
                <p className="text-xs text-zinc-500">{DEVICE_SPECS.phone.shortTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDevice('phone')}
                className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-zinc-200 hover:bg-zinc-50 shrink-0"
              >
                Inspect Details
              </button>
            </div>

            <DeviceHardwareFrame
              device="phone"
              card={card}
              compact
              onSaveVCard={handleSaveVCard}
              onActionFeedback={handleActionFeedback}
            />

            <div className="pt-3 border-t border-zinc-100 space-y-1.5 text-xs text-zinc-600">
              <p>
                <strong className="text-zinc-900">Trigger:</strong> {DEVICE_SPECS.phone.triggerMethod}
              </p>
              <p>
                <strong className="text-zinc-900">Above the fold:</strong> {DEVICE_SPECS.phone.aboveTheFold}
              </p>
            </div>
          </div>

          {/* Tablet */}
          <div className="lg:col-span-8 p-5 rounded-xl border border-zinc-200 bg-white space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-mono text-[#1D4ED8]">{DEVICE_SPECS.tablet.viewport}</p>
                <h3 className="mt-0.5 font-display text-base font-semibold text-zinc-950">
                  2. Customer Tablet Screen
                </h3>
                <p className="text-xs text-zinc-500">{DEVICE_SPECS.tablet.shortTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDevice('tablet')}
                className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-zinc-200 hover:bg-zinc-50 shrink-0"
              >
                Inspect Details
              </button>
            </div>

            <DeviceHardwareFrame
              device="tablet"
              card={card}
              compact
              onSaveVCard={handleSaveVCard}
              onActionFeedback={handleActionFeedback}
            />

            <div className="pt-3 border-t border-zinc-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-zinc-600">
              <p>
                <strong className="text-zinc-900">Layout:</strong> {DEVICE_SPECS.tablet.aspectRatio}
              </p>
              <p>
                <strong className="text-zinc-900">Best for:</strong> {DEVICE_SPECS.tablet.bestFor}
              </p>
            </div>
          </div>

          {/* Mac Screen */}
          <div className="lg:col-span-6 p-5 rounded-xl border border-zinc-200 bg-white space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-mono text-[#1D4ED8]">{DEVICE_SPECS.mac.viewport}</p>
                <h3 className="mt-0.5 font-display text-base font-semibold text-zinc-950">
                  3. Mac / iMac Display
                </h3>
                <p className="text-xs text-zinc-500">{DEVICE_SPECS.mac.shortTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDevice('mac')}
                className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-zinc-200 hover:bg-zinc-50 shrink-0"
              >
                Inspect Details
              </button>
            </div>

            <DeviceHardwareFrame
              device="mac"
              card={card}
              compact
              onSaveVCard={handleSaveVCard}
              onActionFeedback={handleActionFeedback}
            />

            <div className="pt-3 border-t border-zinc-100 space-y-1.5 text-xs text-zinc-600">
              <p>
                <strong className="text-zinc-900">Layout:</strong> {DEVICE_SPECS.mac.aspectRatio}
              </p>
              <p>
                <strong className="text-zinc-900">Key feature:</strong> AI Review Studio + QR phone handoff
              </p>
            </div>
          </div>

          {/* Laptop Screen */}
          <div className="lg:col-span-6 p-5 rounded-xl border border-zinc-200 bg-white space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-mono text-[#1D4ED8]">{DEVICE_SPECS.laptop.viewport}</p>
                <h3 className="mt-0.5 font-display text-base font-semibold text-zinc-950">
                  4. Laptop / Ultrabook Screen
                </h3>
                <p className="text-xs text-zinc-500">{DEVICE_SPECS.laptop.shortTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDevice('laptop')}
                className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-zinc-200 hover:bg-zinc-50 shrink-0"
              >
                Inspect Details
              </button>
            </div>

            <DeviceHardwareFrame
              device="laptop"
              card={card}
              compact
              onSaveVCard={handleSaveVCard}
              onActionFeedback={handleActionFeedback}
            />

            <div className="pt-3 border-t border-zinc-100 space-y-1.5 text-xs text-zinc-600">
              <p>
                <strong className="text-zinc-900">Layout:</strong> {DEVICE_SPECS.laptop.aspectRatio}
              </p>
              <p>
                <strong className="text-zinc-900">Best for:</strong> {DEVICE_SPECS.laptop.bestFor}
              </p>
            </div>
          </div>
        </div>
      )}

      {activeSpec && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 p-6 rounded-xl border border-zinc-200 bg-white">
            <DeviceHardwareFrame
              device={activeSpec.id}
              card={card}
              onSaveVCard={handleSaveVCard}
              onActionFeedback={handleActionFeedback}
            />
          </div>

          <div className="lg:col-span-5 p-6 rounded-xl border border-zinc-200 bg-white space-y-5">
            <div>
              <span className="text-xs font-mono text-[#1D4ED8]">{activeSpec.osLabel}</span>
              <h3 className="mt-1 font-display text-2xl font-semibold text-zinc-950">
                {activeSpec.label}
              </h3>
              <p className="text-xs text-zinc-500">{activeSpec.shortTitle}</p>
            </div>

            <dl className="space-y-3 text-xs border-t border-zinc-100 pt-4">
              <div>
                <dt className="font-semibold text-zinc-900">Viewport & Breakpoint</dt>
                <dd className="mt-0.5 font-mono text-zinc-600">{activeSpec.viewport}</dd>
              </div>
              <div>
                <dt className="font-semibold text-zinc-900">Grid & Orientation</dt>
                <dd className="mt-0.5 text-zinc-600">{activeSpec.aspectRatio}</dd>
              </div>
              <div>
                <dt className="font-semibold text-zinc-900">Customer Trigger</dt>
                <dd className="mt-0.5 text-zinc-600">{activeSpec.triggerMethod}</dd>
              </div>
              <div>
                <dt className="font-semibold text-zinc-900">AI Review Layout Behavior</dt>
                <dd className="mt-0.5 text-zinc-600 leading-relaxed">
                  {activeSpec.layoutArchitecture}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-zinc-900">Above-the-Fold Content</dt>
                <dd className="mt-0.5 text-zinc-600">{activeSpec.aboveTheFold}</dd>
              </div>
              <div>
                <dt className="font-semibold text-zinc-900">Touch & Performance Spec</dt>
                <dd className="mt-0.5 text-zinc-600">{activeSpec.interactionSpec}</dd>
              </div>
            </dl>

            <div className="pt-4 border-t border-zinc-100 space-y-2">
              <p className="text-xs font-semibold text-zinc-900">AI Review UX Details</p>
              <ul className="space-y-2 text-xs text-zinc-600">
                {activeSpec.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-zinc-100 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onOpenTapDemo}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg"
              >
                Open Live Tap Demo Simulator
              </button>
              <button
                type="button"
                onClick={() => setSelectedDevice('all')}
                className="px-4 py-2 text-xs font-medium text-zinc-800 bg-[#FAFAFA] hover:bg-zinc-100 border border-zinc-200 rounded-lg"
              >
                Back to All 4 Screens
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
