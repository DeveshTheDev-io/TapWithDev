import { useState } from 'react';
import { RotateCw, Star, Wifi } from 'lucide-react';
import type { CardFinish, ExtraLink, HardwareFormFactor } from '../types';
import { FINISH_PRESETS, HARDWARE_CATALOG } from '../constants';
import { TiltCard } from './ui/MotionPrimitives';

interface NfcCardPreviewProps {
  businessName: string;
  category: string;
  slug: string;
  hardwareType?: HardwareFormFactor;
  finish: CardFinish;
  accentColor: string;
  extraLinks: ExtraLink[];
  premiumUpgrade: boolean;
}

export function NfcCardPreview({
  businessName,
  category,
  slug,
  hardwareType = 'review-card',
  finish,
  accentColor,
  extraLinks,
  premiumUpgrade,
}: NfcCardPreviewProps) {
  const [showBack, setShowBack] = useState(false);
  const preset = FINISH_PRESETS.find((p) => p.id === finish) ?? FINISH_PRESETS[0];
  const hardwareSpec = HARDWARE_CATALOG.find((h) => h.id === hardwareType) ?? HARDWARE_CATALOG[1];
  const activeLinks = extraLinks.filter((l) => l.enabled);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-500 truncate">
          {hardwareSpec.shortLabel} · {showBack ? 'Reverse Face' : 'Front Face'}
        </span>
        <button
          type="button"
          onClick={() => setShowBack((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 hover:text-zinc-950 transition-colors px-2.5 py-1.5 rounded-md border border-zinc-200 bg-white whitespace-nowrap shrink-0"
        >
          <RotateCw className="w-3.5 h-3.5" />
          Flip Card
        </button>
      </div>

      <TiltCard maxTilt={9}>
      <div
        className={`relative w-full aspect-[1.586/1] rounded-xl border ${preset.borderClass} ${preset.surfaceClass} p-6 sm:p-7 flex flex-col justify-between shadow-[0_24px_48px_-20px_rgba(9,9,11,0.45)] transition-colors duration-200`}
      >
        {/* Subtle hairline accent bar along the top edge */}
        <div
          className="absolute top-0 left-6 right-6 h-[2px] opacity-90"
          style={{ backgroundColor: accentColor }}
        />

        {!showBack ? (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className={`text-[11px] font-medium tracking-wide ${preset.mutedClass} truncate`}>
                  {category || 'Local Business'}
                </p>
                <h3
                  className={`mt-1 text-xl sm:text-2xl font-display font-semibold tracking-tight leading-tight ${preset.textClass} truncate`}
                >
                  {businessName || 'Your Business Name'}
                </h3>
              </div>
              <div className={`shrink-0 p-2 rounded-lg border ${preset.borderClass}`}>
                <Wifi className={`w-5 h-5 rotate-90 ${preset.textClass}`} />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className="w-4 h-4 fill-amber-400 text-amber-400"
                  aria-hidden="true"
                />
              ))}
              <span className={`ml-2 text-xs font-medium ${preset.mutedClass}`}>
                Tap to Review on Google
              </span>
            </div>

            <div className="flex items-end justify-between gap-4 pt-3 border-t border-current/10">
              <div className="min-w-0">
                <p className={`text-[11px] font-mono ${preset.mutedClass} truncate`}>
                  {activeLinks.length > 0
                    ? `Google Review + ${activeLinks.length} Linked Channel${activeLinks.length > 1 ? 's' : ''}`
                    : 'Dedicated Google Review Card'}
                </p>
                {activeLinks.length > 0 && (
                  <p className={`text-[11px] ${preset.mutedClass} truncate mt-0.5`}>
                    {activeLinks.map((l) => l.label).join(' · ')}
                  </p>
                )}
              </div>
              <span
                className={`text-[11px] font-display font-semibold tracking-tight ${preset.textClass} whitespace-nowrap shrink-0`}
              >
                TapwithDev
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className={`text-xs font-medium ${preset.textClass}`}>
                  Instant Smartphone Tap & QR Backup
                </p>
                <p className={`text-[11px] font-mono ${preset.mutedClass} mt-1`}>
                  tapwithdev.in/{slug || 'your-business'}
                </p>
              </div>
              <span className={`text-[11px] font-mono ${preset.mutedClass} whitespace-nowrap`}>
                NTAG424 DNA
              </span>
            </div>

            <div className="flex items-center justify-between gap-6">
              {/* Crisp SVG QR matrix representation */}
              <div className="w-16 h-16 rounded-md bg-white p-1.5 shrink-0">
                <svg viewBox="0 0 21 21" className="w-full h-full text-zinc-950" aria-hidden="true">
                  <rect width="7" height="7" fill="currentColor" />
                  <rect x="1" y="1" width="5" height="5" fill="#fff" />
                  <rect x="2" y="2" width="3" height="3" fill="currentColor" />
                  <rect x="14" width="7" height="7" fill="currentColor" />
                  <rect x="15" y="1" width="5" height="5" fill="#fff" />
                  <rect x="16" y="2" width="3" height="3" fill="currentColor" />
                  <rect y="14" width="7" height="7" fill="currentColor" />
                  <rect x="1" y="15" width="5" height="5" fill="#fff" />
                  <rect x="2" y="16" width="3" height="3" fill="currentColor" />
                  <rect x="9" y="2" width="2" height="2" fill="currentColor" />
                  <rect x="9" y="6" width="2" height="4" fill="currentColor" />
                  <rect x="2" y="9" width="4" height="2" fill="currentColor" />
                  <rect x="8" y="12" width="4" height="2" fill="currentColor" />
                  <rect x="14" y="10" width="3" height="2" fill="currentColor" />
                  <rect x="18" y="10" width="3" height="3" fill="currentColor" />
                  <rect x="10" y="16" width="2" height="5" fill="currentColor" />
                  <rect x="14" y="15" width="3" height="3" fill="currentColor" />
                  <rect x="18" y="17" width="3" height="4" fill="currentColor" />
                </svg>
              </div>
              <div className="flex-1 text-right">
                <p className={`text-xs ${preset.textClass}`}>
                  {premiumUpgrade
                    ? 'Custom Artwork & 24/7 Priority Care'
                    : 'Zero-Code Cloud Profile Managed'}
                </p>
                <p className={`text-[11px] ${preset.mutedClass} mt-1`}>
                  Works on iPhone & Android without an app.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-current/10 text-[11px]">
              <span className={preset.mutedClass}>TapwithDev Smart NFC</span>
              <span className={`font-mono ${preset.mutedClass}`}>ISO/IEC 14443-A</span>
            </div>
          </>
        )}
      </div>
      </TiltCard>

      <p className="text-xs text-zinc-500">
        Hover to tilt and inspect the finish. Smart contactless NTAG424 hardware encoded with dynamic redirect so you can edit your review, menu, or social links anytime without reprinting.
      </p>
    </div>
  );
}
