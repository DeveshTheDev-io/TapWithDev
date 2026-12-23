import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BellRing,
  Check,
  CreditCard,
  MonitorSmartphone,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Star,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import type {
  CardFinish,
  CardOrder,
  CardServiceItem,
  ExtraLink,
  HardwareFormFactor,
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
  HARDWARE_CATALOG,
  type PlatformOption,
} from '../constants';
import { MediaFrame } from './MediaFrame';
import { NfcCardPreview } from './NfcCardPreview';
import { PlatformIcon } from './PlatformIcon';
import { PlatformShowcase } from './PlatformShowcase';
import {
  BlurText,
  BorderBeamFrame,
  CountUp,
  NfcTapPulseGraphic,
  PlatformMarquee,
  Reveal,
  ShimmerButton,
  ShinyText,
  SpotlightCard,
} from './ui/MotionPrimitives';
import { motion } from 'motion/react';

interface LandingAndBuilderProps {
  activeCard: NfcCardConfig;
  onSaveCard: (card: NfcCardConfig) => Promise<void>;
  onPlaceOrder: (payload: {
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
  }) => Promise<CardOrder>;
  onOpenHospitality: () => void;
  onOpenTapDemo: () => void;
  onOpenDashboard: () => void;
}

export function LandingAndBuilder({
  activeCard,
  onSaveCard,
  onPlaceOrder,
  onOpenHospitality,
  onOpenTapDemo,
  onOpenDashboard,
}: LandingAndBuilderProps) {
  const [businessName, setBusinessName] = useState(activeCard.businessName);
  const [category, setCategory] = useState(activeCard.category);
  const [tagline, setTagline] = useState(activeCard.tagline);
  const [aboutBio, setAboutBio] = useState(activeCard.aboutBio ?? '');
  const [cardPhone, setCardPhone] = useState(activeCard.contactPhone ?? '');
  const [cardEmail, setCardEmail] = useState(activeCard.contactEmail ?? '');
  const [location, setLocation] = useState(activeCard.location ?? '');
  const [googleReviewUrl, setGoogleReviewUrl] = useState(activeCard.googleReviewUrl);
  const [hardwareType, setHardwareType] = useState<HardwareFormFactor>(
    activeCard.hardwareType ?? 'review-card'
  );
  const [finish, setFinish] = useState<CardFinish>(activeCard.finish ?? 'obsidian-metal');
  const [accentColor, setAccentColor] = useState<string>(activeCard.accentColor || '#1D4ED8');
  const [extraLinks, setExtraLinks] = useState<ExtraLink[]>(activeCard.extraLinks);
  const [services, setServices] = useState<CardServiceItem[]>(activeCard.services ?? []);
  const [premiumUpgrade, setPremiumUpgrade] = useState(activeCard.premiumUpgrade);
  const [aiReviewAssistantEnabled, setAiReviewAssistantEnabled] = useState(
    activeCard.aiReviewAssistantEnabled
  );
  const [quantity, setQuantity] = useState(1);
  const [platformCategoryFilter, setPlatformCategoryFilter] =
    useState<'All' | PlatformOption['category']>('All');
  const [platformSearch, setPlatformSearch] = useState('');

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
  const selectedPlatformSet = new Set(enabledLinks.map((l) => l.platform));
  const filteredCatalog = EXTRA_LINK_CATALOG.filter((item) => {
    const matchesCategory =
      platformCategoryFilter === 'All' || item.category === platformCategoryFilter;
    const q = platformSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.defaultLabel.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });
  const selectedHardware =
    HARDWARE_CATALOG.find((h) => h.id === hardwareType) ?? HARDWARE_CATALOG[1];
  const pricing = calculateOrderPricing(
    enabledLinks.length,
    quantity,
    premiumUpgrade,
    hardwareType
  );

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

  const applyPlatformPreset = (platforms: SocialPlatformId[]) => {
    const wanted = new Set(platforms);
    setExtraLinks((prev) => {
      const updated = prev.map((item) => ({
        ...item,
        enabled: wanted.has(item.platform),
      }));
      const existingSet = new Set(updated.map((item) => item.platform));
      const additions: ExtraLink[] = [];
      platforms.forEach((platform, idx) => {
        if (!existingSet.has(platform)) {
          const preset = EXTRA_LINK_CATALOG.find((c) => c.platform === platform);
          if (preset) {
            additions.push({
              id: `lnk_${platform}_${Date.now()}_${idx}`,
              platform,
              label: preset.defaultLabel,
              url: preset.placeholderUrl,
              enabled: true,
            });
          }
        }
      });
      return [...updated, ...additions];
    });
  };

  const updateLinkField = (id: string, field: 'label' | 'url', value: string) => {
    setExtraLinks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const addServiceItem = () => {
    setServices((prev) => [
      ...prev,
      {
        id: `srv_${Date.now()}`,
        title: 'Custom NFC Card / Service',
        description: 'Describe what customers get when they tap or enquire.',
        priceLabel: '₹999',
        category: 'Service',
      },
    ]);
  };

  const updateServiceField = (
    id: string,
    field: keyof Omit<CardServiceItem, 'id'>,
    value: string
  ) => {
    setServices((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeServiceItem = (id: string) => {
    setServices((prev) => prev.filter((item) => item.id !== id));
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
        aboutBio: aboutBio.trim() || undefined,
        contactPhone: cardPhone.trim() || undefined,
        contactEmail: cardEmail.trim() || undefined,
        location: location.trim() || undefined,
        googleReviewUrl: googleReviewUrl.trim(),
        hardwareType,
        finish,
        accentColor,
        extraLinks,
        services: services.filter((s) => s.title.trim()),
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
        aboutBio: aboutBio.trim() || undefined,
        cardPhone: cardPhone.trim() || undefined,
        cardEmail: cardEmail.trim() || undefined,
        location: location.trim() || undefined,
        googleReviewUrl: googleReviewUrl.trim(),
        hardwareType,
        finish,
        accentColor,
        extraLinks,
        services: services.filter((s) => s.title.trim()),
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
      {/* Hero Section (Linear / Stripe / Aceternity / MotionSites inspired) */}
      <section className="relative overflow-hidden bg-grid-subtle border-b border-zinc-200/70">
        {/* Soft ambient radial spotlight aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full opacity-55 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(29,78,216,0.16) 0%, rgba(147,197,253,0.10) 42%, transparent 72%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-6 lg:px-8 pt-12 pb-14 lg:pt-20 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-zinc-200 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.08)] text-xs font-medium"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <ShinyText>TapwithDev · Smart NFC Hardware &amp; Table Systems</ShinyText>
              </motion.div>

              <h1
                className="mt-5 font-display font-semibold tracking-tight text-zinc-950 leading-[1.04]"
                style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.85rem)' }}
              >
                <BlurText text="Smart NFC cards built for reviews, dining & real-time AI insight." />
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.25 }}
                className="mt-6 text-base lg:text-lg text-zinc-600 leading-relaxed max-w-xl"
              >
                Give walk-in customers a single tap to leave a Google review assisted by AI,
                power restaurant tables with menu, ordering, waiter call &amp; UPI pay, and track
                customer sentiment live without writing a line of code.
              </motion.p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.35 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <ShimmerButton
                type="button"
                variant="cobalt"
                onClick={scrollToConfigurator}
                className="px-6 py-3 text-sm whitespace-nowrap shrink-0"
              >
                Configure Your NFC Card
                <ArrowRight className="w-4 h-4" />
              </ShimmerButton>
              <ShimmerButton
                type="button"
                variant="obsidian"
                onClick={onOpenHospitality}
                className="px-5 py-3 text-sm whitespace-nowrap shrink-0"
              >
                <UtensilsCrossed className="w-4 h-4 text-blue-400" />
                For Restaurants &amp; Hotels
              </ShimmerButton>
              <button
                type="button"
                onClick={onOpenTapDemo}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-zinc-800 bg-white border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 rounded-lg transition-all active:scale-[0.98] whitespace-nowrap shrink-0 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.08)]"
              >
                <Smartphone className="w-4 h-4 text-zinc-500" />
                Try Live Tap Demo
              </button>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 relative"
          >
            <BorderBeamFrame className="h-full shadow-[0_28px_60px_-28px_rgba(9,9,11,0.38)]">
              <MediaFrame
                src={GENERATED_IMAGES.heroStudio}
                alt="Matte black anodized TapwithDev NFC review card beside a modern smartphone on a limestone counter"
                fallbackTitle="TapwithDev Matte Obsidian NFC Card"
                className="w-full h-full min-h-[320px] lg:min-h-[430px]"
                imgClassName="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
              />
            </BorderBeamFrame>

            {/* Floating Live Proof Badges (21st.dev / MotionSites inspired) */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.5 }}
              className="hidden sm:flex z-20 items-center gap-2.5 absolute -bottom-4 left-5 px-3.5 py-2.5 rounded-xl bg-white/95 backdrop-blur-md border border-zinc-200/90 shadow-[0_14px_30px_-14px_rgba(9,9,11,0.28)]"
            >
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              </div>
              <div>
                <p className="text-xs font-semibold text-zinc-950 leading-none">
                  4.9★ Avg Rating
                </p>
                <p className="text-[10px] font-mono text-emerald-700 mt-1">
                  +312% faster Google reviews
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.62 }}
              className="hidden sm:flex z-20 items-center gap-2 absolute top-4 right-4 px-3 py-1.5 rounded-full bg-zinc-950/90 backdrop-blur-md text-white border border-white/15 shadow-lg text-[11px] font-mono"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              NFC Tap · 0.8s load
            </motion.div>
          </motion.div>
        </div>

        {/* Full-Width Proof & Animated CountUp Strip */}
        <Reveal delay={0.1} className="mt-16 pt-10 border-t border-zinc-200/90 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              <CountUp to={PRICING_CONSTANTS.BASE_REVIEW_CARD_INR} prefix="₹" />
            </p>
            <p className="mt-1.5 text-sm text-zinc-600">
              Base NFC Review Card with AI review assistant and live dashboard
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              <CountUp to={PRICING_CONSTANTS.EXTRA_LINK_INR} prefix="+₹" />
            </p>
            <p className="mt-1.5 text-sm text-zinc-600">
              Per additional link (Instagram, WhatsApp, YouTube, Website, X, Facebook)
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              Under <CountUp to={15} suffix="s" />
            </p>
            <p className="mt-1.5 text-sm text-zinc-600">
              Average smartphone tap-to-review completion across iOS and Android
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-semibold text-zinc-950 tabular-nums">
              <CountUp to={43} suffix="+" /> Links
            </p>
            <p className="mt-1.5 text-sm text-zinc-600">
              Supported social, menu, UPI payment, marketplace &amp; review hubs
            </p>
          </div>
        </Reveal>
        </div>

        {/* Infinite Integration Marquee (21st.dev inspired) */}
        <div className="relative border-t border-zinc-200/70 bg-white/75 backdrop-blur-sm py-3">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <PlatformMarquee />
          </div>
        </div>
      </section>

      {/* Capabilities & Hardware Lineup */}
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
              <SpotlightCard className="p-6 rounded-xl border border-zinc-200 bg-[#FAFAFA]">
                <div className="h-full flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-zinc-500">01 · Digital Visiting Card</p>
                  <h3 className="mt-3 font-display text-xl font-semibold text-zinc-950">
                    NFC Digital Business Card
                  </h3>
                  <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                    Smart contactless business card with one-tap Save Contact (vCard), Call,
                    WhatsApp, Email, service catalog, and endless digital sharing.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-200 flex items-baseline justify-between">
                  <span className="font-mono text-lg font-semibold text-zinc-950 tabular-nums">
                    {formatInr(2000)}
                  </span>
                  <span className="text-xs text-zinc-500">One-time per card</span>
                </div>
                </div>
              </SpotlightCard>

              <SpotlightCard className="p-6 rounded-xl border border-zinc-200 bg-[#FAFAFA]">
                <div className="h-full flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-zinc-500">02 · Reputation & AI</p>
                  <h3 className="mt-3 font-display text-xl font-semibold text-zinc-950">
                    Google Review NFC Card
                  </h3>
                  <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                    Direct tap-to-review flow encoded onto a durable contactless card with AI
                    drafting prompts and instant multi-device preview support.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-200 flex items-baseline justify-between">
                  <span className="font-mono text-lg font-semibold text-zinc-950 tabular-nums">
                    {formatInr(PRICING_CONSTANTS.BASE_REVIEW_CARD_INR)}
                  </span>
                  <span className="text-xs text-zinc-500">AI assistant included</span>
                </div>
                </div>
              </SpotlightCard>

              <SpotlightCard className="p-6 rounded-xl border border-zinc-200 bg-[#FAFAFA]">
                <div className="h-full flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-zinc-500">03 · Countertop & Combo</p>
                  <h3 className="mt-3 font-display text-xl font-semibold text-zinc-950">
                    NFC Standees & 2+1 Combo Pack
                  </h3>
                  <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                    All-in-one tabletop NFC standees and 2+1 bundles (2 NFC Cards + 1 Standee) for
                    reviews, menus, UPI pay, and social channels at reception.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-200 flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold text-zinc-950 tabular-nums">
                    {formatInr(2500)} / {formatInr(4500)}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                  >
                    Preview Screens
                  </button>
                </div>
                </div>
              </SpotlightCard>

              <SpotlightCard
                dark
                spotlightColor="rgba(59, 130, 246, 0.22)"
                className="p-6 rounded-xl border border-zinc-900 bg-zinc-950 text-white"
              >
                <div className="h-full flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-zinc-400">04 · Custom Printing & Care</p>
                  <h3 className="mt-3 font-display text-xl font-semibold text-white">
                    Custom Shapes, Branding & 24/7 Care
                  </h3>
                  <p className="mt-2 text-sm text-zinc-300 leading-relaxed">
                    Custom NFC shapes, tags, and laser engraving manufactured under one roof by
                    TapwithDev designers, plus priority re-encoding and 24/7 SLA.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-800 flex items-baseline justify-between">
                  <span className="font-mono text-lg font-semibold text-white tabular-nums">
                    +{formatInr(PRICING_CONSTANTS.PREMIUM_UPGRADE_INR)}
                  </span>
                  <span className="text-xs text-zinc-400">Custom design + 24/7 SLA</span>
                </div>
                </div>
              </SpotlightCard>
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

      {/* Smart NFC Solution for Restaurants & Hotels Showcase */}
      <section className="relative overflow-hidden border-t border-zinc-800 bg-zinc-950 bg-grid-dark text-white py-16 lg:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 w-[680px] h-[420px] rounded-full opacity-35 blur-3xl"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(37,99,235,0.45), transparent 70%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <Reveal className="lg:col-span-6 space-y-5">
              <div className="flex items-center gap-4">
                <NfcTapPulseGraphic className="w-14 h-14" />
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-500/15 border border-blue-400/30">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-blue-300" />
                  <ShinyText dark>Hospitality Smart Table Suite</ShinyText>
                </span>
              </div>
              <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight leading-tight">
                One NFC card on every restaurant table or hotel room.
              </h2>
              <p className="text-sm lg:text-base text-zinc-300 leading-relaxed max-w-xl">
                Replace printed menus and missed waiter waves. Guests tap once on the table card to
                open your digital menu, place food orders, call a waiter or housekeeping, split &amp;
                pay the bill on UPI, and leave an AI-assisted Google review.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <ShimmerButton
                  type="button"
                  variant="white"
                  onClick={onOpenHospitality}
                  className="px-6 py-3 text-sm"
                >
                  Open Live Table &amp; Waiter Demo
                  <ArrowRight className="w-4 h-4" />
                </ShimmerButton>
                <span className="text-xs text-zinc-400">
                  Interactive guest phone + live staff alert console
                </span>
              </div>
            </Reveal>

            <Reveal delay={0.12} className="lg:col-span-6">
              <BorderBeamFrame dark innerClassName="p-5 sm:p-6 bg-zinc-950/90">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                {
                  icon: UtensilsCrossed,
                  title: 'Instant On-Table Menu',
                  desc: 'Veg/non-veg filters, prep time & zero app download.',
                },
                {
                  icon: ShoppingBag,
                  title: 'Direct Order to Kitchen',
                  desc: 'Guests order from the table; live KOT tickets hit staff screens.',
                },
                {
                  icon: BellRing,
                  title: '1-Tap Waiter & Butler Call',
                  desc: 'Call waiter, refill water, extra cutlery, or housekeeping.',
                },
                {
                  icon: CreditCard,
                  title: 'UPI Pay, Tip & Split Bill',
                  desc: 'Itemized GST bill with instant UPI checkout, tip & group split.',
                },
              ].map((feat) => (
                <SpotlightCard
                  key={feat.title}
                  dark
                  spotlightColor="rgba(59, 130, 246, 0.24)"
                  className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/70"
                >
                  <div className="space-y-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
                      <feat.icon className="w-4 h-4" />
                    </div>
                    <p className="font-display text-sm font-semibold text-white">{feat.title}</p>
                    <p className="text-xs text-zinc-400 leading-relaxed">{feat.desc}</p>
                  </div>
                </SpotlightCard>
              ))}
              <div className="sm:col-span-2 p-4 rounded-xl border border-zinc-800 bg-zinc-900/50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-zinc-300">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                  <span>
                    <strong className="text-white">Post-Meal AI Google Reviews:</strong> Automatically
                    invites guests to rate right after paying, streaming sentiment straight to your
                    dashboard.
                  </span>
                </div>
              </div>
              </div>
              </BorderBeamFrame>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Interactive 43+ Platform & Pill Showcase */}
      <PlatformShowcase
        selectedPlatforms={selectedPlatformSet}
        onTogglePlatform={togglePlatform}
        onApplyPreset={applyPlatformPreset}
        onJumpToStudio={scrollToConfigurator}
      />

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
                Set your business details, pick your NFC hardware kit, toggle any social or web
                links you need at ₹1,000 each, and test the live customer tap flow immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 hover:text-zinc-950 px-3.5 py-2 rounded-lg border border-zinc-200 bg-white whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              <MonitorSmartphone className="w-3.5 h-3.5" />
              Preview Phone, Tablet, Mac & Laptop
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
                  <span className="text-xs font-mono text-zinc-500">
                    Included · {formatInr(selectedHardware.priceInr)} base
                  </span>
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="cfg-phone"
                      className="block text-xs font-medium text-zinc-700 mb-1.5"
                    >
                      Direct Call / WhatsApp
                    </label>
                    <input
                      id="cfg-phone"
                      type="tel"
                      value={cardPhone}
                      onChange={(e) => setCardPhone(e.target.value)}
                      placeholder="+91 98200 44510"
                      className="w-full px-3.5 py-2.5 text-sm text-zinc-950 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cfg-email"
                      className="block text-xs font-medium text-zinc-700 mb-1.5"
                    >
                      vCard Business Email
                    </label>
                    <input
                      id="cfg-email"
                      type="email"
                      value={cardEmail}
                      onChange={(e) => setCardEmail(e.target.value)}
                      placeholder="hello@yourbusiness.in"
                      className="w-full px-3.5 py-2.5 text-sm text-zinc-950 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cfg-location"
                      className="block text-xs font-medium text-zinc-700 mb-1.5"
                    >
                      City / Studio Address
                    </label>
                    <input
                      id="cfg-location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Indiranagar, Bengaluru"
                      className="w-full px-3.5 py-2.5 text-sm text-zinc-950 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cfg-bio"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    About Business (Displayed on Digital Card Hub)
                  </label>
                  <textarea
                    id="cfg-bio"
                    rows={2}
                    value={aboutBio}
                    onChange={(e) => setAboutBio(e.target.value)}
                    placeholder="Briefly describe your NFC services, products, or customer promise..."
                    className="w-full px-3.5 py-2 text-sm text-zinc-950 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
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

              {/* Step 2: Select NFC Hardware Kit */}
              <div className="p-6 sm:p-7 rounded-xl border border-zinc-200 bg-white space-y-5">
                <h3 className="font-display text-lg font-semibold text-zinc-950">
                  2. Select NFC Hardware Kit, Finish &amp; Brand Color
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {HARDWARE_CATALOG.map((hw) => {
                    const selected = hardwareType === hw.id;
                    return (
                      <button
                        key={hw.id}
                        type="button"
                        onClick={() => setHardwareType(hw.id)}
                        className={`p-3.5 rounded-lg border text-left transition-colors ${
                          selected
                            ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04]'
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-zinc-950 truncate">{hw.name}</p>
                          <span className="font-mono text-xs font-semibold text-zinc-900 tabular-nums shrink-0">
                            {formatInr(hw.priceInr)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-zinc-500 line-clamp-2">{hw.description}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Material Finish & Accent Swatches */}
                <div className="pt-4 border-t border-zinc-100 grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <span className="text-xs font-medium text-zinc-700">Card Finish</span>
                    <div className="grid grid-cols-2 gap-2">
                      {FINISH_PRESETS.map((preset) => {
                        const active = finish === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setFinish(preset.id)}
                            className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#1D4ED8] bg-blue-50/50 text-zinc-950'
                                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-zinc-300 shrink-0"
                              style={{ backgroundColor: preset.swatchHex }}
                            />
                            <span className="truncate">{preset.name.split(' ')[0]} {preset.name.split(' ')[1]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-medium text-zinc-700">Brand Accent Color</span>
                    <div className="flex flex-wrap gap-2">
                      {ACCENT_SWATCHES.map((sw) => {
                        const active = accentColor.toLowerCase() === sw.hex.toLowerCase();
                        return (
                          <button
                            key={sw.hex}
                            type="button"
                            onClick={() => setAccentColor(sw.hex)}
                            title={sw.name}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[11px] font-medium transition-colors ${
                              active
                                ? 'border-zinc-950 bg-zinc-950 text-white'
                                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                              style={{ backgroundColor: sw.hex }}
                            />
                            <span>{sw.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 3: Modular Extra Links (+₹1,000 each) */}
              <div className="p-6 sm:p-7 rounded-xl border border-zinc-200 bg-white space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-zinc-950">
                      3. Attach Extra Platform Links
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Pick from 43+ social, commerce, payment, doc, and travel platforms with
                      branded icons.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-medium text-zinc-900 tabular-nums">
                    +₹1,000 / link · {enabledLinks.length} selected
                  </span>
                </div>

                {/* Search & Category Tabs */}
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={platformSearch}
                      onChange={(e) => setPlatformSearch(e.target.value)}
                      placeholder="Search platforms (e.g. WhatsApp, Flipkart, Amazon, PayPal, PDF, IndiaMart)..."
                      className="w-full pl-8 pr-3 py-2 text-xs text-zinc-900 bg-[#FAFAFA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        'All',
                        'Contact & Social',
                        'Commerce & Marketplaces',
                        'Payments',
                        'Docs & Location',
                        'Tech & Creative',
                        'Travel & Reviews',
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPlatformCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                          platformCategoryFilter === cat
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-[#FAFAFA] text-zinc-700 border-zinc-200 hover:border-zinc-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                  {filteredCatalog.map((item) => {
                    const active = isPlatformAdded(item.platform);
                    return (
                      <button
                        key={item.platform}
                        type="button"
                        onClick={() => togglePlatform(item.platform)}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-full border text-left text-xs font-medium transition-all ${
                          active
                            ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8] ring-1 ring-[#1D4ED8]/20'
                            : 'border-zinc-200 bg-gradient-to-b from-white to-zinc-100/80 text-zinc-900 hover:border-zinc-300'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <PlatformIcon platform={item.platform} className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.defaultLabel}</span>
                        </span>
                        {active ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 shrink-0 opacity-50" />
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
                        <div className="sm:col-span-4 flex items-center gap-2 px-2.5 py-1.5 bg-[#FAFAFA] border border-zinc-200 rounded-md">
                          <PlatformIcon platform={link.platform} className="w-4 h-4 shrink-0" />
                          <input
                            type="text"
                            value={link.label}
                            onChange={(e) => updateLinkField(link.id, 'label', e.target.value)}
                            aria-label={`${link.platform} button label`}
                            className="w-full text-xs font-medium text-zinc-900 bg-transparent focus:outline-none"
                          />
                        </div>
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

              {/* Step 3b: Products & Services Showcase */}
              <div className="p-6 sm:p-7 rounded-xl border border-zinc-200 bg-white space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-zinc-950">
                      4. Featured Services & Offerings on Tap Page
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Showcase your products or services directly on your digital hub with instant
                      WhatsApp enquiry buttons.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addServiceItem}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-950 bg-[#FAFAFA] hover:bg-zinc-100 border border-zinc-200 rounded-lg whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Service
                  </button>
                </div>

                {services.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-2">
                    No services added yet. Click &ldquo;Add Service&rdquo; to display offerings on your tap card.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {services.map((srv) => (
                      <div
                        key={srv.id}
                        className="p-3.5 rounded-lg border border-zinc-200 bg-[#FAFAFA] space-y-2.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <input
                            type="text"
                            value={srv.title}
                            onChange={(e) => updateServiceField(srv.id, 'title', e.target.value)}
                            placeholder="Service or Product Name"
                            className="sm:col-span-6 px-3 py-1.5 text-xs font-medium text-zinc-950 bg-white border border-zinc-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                          />
                          <input
                            type="text"
                            value={srv.category}
                            onChange={(e) => updateServiceField(srv.id, 'category', e.target.value)}
                            placeholder="Category"
                            className="sm:col-span-3 px-3 py-1.5 text-xs text-zinc-700 bg-white border border-zinc-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                          />
                          <div className="sm:col-span-3 flex items-center gap-1.5">
                            <input
                              type="text"
                              value={srv.priceLabel}
                              onChange={(e) =>
                                updateServiceField(srv.id, 'priceLabel', e.target.value)
                              }
                              placeholder="₹999"
                              className="w-full px-3 py-1.5 text-xs font-mono text-zinc-900 bg-white border border-zinc-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                            />
                            <button
                              type="button"
                              onClick={() => removeServiceItem(srv.id)}
                              aria-label="Remove service"
                              className="p-1.5 text-zinc-400 hover:text-red-600 transition-colors shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={srv.description}
                          onChange={(e) =>
                            updateServiceField(srv.id, 'description', e.target.value)
                          }
                          placeholder="Short description of this service or package"
                          className="w-full px-3 py-1.5 text-xs text-zinc-700 bg-white border border-zinc-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 5: TapwithDev Premium Upgrade */}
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
                        Optional Service Upgrade · TapwithDev Studio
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
                  hardwareType={hardwareType}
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
                      <dt>{selectedHardware.name}</dt>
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

      {/* TapwithDev Complete Hardware & Multi-Screen Experience */}
      <section className="border-t border-zinc-200 bg-zinc-950 text-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-zinc-400">
                Complete NFC Product & Digital Service Suite
              </p>
              <h2 className="mt-3 font-display text-3xl lg:text-4xl font-semibold tracking-tight text-white">
                Custom NFC cards, countertop standees, and multi-device digital hubs under one roof.
              </h2>
              <p className="mt-4 text-sm lg:text-base text-zinc-300 leading-relaxed">
                Whether you need a single NFC Digital Business Card, a Google Review Card, a
                tabletop NFC Standee, or a 2+1 Combo Pack with custom shapes and printing, every
                TapwithDev profile adapts cleanly to customer phones, tablets, Mac, and laptop
                screens.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
            >
              <MonitorSmartphone className="w-4 h-4" />
              Inspect Phone, Tablet, Mac & Laptop Previews
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {HARDWARE_CATALOG.map((item) => (
              <SpotlightCard
                key={item.id}
                dark
                spotlightColor="rgba(59, 130, 246, 0.22)"
                className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/60"
              >
                <div className="h-full flex flex-col justify-between space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-blue-400">{item.badge}</span>
                    <span className="font-mono text-sm font-semibold text-white tabular-nums">
                      {formatInr(item.priceInr)}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    {item.name}
                  </h3>
                  <p className="mt-2 text-xs text-zinc-400 leading-relaxed">{item.description}</p>
                  <ul className="mt-4 space-y-1.5 text-xs text-zinc-300">
                    {item.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHardwareType(item.id);
                    scrollToConfigurator();
                  }}
                  className="w-full py-2 px-3 text-xs font-medium text-zinc-950 bg-white hover:bg-zinc-200 rounded-lg transition-colors active:scale-[0.98]"
                >
                  Configure {item.shortLabel}
                </button>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
