import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  ExternalLink,
  Minus,
  Plus,
  ShieldCheck,
  Sliders,
  Smartphone,
} from 'lucide-react';
import type {
  CardFinish,
  CardOrder,
  ExtraLink,
  NfcCardConfig,
  SocialPlatformId,
} from '../types';
import { calculateOrderPricing, PRICING_CONSTANTS } from '../types';
import {
  ACCENT_SWATCHES,
  BUSINESS_CATEGORIES,
  EXTRA_LINK_CATALOG,
  FINISH_PRESETS,
  formatInr,
  GENERATED_IMAGES,
} from '../constants';
import { MediaFrame } from './MediaFrame';
import { NfcCardPreview } from './NfcCardPreview';

interface LandingAndBuilderProps {
  activeCard: NfcCardConfig;
  onSaveCard: (card: NfcCardConfig) => Promise<void>;
  onPlaceOrder: (payload: {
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
  }) => Promise<CardOrder>;
  onOpenTapDemo: () => void;
  onOpenDashboard: () => void;
  onOpenArchitecture: () => void;
}

export function LandingAndBuilder({
  activeCard,
  onSaveCard,
  onPlaceOrder,
  onOpenTapDemo,
  onOpenDashboard,
  onOpenArchitecture,
}: LandingAndBuilderProps) {
  const [businessName, setBusinessName] = useState(activeCard.businessName);
  const [category, setCategory] = useState(activeCard.category);
  const [tagline, setTagline] = useState(activeCard.tagline);
  const [googleReviewUrl, setGoogleReviewUrl] = useState(activeCard.googleReviewUrl);
  const [finish, setFinish] = useState<CardFinish>(activeCard.finish);
  const [accentColor, setAccentColor] = useState(activeCard.accentColor);
  const [extraLinks, setExtraLinks] = useState<ExtraLink[]>(activeCard.extraLinks);
  const [premiumUpgrade, setPremiumUpgrade] = useState(activeCard.premiumUpgrade);
  const [aiReviewAssistantEnabled, setAiReviewAssistantEnabled] = useState(
    activeCard.aiReviewAssistantEnabled
  );
  const [quantity, setQuantity] = useState(1);

  // Order form state
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [designNotes, setDesignNotes] = useState('');

  const [savingCard, setSavingCard] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<CardOrder | null>(null);

  const enabledLinks = extraLinks.filter((l) => l.enabled);
  const pricing = calculateOrderPricing(enabledLinks.length, quantity, premiumUpgrade);

  const slug =
    businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'your-business';

  const isPlatformAdded = (platform: SocialPlatformId) =>
    extraLinks.some((l) => l.platform === platform && l.enabled);

  const togglePlatform = (platform: SocialPlatformId) => {
    const existing = extraLinks.find((l) => l.platform === platform);
    if (existing) {
      setExtraLinks((prev) =>
        prev.map((item) =>
          item.platform === platform ? { ...item, enabled: !item.enabled } : item
        )
      );
      return;
    }
    const preset = EXTRA_LINK_CATALOG.find((c) => c.platform === platform);
    if (!preset) return;
    setExtraLinks((prev) => [
      ...prev,
      {
        id: `lnk_${platform}_${Date.now()}`,
        platform,
        label: preset.defaultLabel,
        url: preset.placeholderUrl,
        enabled: true,
      },
    ]);
  };

  const updateLinkField = (id: string, field: 'label' | 'url', value: string) => {
    setExtraLinks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleSaveAndPreview = async () => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    if (!businessName.trim()) {
      setErrorMsg('Enter your business name before saving the card profile.');
      return;
    }
    setSavingCard(true);
    try {
      await onSaveCard({
        ...activeCard,
        slug,
        businessName: businessName.trim(),
        category,
        tagline: tagline.trim(),
        googleReviewUrl: googleReviewUrl.trim(),
        finish,
        accentColor,
        extraLinks,
        premiumUpgrade,
        aiReviewAssistantEnabled,
        updatedAt: new Date().toISOString(),
      });
      setFeedbackMsg('Card profile saved. Opening live tap simulator.');
      onOpenTapDemo();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save card configuration.');
    } finally {
      setSavingCard(false);
    }
  };

  const handleOrderSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedbackMsg(null);

    if (!businessName.trim() || !contactName.trim() || !contactEmail.trim() || !contactPhone.trim()) {
      setErrorMsg('Please complete business name, contact name, email, and phone number.');
      return;
    }

    setSubmittingOrder(true);
    try {
      const order = await onPlaceOrder({
        cardId: activeCard.id,
        businessName: businessName.trim(),
        category,
        tagline: tagline.trim(),
        googleReviewUrl: googleReviewUrl.trim(),
        finish,
        accentColor,
        extraLinks,
        premiumUpgrade,
        aiReviewAssistantEnabled,
        quantity,
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        shippingCity: shippingCity.trim() || 'India',
        designNotes: designNotes.trim(),
      });
      setConfirmedOrder(order);
      setShowOrderForm(false);
      setFeedbackMsg(`Order ${order.id} confirmed for ${formatInr(order.pricing.totalInr)}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const scrollToConfigurator = () => {
    const el = document.getElementById('configurator');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-[#FAFAFA]">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium text-zinc-500">
                TapwithDev Hardware & AI Reputation · Sister Brand of Cosmic Dev AI Agency
              </p>
              <h1
                className="mt-4 font-display font-semibold tracking-tight text-zinc-950 leading-[1.06]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)' }}
              >
                Smart NFC review cards with real-time AI sentiment insight.
              </h1>
              <p className="mt-6 text-base lg:text-lg text-zinc-600 leading-relaxed max-w-xl">
                Give walk-in customers a single tap to leave a Google review assisted by AI,
                connect every social platform on one modular card, and track customer sentiment live
                without writing a line of code.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToConfigurator}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Configure Your NFC Card
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenTapDemo}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-zinc-800 bg-white border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Smartphone className="w-4 h-4 text-zinc-500" />
                Try Live Tap Demo
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <MediaFrame
              src={GENERATED_IMAGES.heroStudio}
              alt="Matte black anodized TapwithDev NFC review card beside a modern smartphone on a limestone counter"
              fallbackTitle="TapwithDev Matte Obsidian NFC Card"
              className="w-full h-full min-h-[300px] lg:min-h-[420px] rounded-xl border border-zinc-200"
              imgClassName="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Full-Width Proof & Pricing Clarity Strip */}
        <div className="mt-14 pt-10 border-t border-zinc-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              {formatInr(PRICING_CONSTANTS.BASE_REVIEW_CARD_INR)}
            </p>
            <p className="mt-1.5 text-sm text-zinc-600">
              Base NFC Review Card with AI review assistant and live dashboard
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              +{formatInr(PRICING_CONSTANTS.EXTRA_LINK_INR)}
            </p>
            <p className="mt-1.5 text-sm text-zinc-600">
              Per additional link (Instagram, WhatsApp, YouTube, Website, X, Facebook)
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              Under 15s
            </p>
            <p className="mt-1.5 text-sm text-zinc-600">
              Average smartphone tap-to-review completion across iOS and Android
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              24/7 Care
            </p>
            <p className="mt-1.5 text-sm text-zinc-600">
              TapwithDev Premium custom design support and live technical assistance
            </p>
          </div>
        </div>
      </section>

      {/* Capabilities & Service Architecture */}
      <section className="border-t border-zinc-200 bg-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-zinc-500">Modular Hardware & Software</p>
            <h2 className="mt-2 font-display text-3xl lg:text-4xl font-semibold tracking-tight text-zinc-950">
              Start with a review card. Add every digital channel as you grow.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="p-6 rounded-xl border border-zinc-200 bg-[#FAFAFA] flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-zinc-500">01 · Core Offering</p>
                  <h3 className="mt-3 font-display text-xl font-semibold text-zinc-950">
                    Review-Only NFC Card
                  </h3>
                  <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                    Direct tap-to-review flow encoded onto a durable contactless card. Includes AI
                    drafting prompts so customers finish reviews effortlessly at checkout.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-200 flex items-baseline justify-between">
                  <span className="font-mono text-lg font-semibold text-zinc-950 tabular-nums">
                    {formatInr(PRICING_CONSTANTS.BASE_REVIEW_CARD_INR)}
                  </span>
                  <span className="text-xs text-zinc-500">One-time per card</span>
                </div>
              </div>

              <div className="p-6 rounded-xl border border-zinc-200 bg-[#FAFAFA] flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-zinc-500">02 · Expanded Reach</p>
                  <h3 className="mt-3 font-display text-xl font-semibold text-zinc-950">
                    Modular Extra Social Links
                  </h3>
                  <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                    Attach Instagram, YouTube, WhatsApp, official website, X (Twitter), Facebook,
                    digital menus, or UPI pay links directly to the same NFC card.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-200 flex items-baseline justify-between">
                  <span className="font-mono text-lg font-semibold text-zinc-950 tabular-nums">
                    +{formatInr(PRICING_CONSTANTS.EXTRA_LINK_INR)}
                  </span>
                  <span className="text-xs text-zinc-500">Per extra link attached</span>
                </div>
              </div>

              <div className="p-6 rounded-xl border border-zinc-200 bg-[#FAFAFA] flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-zinc-500">03 · Real-Time Intelligence</p>
                  <h3 className="mt-3 font-display text-xl font-semibold text-zinc-950">
                    AI Sentiment Dashboard
                  </h3>
                  <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                    Every submitted review is scored instantly for polarity, customer emotion,
                    operational topics, and urgency, with one-click AI reply suggestions.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-200 flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-700">Included with every card</span>
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                  >
                    Open Dashboard
                  </button>
                </div>
              </div>

              <div className="p-6 rounded-xl border border-zinc-900 bg-zinc-950 text-white flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-zinc-400">04 · Premium Upgrade</p>
                  <h3 className="mt-3 font-display text-xl font-semibold text-white">
                    TapwithDev Premium Care
                  </h3>
                  <p className="mt-2 text-sm text-zinc-300 leading-relaxed">
                    Dedicated brand artwork customization by Cosmic Dev designers, priority NFC
                    re-encoding, and 24/7 technical assistance for multi-branch setups.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-800 flex items-baseline justify-between">
                  <span className="font-mono text-lg font-semibold text-white tabular-nums">
                    +{formatInr(PRICING_CONSTANTS.PREMIUM_UPGRADE_INR)}
                  </span>
                  <span className="text-xs text-zinc-400">Custom design + 24/7 SLA</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-6">
              <MediaFrame
                src={GENERATED_IMAGES.cardFinishes}
                alt="Three TapwithDev NFC card finishes in matte obsidian black metal, brushed titanium, and arctic matte white"
                fallbackTitle="Hardware Material Finishes"
                className="flex-1 min-h-[220px] rounded-xl border border-zinc-200"
              />
              <MediaFrame
                src={GENERATED_IMAGES.retailCounter}
                alt="Customer tapping a smartphone against a TapwithDev matte black NFC card at a specialty cafe counter"
                fallbackTitle="Countertop Tap Experience"
                className="flex-1 min-h-[220px] rounded-xl border border-zinc-200"
              />
            </div>
          </div>
        </div>
      </section>

      {/* No-Code Card Configurator & Live Quote Engine */}
      <section id="configurator" className="border-t border-zinc-200 bg-[#FAFAFA] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-zinc-200">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-zinc-500">Zero-Code Card Studio</p>
              <h2 className="mt-2 font-display text-3xl lg:text-4xl font-semibold tracking-tight text-zinc-950">
                Customize your NFC card and calculate exact pricing.
              </h2>
              <p className="mt-3 text-sm lg:text-base text-zinc-600">
                Set your business details, pick a hardware finish, toggle any social or web links
                you need at ₹1,000 each, and test the live customer tap flow immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenArchitecture}
              className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 hover:text-zinc-950 px-3.5 py-2 rounded-lg border border-zinc-200 bg-white whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              <Sliders className="w-3.5 h-3.5" />
              View Technical Architecture
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: No-Code Configuration Controls */}
            <div className="lg:col-span-7 space-y-8">
              {/* Step 1: Business Identity */}
              <div className="p-6 sm:p-7 rounded-xl border border-zinc-200 bg-white space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-zinc-950">
                    1. Business Profile & Review Destination
                  </h3>
                  <span className="text-xs font-mono text-zinc-500">Included · ₹2,000 base</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="cfg-business-name"
                      className="block text-xs font-medium text-zinc-700 mb-1.5"
                    >
                      Business Name
                    </label>
                    <input
                      id="cfg-business-name"
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Verve Specialty Roasters"
                      className="w-full px-3.5 py-2.5 text-sm text-zinc-950 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cfg-category"
                      className="block text-xs font-medium text-zinc-700 mb-1.5"
                    >
                      Business Category
                    </label>
                    <select
                      id="cfg-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm text-zinc-950 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                    >
                      {BUSINESS_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cfg-tagline"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Welcome Line on Tap Page
                  </label>
                  <input
                    id="cfg-tagline"
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Short welcome message displayed when a customer taps your card"
                    className="w-full px-3.5 py-2.5 text-sm text-zinc-950 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cfg-review-url"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Google Review Page URL
                  </label>
                  <input
                    id="cfg-review-url"
                    type="url"
                    value={googleReviewUrl}
                    onChange={(e) => setGoogleReviewUrl(e.target.value)}
                    placeholder="https://g.page/r/your-business/review"
                    className="w-full px-3.5 py-2.5 text-sm font-mono text-zinc-900 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                  />
                </div>

                <label className="flex items-start gap-3 pt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiReviewAssistantEnabled}
                    onChange={(e) => setAiReviewAssistantEnabled(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-zinc-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <div>
                    <span className="text-sm font-medium text-zinc-900">
                      Enable AI Review Assistant on Customer Tap Page
                    </span>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Helps customers convert quick impressions into genuine 2-sentence reviews
                      while streaming sentiment directly to your dashboard.
                    </p>
                  </div>
                </label>
              </div>

              {/* Step 2: Material Finish & Accent */}
              <div className="p-6 sm:p-7 rounded-xl border border-zinc-200 bg-white space-y-5">
                <h3 className="font-display text-lg font-semibold text-zinc-950">
                  2. Hardware Finish & Brand Accent
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {FINISH_PRESETS.map((preset) => {
                    const selected = finish === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setFinish(preset.id)}
                        className={`flex items-center gap-3.5 p-3.5 rounded-lg border text-left transition-colors ${
                          selected
                            ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04]'
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <span
                          className="w-8 h-8 rounded-md border border-black/15 shrink-0"
                          style={{ backgroundColor: preset.swatchHex }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-950 truncate">
                            {preset.name}
                          </p>
                          <p className="text-xs text-zinc-500 truncate">{preset.material}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <p className="text-xs font-medium text-zinc-700 mb-2">Card & Tap Page Accent</p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {ACCENT_SWATCHES.map((swatch) => {
                      const active = accentColor === swatch.hex;
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => setAccentColor(swatch.hex)}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'border-zinc-950 bg-zinc-950 text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-sm shrink-0"
                            style={{ backgroundColor: swatch.hex }}
                            aria-hidden="true"
                          />
                          {swatch.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Step 3: Modular Extra Links (+₹1,000 each) */}
              <div className="p-6 sm:p-7 rounded-xl border border-zinc-200 bg-white space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-zinc-950">
                      3. Attach Extra Platform Links
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Optional add-ons for expanded reach. Leave all unchecked for a ₹2,000
                      review-only card.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-medium text-zinc-900 tabular-nums">
                    +₹1,000 / link · {enabledLinks.length} selected
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {EXTRA_LINK_CATALOG.map((item) => {
                    const active = isPlatformAdded(item.platform);
                    return (
                      <button
                        key={item.platform}
                        type="button"
                        onClick={() => togglePlatform(item.platform)}
                        className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-left text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                            : 'border-zinc-200 bg-[#FAFAFA] text-zinc-800 hover:border-zinc-300'
                        }`}
                      >
                        <span className="truncate">{item.defaultLabel}</span>
                        {active ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 shrink-0 opacity-60" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {enabledLinks.length > 0 && (
                  <div className="pt-4 border-t border-zinc-200 space-y-3">
                    <p className="text-xs font-medium text-zinc-700">
                      Destination URLs ({enabledLinks.length} active ·{' '}
                      <span className="font-mono tabular-nums">
                        +{formatInr(enabledLinks.length * PRICING_CONSTANTS.EXTRA_LINK_INR)}
                      </span>
                      )
                    </p>
                    {enabledLinks.map((link) => (
                      <div
                        key={link.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                      >
                        <input
                          type="text"
                          value={link.label}
                          onChange={(e) => updateLinkField(link.id, 'label', e.target.value)}
                          aria-label={`${link.platform} button label`}
                          className="sm:col-span-4 px-3 py-2 text-xs font-medium text-zinc-900 bg-[#FAFAFA] border border-zinc-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                        />
                        <input
                          type="url"
                          value={link.url}
                          onChange={(e) => updateLinkField(link.id, 'url', e.target.value)}
                          aria-label={`${link.platform} destination URL`}
                          className="sm:col-span-7 px-3 py-2 text-xs font-mono text-zinc-700 bg-white border border-zinc-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                        />
                        <button
                          type="button"
                          onClick={() => togglePlatform(link.platform)}
                          className="sm:col-span-1 px-2.5 py-2 text-xs font-medium text-zinc-500 hover:text-red-600 transition-colors"
                          title="Remove link"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 4: TapwithDev Premium Upgrade */}
              <div
                className={`p-6 sm:p-7 rounded-xl border transition-colors ${
                  premiumUpgrade
                    ? 'border-zinc-950 bg-zinc-950 text-white'
                    : 'border-zinc-200 bg-white text-zinc-950'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <ShieldCheck
                        className={`w-4 h-4 ${premiumUpgrade ? 'text-blue-400' : 'text-[#1D4ED8]'}`}
                      />
                      <span
                        className={`text-xs font-mono ${
                          premiumUpgrade ? 'text-zinc-400' : 'text-zinc-500'
                        }`}
                      >
                        Optional Service Upgrade · Cosmic Dev AI Agency
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold">
                      TapwithDev Premium Design & 24/7 Technical Assistance
                    </h3>
                    <p
                      className={`text-sm leading-relaxed max-w-xl ${
                        premiumUpgrade ? 'text-zinc-300' : 'text-zinc-600'
                      }`}
                    >
                      Includes bespoke laser-engraved brand artwork created by our design team,
                      priority replacement warranty, unlimited zero-downtime link re-routing, and
                      24/7 direct WhatsApp & phone technical support.
                    </p>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                    <span className="font-mono text-lg font-semibold tabular-nums">
                      +{formatInr(PRICING_CONSTANTS.PREMIUM_UPGRADE_INR)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPremiumUpgrade((prev) => !prev)}
                      className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        premiumUpgrade
                          ? 'bg-white text-zinc-950 hover:bg-zinc-200'
                          : 'bg-zinc-950 text-white hover:bg-zinc-800'
                      }`}
                    >
                      {premiumUpgrade ? 'Premium Included' : 'Add Premium Upgrade'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Live Card Preview & Transparent Quote Breakdown */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
              <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-6">
                <NfcCardPreview
                  businessName={businessName}
                  category={category}
                  slug={slug}
                  finish={finish}
                  accentColor={accentColor}
                  extraLinks={extraLinks}
                  premiumUpgrade={premiumUpgrade}
                />

                {/* Quantity & Itemized Breakdown */}
                <div className="pt-5 border-t border-zinc-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-zinc-900">Card Quantity</span>
                    <div className="inline-flex items-center border border-zinc-200 rounded-lg bg-[#FAFAFA]">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="p-2 text-zinc-700 hover:text-zinc-950"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3.5 font-mono text-sm font-semibold text-zinc-950 tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                        aria-label="Increase quantity"
                        className="p-2 text-zinc-700 hover:text-zinc-950"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <dl className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between text-zinc-600">
                      <dt>Base NFC Review Card</dt>
                      <dd className="font-mono text-zinc-950 tabular-nums">
                        {formatInr(pricing.baseReviewCardInr)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between text-zinc-600">
                      <dt>
                        Extra Links ({pricing.extraLinksCount} ×{' '}
                        {formatInr(PRICING_CONSTANTS.EXTRA_LINK_INR)})
                      </dt>
                      <dd className="font-mono text-zinc-950 tabular-nums">
                        {formatInr(pricing.extraLinksTotalInr)}
                      </dd>
                    </div>
                    {quantity > 1 && (
                      <div className="flex items-center justify-between text-zinc-600">
                        <dt>
                          Per-Card Total × {quantity} Cards
                        </dt>
                        <dd className="font-mono text-zinc-950 tabular-nums">
                          {formatInr(pricing.cardsSubtotalInr)}
                        </dd>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-zinc-600">
                      <dt>TapwithDev Premium Care</dt>
                      <dd className="font-mono text-zinc-950 tabular-nums">
                        {premiumUpgrade ? formatInr(pricing.premiumUpgradeInr) : 'Not added'}
                      </dd>
                    </div>
                    <div className="pt-3 border-t border-zinc-200 flex items-baseline justify-between">
                      <dt className="font-display text-base font-semibold text-zinc-950">
                        Total Payable
                      </dt>
                      <dd className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
                        {formatInr(pricing.totalInr)}
                      </dd>
                    </div>
                  </dl>

                  {errorMsg && (
                    <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                      {errorMsg}
                    </p>
                  )}

                  {feedbackMsg && (
                    <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
                      {feedbackMsg}
                    </p>
                  )}

                  <div className="flex flex-col gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setConfirmedOrder(null);
                        setShowOrderForm((prev) => !prev);
                      }}
                      className="w-full py-3 px-4 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap"
                    >
                      {showOrderForm ? 'Hide Order Details' : `Place Order — ${formatInr(pricing.totalInr)}`}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAndPreview}
                      disabled={savingCard}
                      className="w-full py-2.5 px-4 text-sm font-medium text-zinc-800 bg-[#FAFAFA] hover:bg-zinc-100 border border-zinc-200 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      {savingCard ? 'Saving Profile...' : 'Save & Test Live Customer Tap Page'}
                    </button>
                  </div>
                </div>

                {/* Inline Order Checkout Form */}
                {showOrderForm && (
                  <form
                    onSubmit={handleOrderSubmit}
                    className="pt-5 border-t border-zinc-200 space-y-3.5"
                  >
                    <p className="text-xs font-medium text-zinc-700">
                      Delivery & Setup Contact Details
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Your full name"
                        className="px-3 py-2 text-sm text-zinc-900 bg-white border border-zinc-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                      />
                      <input
                        type="tel"
                        required
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="WhatsApp / Phone (+91)"
                        className="px-3 py-2 text-sm text-zinc-900 bg-white border border-zinc-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="Business email"
                        className="px-3 py-2 text-sm text-zinc-900 bg-white border border-zinc-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                      />
                      <input
                        type="text"
                        value={shippingCity}
                        onChange={(e) => setShippingCity(e.target.value)}
                        placeholder="City for dispatch"
                        className="px-3 py-2 text-sm text-zinc-900 bg-white border border-zinc-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={designNotes}
                      onChange={(e) => setDesignNotes(e.target.value)}
                      placeholder="Optional logo engraving or layout notes for our design team"
                      className="w-full px-3 py-2 text-sm text-zinc-900 bg-white border border-zinc-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                    />
                    <button
                      type="submit"
                      disabled={submittingOrder}
                      className="w-full py-2.5 px-4 text-sm font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-60"
                    >
                      {submittingOrder ? 'Confirming Order...' : 'Confirm & Create Card Order'}
                    </button>
                  </form>
                )}

                {confirmedOrder && (
                  <div className="pt-5 border-t border-zinc-200 space-y-2 text-xs text-zinc-700">
                    <p className="font-semibold text-zinc-950">
                      Order Reference: <span className="font-mono">{confirmedOrder.id}</span>
                    </p>
                    <p>
                      Status: {confirmedOrder.status} · {confirmedOrder.quantity} card(s) ·{' '}
                      <span className="font-mono">{formatInr(confirmedOrder.pricing.totalInr)}</span>
                    </p>
                    <p className="text-zinc-500">
                      Your card profile is now active in the Live Tap Demo and Sentiment Dashboard.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sister Brand: Cosmic Dev AI Agency */}
      <section className="border-t border-zinc-200 bg-zinc-950 text-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-zinc-400">
                  Sister Brand · Enterprise Digital Engineering
                </p>
                <h2 className="mt-3 font-display text-3xl lg:text-4xl font-semibold tracking-tight text-white">
                  Built by Cosmic Dev AI Agency for businesses ready to scale beyond the counter.
                </h2>
                <p className="mt-5 text-sm lg:text-base text-zinc-300 leading-relaxed">
                  TapwithDev handles your physical customer touchpoint and real-time review
                  intelligence. When your business needs custom AI customer support agents,
                  high-conversion commerce storefronts, CRM automation, or cloud platforms, our
                  sister agency Cosmic Dev AI Agency engineers the complete digital stack.
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
                <div>
                  <p className="font-medium text-white">Custom AI Agents</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    WhatsApp booking bots, voice intake, and automated CRM follow-ups.
                  </p>
                </div>
                <div>
                  <p className="font-medium text-white">Web & Commerce</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Production web apps, booking portals, and multi-location dashboards.
                  </p>
                </div>
                <div>
                  <p className="font-medium text-white">24/7 Support SLA</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Direct engineering assistance for TapwithDev Premium partners.
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <button
                  type="button"
                  onClick={onOpenArchitecture}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Inspect Full Technical Architecture
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <MediaFrame
                src={GENERATED_IMAGES.cosmicStudio}
                alt="Cosmic Dev AI Agency modern architectural engineering studio"
                fallbackTitle="Cosmic Dev AI Agency Studio"
                className="w-full h-full min-h-[280px] lg:min-h-[380px] rounded-xl border border-zinc-800"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
