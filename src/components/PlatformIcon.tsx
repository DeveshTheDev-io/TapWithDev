import type { SocialPlatformId } from '../types';

interface PlatformIconProps {
  platform: SocialPlatformId;
  className?: string;
}

/**
 * Renders crisp, recognizable brand-styled SVG icons/badges for each supported digital hub platform.
 */
export function PlatformIcon({ platform, className = 'w-5 h-5' }: PlatformIconProps) {
  switch (platform) {
    case 'call':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#1D8FE1"
            d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z"
          />
        </svg>
      );

    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#25D366" />
          <path
            fill="#FFFFFF"
            d="M16.6 14.3c-.25-.13-1.48-.73-1.71-.81-.23-.08-.4-.13-.56.13-.17.25-.65.81-.8.98-.14.17-.29.19-.54.06-.25-.13-1.05-.39-2-1.24-.74-.66-1.24-1.47-1.39-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.38-.44.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.09s.9 2.43 1.03 2.6c.13.17 1.77 2.7 4.29 3.79.6.26 1.07.41 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.48-.6 1.69-1.19.21-.59.21-1.09.15-1.19-.06-.1-.23-.17-.48-.3z"
          />
        </svg>
      );

    case 'email':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" fill="#FFFFFF" stroke="#E5E7EB" />
          <path fill="#EA4335" d="M3 6.5l9 6.5 9-6.5V6a1.5 1.5 0 00-1.5-1.5h-15A1.5 1.5 0 003 6v.5z" />
          <path fill="#4285F4" d="M3 7.8V18a1.5 1.5 0 001.5 1.5H6V10L3 7.8z" />
          <path fill="#34A853" d="M21 7.8V18a1.5 1.5 0 01-1.5 1.5H18V10l3-2.2z" />
          <path fill="#FBBC05" d="M18 10l3-2.2V6.5L12 13 3 6.5v1.3L6 10l6 4.4L18 10z" />
        </svg>
      );

    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#0A66C2" />
          <path
            fill="#FFFFFF"
            d="M7.5 9.5H5v9h2.5v-9zM6.25 5.4a1.45 1.45 0 100 2.9 1.45 1.45 0 000-2.9zM19 13.1c0-2.4-1.3-3.8-3.3-3.8-1.4 0-2.2.75-2.55 1.45V9.5H10.7v9h2.5v-4.8c0-1.25.65-2.05 1.75-2.05 1.05 0 1.55.75 1.55 2.05v4.8H19v-5.4z"
          />
        </svg>
      );

    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#1877F2" />
          <path
            fill="#FFFFFF"
            d="M15.4 13l.45-2.9h-2.8V8.2c0-.8.39-1.58 1.65-1.58H16V4.15S14.84 3.95 13.73 3.95c-2.32 0-3.83 1.4-3.83 3.95v2.2H7.35V13H9.9v7.05h3.15V13h2.35z"
          />
        </svg>
      );

    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="igGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="50%" stopColor="#DD2A7B" />
              <stop offset="100%" stopColor="#515BD4" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#igGrad)" />
          <rect x="6" y="6" width="12" height="12" rx="3.5" fill="none" stroke="#FFF" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="2.9" fill="none" stroke="#FFF" strokeWidth="1.7" />
          <circle cx="16.1" cy="7.9" r="1" fill="#FFF" />
        </svg>
      );

    case 'github':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#181717" />
          <path
            fill="#FFFFFF"
            d="M12 4.5a7.5 7.5 0 00-2.37 14.62c.38.07.52-.16.52-.36v-1.28c-2.1.46-2.54-1.01-2.54-1.01-.34-.87-.84-1.1-.84-1.1-.69-.47.05-.46.05-.46.76.05 1.16.78 1.16.78.68 1.16 1.77.83 2.2.63.07-.49.26-.83.48-1.02-1.68-.19-3.44-.84-3.44-3.73 0-.82.3-1.5.78-2.03-.08-.19-.34-.96.07-2 0 0 .64-.2 2.08.78a7.2 7.2 0 013.78 0c1.44-.98 2.08-.78 2.08-.78.41 1.04.15 1.81.07 2 .49.53.78 1.2.78 2.03 0 2.9-1.77 3.54-3.45 3.72.27.24.51.7.51 1.41v2.09c0 .2.14.44.52.36A7.5 7.5 0 0012 4.5z"
          />
        </svg>
      );

    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#26A5E4" />
          <path
            fill="#FFFFFF"
            d="M16.9 7.4L6.4 11.45c-.72.29-.71.69-.13.87l2.69.84 6.23-3.93c.29-.18.56-.08.34.11l-5.05 4.56-.19 2.79c.28 0 .4-.13.56-.28l1.34-1.3 2.79 2.06c.51.28.88.14 1.01-.48l1.82-8.57c.19-.75-.29-1.09-.91-.72z"
          />
        </svg>
      );

    case 'discord':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="3.5" width="20" height="17" rx="5" fill="#5865F2" />
          <path
            fill="#FFFFFF"
            d="M15.8 8.3a11.3 11.3 0 00-2.8-.87l-.14.28a10 10 0 00-1.72 0l-.14-.28a11.3 11.3 0 00-2.8.87C6.4 10.97 5.9 13.57 6.15 16.13a11.4 11.4 0 003.42 1.72l.73-1.19a7.3 7.3 0 01-1.15-.55l.28-.21a8 8 0 006.14 0l.28.21c-.37.22-.76.4-1.15.55l.73 1.19a11.4 11.4 0 003.42-1.72c.3-2.97-.51-5.54-2.05-7.83zM9.9 14.5c-.67 0-1.22-.61-1.22-1.36s.54-1.36 1.22-1.36c.68 0 1.23.61 1.22 1.36 0 .75-.54 1.36-1.22 1.36zm4.2 0c-.67 0-1.22-.61-1.22-1.36s.54-1.36 1.22-1.36c.68 0 1.23.61 1.22 1.36 0 .75-.54 1.36-1.22 1.36z"
          />
        </svg>
      );

    case 'paypal':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#EFF6FF" />
          <path
            fill="#003087"
            d="M8.5 18.5H6.2l1.6-10h4.3c2.1 0 3.3 1 3 2.9-.3 2.1-1.8 3.3-4.1 3.3H9.3l-.8 3.8z"
          />
          <path
            fill="#0079C1"
            d="M10.4 18.5H8.5l1.2-7.5h3.8c1.9 0 3 .9 2.7 2.6-.3 1.9-1.6 3-3.7 3h-1.4l-.7 1.9z"
          />
        </svg>
      );

    case 'snapchat':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#FFFC00" />
          <path
            fill="#FFFFFF"
            stroke="#18181B"
            strokeWidth="1.2"
            d="M12 5.6c-2.3 0-3.7 1.5-3.7 3.8v1.3c-.4.2-.9.1-1.2.4-.2.3.1.8.8 1 .1.6-.4 1.7-2 2.4-.3.1-.4.5-.1.7.8.4 1.7.6 2.2 1.1.3.4.3 1 .8 1.1.8.2 1.6-.4 3.2-.4s2.4.6 3.2.4c.5-.1.5-.7.8-1.1.5-.5 1.4-.7 2.2-1.1.3-.2.2-.6-.1-.7-1.6-.7-2.1-1.8-2-2.4.7-.2 1-.7.8-1-.3-.3-.8-.2-1.2-.4V9.4c0-2.3-1.4-3.8-3.7-3.8z"
          />
        </svg>
      );

    case 'skype':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#00AFF0" />
          <circle cx="7" cy="7" r="4.2" fill="#00AFF0" />
          <circle cx="17" cy="17" r="4.2" fill="#00AFF0" />
          <text x="12" y="16" textAnchor="middle" fill="#FFF" fontSize="11.5" fontWeight="700" fontFamily="sans-serif">
            S
          </text>
        </svg>
      );

    case 'reddit':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#FF4500" />
          <ellipse cx="12" cy="13.6" rx="5.5" ry="3.8" fill="#FFF" />
          <circle cx="9.9" cy="13.2" r="0.9" fill="#FF4500" />
          <circle cx="14.1" cy="13.2" r="0.9" fill="#FF4500" />
          <path d="M12 9.8l1.1-3.2 2.2.5" fill="none" stroke="#FFF" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="16" cy="7.2" r="1.1" fill="#FFF" />
        </svg>
      );

    case 'gdrive':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#0F9D58" d="M8.7 4.5L3 14.3l2.9 5L11.6 9.5z" />
          <path fill="#4285F4" d="M5.9 19.3h12.2l2.9-5H8.8z" />
          <path fill="#F4B400" d="M15.3 4.5H8.7l5.7 9.8H21z" />
        </svg>
      );

    case 'dropbox':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#0061FF" d="M7.5 4.5L2.5 7.7l5 3.2 5-3.2-5-3.2zm9 0l-5 3.2 5 3.2 5-3.2-5-3.2zM2.5 14.1l5 3.2 5-3.2-5-3.2-5 3.2zm14-3.2l-5 3.2 5 3.2 5-3.2-5-3.2zm-9 7.6l5 3.2 5-3.2-5-3.2-5 3.2z" />
        </svg>
      );

    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#E60023" />
          <text x="12" y="16.2" textAnchor="middle" fill="#FFF" fontSize="13" fontWeight="700" fontFamily="serif">
            P
          </text>
        </svg>
      );

    case 'behance':
    case 'portfolio':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="3" width="20" height="18" rx="3.5" fill="#1769FF" />
          <text x="12" y="15.2" textAnchor="middle" fill="#FFF" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">
            Bē
          </text>
        </svg>
      );

    case 'flipkart':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="3" width="19" height="18" rx="4" fill="#FACC15" />
          <path fill="#2874F0" d="M13.5 7.5h2.2V10h-1.8c-.4 0-.7.3-.7.7v1.1h2.4l-.3 2.3h-2.1v4.4h-2.4v-4.4H9.3v-2.3h1.5v-1.3c0-1.8 1.1-3 2.7-3z" />
        </svg>
      );

    case 'indiamart':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#2E3192" />
          <path fill="#FFFFFF" d="M6.2 17V9.5l3.3 3.3 2.5-3.3 2.5 3.3 3.3-3.3V17h-2.2v-3.8l-3.6 3.6-3.6-3.6V17H6.2z" />
          <circle cx="12" cy="6.6" r="1.5" fill="#EE2E24" />
        </svg>
      );

    case 'justdial':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="3" width="20" height="18" rx="4" fill="#FFFFFF" stroke="#E5E7EB" />
          <text x="8.5" y="15.5" textAnchor="middle" fill="#1D4ED8" fontSize="10" fontWeight="800" fontFamily="sans-serif">
            J
          </text>
          <text x="15.5" y="15.5" textAnchor="middle" fill="#F97316" fontSize="10" fontWeight="800" fontFamily="sans-serif">
            d
          </text>
        </svg>
      );

    case 'amazon':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#FFFBEB" stroke="#FDE68A" />
          <text x="12" y="13.8" textAnchor="middle" fill="#111827" fontSize="12.5" fontWeight="700" fontFamily="sans-serif">
            a
          </text>
          <path d="M7 16.2c3.2 2 6.8 2 10 0" fill="none" stroke="#FF9900" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'meesho':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#570D48" />
          <text x="12" y="15.6" textAnchor="middle" fill="#F43397" fontSize="12" fontWeight="800" fontFamily="sans-serif">
            m
          </text>
        </svg>
      );

    case 'pdf':
    case 'catalog':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="2" width="18" height="20" rx="3" fill="#DC2626" />
          <text x="12" y="14.5" textAnchor="middle" fill="#FFF" fontSize="6.8" fontWeight="700" fontFamily="sans-serif">
            PDF
          </text>
        </svg>
      );

    case 'maps':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#18181B"
            d="M12 2.5a6.5 6.5 0 00-6.5 6.5c0 4.6 6.5 12.5 6.5 12.5S18.5 13.6 18.5 9A6.5 6.5 0 0012 2.5zm0 8.8a2.3 2.3 0 110-4.6 2.3 2.3 0 010 4.6z"
          />
        </svg>
      );

    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="4" fill="#FF0000" />
          <path fill="#FFFFFF" d="M10 9.2l5.5 2.8-5.5 2.8V9.2z" />
        </svg>
      );

    case 'website':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="none" stroke="#18181B" strokeWidth="1.7" />
          <ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="#18181B" strokeWidth="1.5" />
          <path d="M3.5 9.2h17M3.5 14.8h17" stroke="#18181B" strokeWidth="1.5" />
        </svg>
      );

    case 'review':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#FEF3C7" />
          <path
            fill="#F59E0B"
            d="M12 5.2l2.06 4.18 4.61.67-3.34 3.25.79 4.6L12 15.73l-4.12 2.17.79-4.6L5.33 10.05l4.61-.67L12 5.2z"
          />
        </svg>
      );

    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#09090B" />
          <text x="12" y="16" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700" fontFamily="sans-serif">
            𝕏
          </text>
        </svg>
      );

    case 'spotify':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#1DB954" />
          <path d="M7.2 9.5c3.1-.9 6.6-.7 9.5.6M8 12.6c2.5-.7 5.3-.5 7.6.5M8.7 15.5c1.9-.5 4-.4 5.8.4" fill="none" stroke="#FFF" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'paytm':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="3" width="20" height="18" rx="4" fill="#00BAF2" />
          <text x="12" y="14.5" textAnchor="middle" fill="#002970" fontSize="7" fontWeight="800" fontFamily="sans-serif">
            Paytm
          </text>
        </svg>
      );

    case 'phonepe':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#5F259F" />
          <text x="12" y="16" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="700" fontFamily="sans-serif">
            पे
          </text>
        </svg>
      );

    case 'gpay':
    case 'upi':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="3" width="20" height="18" rx="4" fill="#FFFFFF" stroke="#D1D5DB" />
          <text x="12" y="14.6" textAnchor="middle" fill="#1D4ED8" fontSize="7.4" fontWeight="800" fontFamily="sans-serif">
            {platform === 'gpay' ? 'GPay' : 'UPI'}
          </text>
        </svg>
      );

    case 'fiverr':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#1DBF73" />
          <text x="12" y="16" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="800" fontFamily="sans-serif">
            fi
          </text>
        </svg>
      );

    case 'linktree':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#43E660" />
          <path d="M12 5.5v13M7.5 10l9 0M8.5 7l7 6M15.5 7l-7 6" stroke="#09090B" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'makemytrip':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="3" width="20" height="18" rx="4" fill="#DC2626" />
          <text x="12" y="14.5" textAnchor="middle" fill="#FFF" fontSize="6.8" fontWeight="800" fontFamily="sans-serif">
            MMT
          </text>
        </svg>
      );

    case 'goibibo':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="3" width="20" height="18" rx="4" fill="#F97316" />
          <text x="12" y="14.8" textAnchor="middle" fill="#FFF" fontSize="7.8" fontWeight="800" fontFamily="sans-serif">
            go
          </text>
        </svg>
      );

    case 'agoda':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="3" width="20" height="18" rx="4" fill="#FFFFFF" stroke="#E5E7EB" />
          <circle cx="8" cy="14" r="2" fill="#EF4444" />
          <circle cx="12" cy="14" r="2" fill="#F59E0B" />
          <circle cx="16" cy="14" r="2" fill="#3B82F6" />
          <text x="12" y="10.5" textAnchor="middle" fill="#18181B" fontSize="6.5" fontWeight="700" fontFamily="sans-serif">
            agoda
          </text>
        </svg>
      );

    case 'booking':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#003580" />
          <text x="12" y="15.8" textAnchor="middle" fill="#FFF" fontSize="11.5" fontWeight="800" fontFamily="sans-serif">
            B.
          </text>
        </svg>
      );

    case 'tripadvisor':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#34E0A1" />
          <circle cx="9.2" cy="12.2" r="2.2" fill="#FFF" stroke="#09090B" strokeWidth="1" />
          <circle cx="14.8" cy="12.2" r="2.2" fill="#FFF" stroke="#09090B" strokeWidth="1" />
          <circle cx="9.2" cy="12.2" r="0.8" fill="#09090B" />
          <circle cx="14.8" cy="12.2" r="0.8" fill="#09090B" />
        </svg>
      );

    case 'oyo':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="3" width="20" height="18" rx="4" fill="#EE2E24" />
          <text x="12" y="14.6" textAnchor="middle" fill="#FFF" fontSize="7.4" fontWeight="800" fontFamily="sans-serif">
            OYO
          </text>
        </svg>
      );

    case 'menu':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="4" fill="#18181B" />
          <path d="M7.5 8.5h9M7.5 12h9M7.5 15.5h6" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#E4E4E7" />
          <path d="M9.5 14.5l5-5M10 9.5h4.5V14" fill="none" stroke="#18181B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
