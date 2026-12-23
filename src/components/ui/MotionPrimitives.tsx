import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { motion, useInView } from 'motion/react';
import { EXTRA_LINK_CATALOG } from '../../constants';
import { PlatformIcon } from '../PlatformIcon';

/**
 * Scroll-linked staggered reveal (MotionSites.ai pacing).
 */
export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 18,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * BlurText reveal (React Bits inspired): animates words softly from blur into crisp focus.
 */
export function BlurText({
  text,
  className = '',
  delayOffset = 0,
}: {
  text: string;
  className?: string;
  delayOffset?: number;
}) {
  const words = text.split(' ');
  return (
    <span className={className}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, filter: 'blur(8px)', y: 12 }}
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{
            duration: 0.5,
            delay: delayOffset + idx * 0.045,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="inline-block mr-[0.26em] last:mr-0"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

/**
 * ShinyText badge label (React Bits inspired).
 */
export function ShinyText({
  children,
  dark = false,
  className = '',
}: {
  children: ReactNode;
  dark?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`shiny-text inline-block bg-clip-text text-transparent ${
        dark
          ? 'bg-gradient-to-r from-zinc-300 via-white to-blue-300'
          : 'bg-gradient-to-r from-zinc-900 via-[#1D4ED8] to-zinc-900'
      } ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * ShimmerButton primary CTA (Uiverse / 21st.dev / Magic UI inspired).
 */
interface ShimmerButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'cobalt' | 'obsidian' | 'white';
  children: ReactNode;
}

export function ShimmerButton({
  variant = 'cobalt',
  className = '',
  children,
  ...props
}: ShimmerButtonProps) {
  const palette =
    variant === 'obsidian'
      ? 'bg-zinc-950 hover:bg-zinc-900 text-white border border-zinc-800 shadow-[0_6px_22px_-8px_rgba(9,9,11,0.55)]'
      : variant === 'white'
        ? 'bg-white hover:bg-zinc-100 text-zinc-950 border border-white/80 shadow-[0_8px_28px_-10px_rgba(255,255,255,0.45)]'
        : 'bg-gradient-to-b from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] text-white border border-blue-500/40 shadow-[0_10px_28px_-10px_rgba(29,78,216,0.65)]';

  return (
    <button
      {...props}
      className={`btn-shimmer inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 active:scale-[0.98] hover:-translate-y-[1px] ${palette} ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Mouse-following SpotlightCard (Aceternity UI / React Bits inspired).
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(29, 78, 216, 0.10)',
  dark = false,
}: {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  dark?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: -300, y: -300, opacity: 0 });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      opacity: 1,
    });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((prev) => ({ ...prev, opacity: 0 }))}
      className={`relative overflow-hidden transition-all duration-300 hover:-translate-y-[2px] ${
        dark
          ? 'hover:border-zinc-700 hover:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.85)]'
          : 'hover:border-zinc-300 hover:shadow-[0_16px_36px_-18px_rgba(24,24,27,0.18)]'
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.opacity,
          background: `radial-gradient(320px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 72%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * Conic BorderBeam container (Magic UI / Aceternity ecosystem).
 */
export function BorderBeamFrame({
  children,
  className = '',
  innerClassName = '',
  dark = false,
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  dark?: boolean;
}) {
  return (
    <div
      className={`relative rounded-2xl p-[1.5px] overflow-hidden ${
        dark ? 'bg-zinc-800/80' : 'bg-zinc-200/80'
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className="border-beam-ring pointer-events-none absolute inset-[-100%] opacity-85"
        style={{
          background: dark
            ? 'conic-gradient(from 0deg, transparent 0deg, transparent 290deg, #3B82F6 330deg, #93C5FD 350deg, transparent 360deg)'
            : 'conic-gradient(from 0deg, transparent 0deg, transparent 295deg, #1D4ED8 335deg, #60A5FA 352deg, transparent 360deg)',
        }}
      />
      <div
        className={`relative z-10 h-full w-full rounded-[14.5px] overflow-hidden ${
          dark ? 'bg-zinc-950' : 'bg-white'
        } ${innerClassName}`}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * 3D Perspective TiltCard with glossy GlareHover (React Bits inspired).
 */
export function TiltCard({
  children,
  className = '',
  maxTilt = 8,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [styleState, setStyleState] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    hovering: false,
  });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setStyleState({
      rx: (0.5 - py) * maxTilt * 2,
      ry: (px - 0.5) * maxTilt * 2,
      gx: px * 100,
      gy: py * 100,
      hovering: true,
    });
  };

  return (
    <div style={{ perspective: '1000px' }} className={className}>
      <div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={() => setStyleState({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false })}
        className="relative transition-transform duration-200 ease-out will-change-transform"
        style={{
          transform: `rotateX(${styleState.rx}deg) rotateY(${styleState.ry}deg) ${
            styleState.hovering ? 'scale(1.018)' : 'scale(1)'
          }`,
        }}
      >
        {children}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-300"
          style={{
            opacity: styleState.hovering ? 1 : 0,
            background: `radial-gradient(280px circle at ${styleState.gx}% ${styleState.gy}%, rgba(255,255,255,0.22), transparent 65%)`,
          }}
        />
      </div>
    </div>
  );
}

/**
 * CountUp animated metric (React Bits inspired).
 */
export function CountUp({
  to,
  prefix = '',
  suffix = '',
  duration = 1100,
  locale = 'en-IN',
}: {
  to: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  locale?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(to * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, to, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {value.toLocaleString(locale)}
      {suffix}
    </span>
  );
}

/**
 * Smooth Infinite Platform Marquee (21st.dev inspired).
 */
const MARQUEE_PLATFORMS = [
  'review',
  'menu',
  'upi',
  'whatsapp',
  'instagram',
  'gpay',
  'phonepe',
  'paytm',
  'maps',
  'amazon',
  'flipkart',
  'tripadvisor',
  'youtube',
  'linkedin',
  'indiamart',
  'pdf',
  'website',
  'booking',
] as const;

export function PlatformMarquee() {
  const items = MARQUEE_PLATFORMS.map((id) =>
    EXTRA_LINK_CATALOG.find((c) => c.platform === id)
  ).filter((x): x is NonNullable<typeof x> => Boolean(x));

  const looped = [...items, ...items];

  return (
    <div className="marquee-wrap marquee-mask w-full overflow-hidden py-3 select-none">
      <div className="marquee-track flex items-center gap-3">
        {looped.map((item, idx) => (
          <div
            key={`${item.platform}-${idx}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-zinc-200/90 bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.06)] text-xs font-medium text-zinc-800 whitespace-nowrap"
          >
            <PlatformIcon platform={item.platform} className="w-4 h-4 shrink-0" />
            <span>{item.defaultLabel}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Lightweight Lottie-style vector NFC tap beacon animation.
 */
export function NfcTapPulseGraphic({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center shrink-0 ${className}`} aria-hidden="true">
      <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
        <circle cx="40" cy="40" r="22" fill="none" stroke="#3B82F6" strokeWidth="1.6" className="nfc-wave-1" />
        <circle cx="40" cy="40" r="22" fill="none" stroke="#60A5FA" strokeWidth="1.4" className="nfc-wave-2" />
        <circle cx="40" cy="40" r="22" fill="none" stroke="#93C5FD" strokeWidth="1.2" className="nfc-wave-3" />
        <circle cx="40" cy="40" r="19" fill="#1D4ED8" />
        <path
          d="M32 45a11 11 0 0111-11m-7.5 11a7.5 7.5 0 017.5-7.5m-4 7.5a4 4 0 014-4"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <circle cx="43" cy="45" r="1.8" fill="#FFFFFF" />
      </svg>
    </div>
  );
}
