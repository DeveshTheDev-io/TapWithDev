import { useState } from 'react';
import { ArrowDown, Check, LayoutGrid, Sparkles } from 'lucide-react';
import type { SocialPlatformId } from '../types';
import { EXTRA_LINK_CATALOG, type PlatformOption } from '../constants';
import { PlatformIcon } from './PlatformIcon';

interface PlatformShowcaseProps {
  selectedPlatforms: Set<SocialPlatformId>;
  onTogglePlatform: (platform: SocialPlatformId) => void;
  onApplyPreset: (platforms: SocialPlatformId[]) => void;
  onJumpToStudio: () => void;
}

const SHOWCASE_CATEGORIES: Array<'All' | PlatformOption['category']> = [
  'All',
  'Contact & Social',
  'Commerce & Marketplaces',
  'Payments',
  'Docs & Location',
  'Tech & Creative',
  'Travel & Reviews',
];

const CORE_26_PRESET: SocialPlatformId[] = [
  'call',
  'whatsapp',
  'email',
  'linkedin',
  'facebook',
  'instagram',
  'github',
  'telegram',
  'discord',
  'paypal',
  'snapchat',
  'skype',
  'reddit',
  'gdrive',
  'dropbox',
  'pinterest',
  'behance',
  'flipkart',
  'indiamart',
  'justdial',
  'amazon',
  'meesho',
  'pdf',
  'maps',
  'youtube',
  'website',
];

const QUICK_PRESETS: Array<{ label: string; platforms: SocialPlatformId[] }> = [
  {
    label: 'All Core 26 Hub',
    platforms: CORE_26_PRESET,
  },
  {
    label: 'D2C & Marketplace Seller',
    platforms: [
      'call',
      'whatsapp',
      'instagram',
      'amazon',
      'flipkart',
      'meesho',
      'indiamart',
      'justdial',
      'pdf',
      'upi',
      'website',
    ],
  },
  {
    label: 'Tech, Agency & Creator',
    platforms: [
      'call',
      'whatsapp',
      'email',
      'linkedin',
      'github',
      'behance',
      'youtube',
      'instagram',
      'discord',
      'telegram',
      'paypal',
      'website',
    ],
  },
  {
    label: 'Hospitality & Local Store',
    platforms: [
      'call',
      'whatsapp',
      'review',
      'maps',
      'menu',
      'instagram',
      'gpay',
      'phonepe',
      'paytm',
      'makemytrip',
      'tripadvisor',
      'booking',
    ],
  },
];

export function PlatformShowcase({
  selectedPlatforms,
  onTogglePlatform,
  onApplyPreset,
  onJumpToStudio,
}: PlatformShowcaseProps) {
  const [activeCategory, setActiveCategory] =
    useState<'All' | PlatformOption['category']>('All');

  const visibleItems =
    activeCategory === 'All'
      ? EXTRA_LINK_CATALOG
      : EXTRA_LINK_CATALOG.filter((item) => item.category === activeCategory);

  return (
    <section className="border-t border-zinc-200 bg-gradient-to-b from-[#FAFAFA] to-white py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Value Proposition, Category Filters & Quick Presets */}
          <div className="lg:col-span-6 space-y-7 lg:sticky lg:top-24">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-[#1D4ED8] border border-blue-200/70">
                <Sparkles className="w-3.5 h-3.5" />
                43+ Smart Platform Integrations
              </span>
              <h2 className="mt-4 font-display text-3xl lg:text-4xl font-semibold tracking-tight text-zinc-950">
                Every contact, social, marketplace, and payment link in one tactile tap hub.
              </h2>
              <p className="mt-4 text-sm lg:text-base text-zinc-600 leading-relaxed">
                Show customers everything you offer—from instant Call, WhatsApp, Email, and vCard
                downloads to Amazon, Flipkart, Meesho, IndiaMart, Justdial, PayPal, UPI, PDF
                brochures, Google Maps, and Travel listings. Tap any pill on the showcase to add or
                remove it from your card live.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Browse What You Offer by Category
              </p>
              <div className="flex flex-wrap gap-2">
                {SHOWCASE_CATEGORIES.map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Smart 1-Click Bundles */}
            <div className="p-5 rounded-xl border border-zinc-200 bg-white space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-zinc-900">
                  1-Click Industry Platform Bundles
                </p>
                <span className="text-xs font-mono text-[#1D4ED8] tabular-nums">
                  {selectedPlatforms.size} active on card
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onApplyPreset(preset.platforms)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#FAFAFA] hover:bg-zinc-100 text-zinc-800 border border-zinc-200 transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onJumpToStudio}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors"
              >
                Customize Selected Links in Studio
                <ArrowDown className="w-4 h-4" />
              </button>
              <span className="text-xs text-zinc-500">
                Click any pill in the mobile showcase to toggle it live
              </span>
            </div>
          </div>

          {/* Right Column: Attractive Tactile 2-Column Pill Mobile Card Showcase */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="relative w-full max-w-md rounded-[2.25rem] bg-[#F5F6FA] p-3 border border-zinc-200 shadow-xl">
              <div className="rounded-[1.75rem] bg-white border border-zinc-200/80 overflow-hidden">
                {/* Sleek Card Header */}
                <div className="px-5 pt-5 pb-4 bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-800 text-white">
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300">
                    <span>TapwithDev Digital Hub</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-white">
                      {visibleItems.length} Platforms
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold tracking-tight">
                    Interactive Platform Pill Showcase
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-300">
                    Tap any platform pill below to include it on your NFC card
                  </p>
                </div>

                {/* 2-Column Tactile Branded Pill Grid */}
                <div className="p-4 bg-[#F8F9FC] max-h-[540px] overflow-y-auto">
                  <div className="grid grid-cols-2 gap-2.5">
                    {visibleItems.map((item) => {
                      const isSelected = selectedPlatforms.has(item.platform);
                      return (
                        <button
                          key={item.platform}
                          type="button"
                          onClick={() => onTogglePlatform(item.platform)}
                          className={`group relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-full border text-left transition-all ${
                            isSelected
                              ? 'border-[#1D4ED8] bg-white shadow-[0_3px_10px_rgba(29,78,216,0.14)] ring-1 ring-[#1D4ED8]/20'
                              : 'border-zinc-200/90 bg-gradient-to-b from-white to-zinc-100/90 shadow-[0_2px_6px_rgba(0,0,0,0.05)] hover:shadow-[0_4px_10px_rgba(0,0,0,0.09)] hover:border-zinc-300'
                          }`}
                        >
                          <span className="shrink-0 flex items-center justify-center">
                            <PlatformIcon platform={item.platform} className="w-5 h-5" />
                          </span>
                          <span className="text-xs font-semibold text-zinc-900 truncate flex-1">
                            {item.defaultLabel}
                          </span>
                          {isSelected && (
                            <span className="w-4 h-4 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Action Strip + Rainbow Quick-Menu Accent */}
                <div className="px-4 py-3 bg-white border-t border-zinc-200 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-zinc-500">
                    {selectedPlatforms.size} selected · Instant iOS & Android tap
                  </span>
                  <div className="p-[2px] rounded-full bg-gradient-to-tr from-pink-500 via-amber-400 to-blue-600 shadow-sm">
                    <button
                      type="button"
                      onClick={onJumpToStudio}
                      aria-label="Open selected platforms in Card Studio"
                      className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-zinc-900 hover:bg-zinc-50"
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
