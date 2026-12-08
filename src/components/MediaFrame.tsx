import { useState } from 'react';
import { Wifi } from 'lucide-react';

interface MediaFrameProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
  imgClassName?: string;
}

export function MediaFrame({
  src,
  alt,
  fallbackTitle,
  className = '',
  imgClassName = 'w-full h-full object-cover',
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 text-zinc-200 p-8 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Wifi className="w-8 h-8 text-zinc-400 rotate-90 mb-3" />
        <p className="font-display text-sm font-semibold tracking-tight text-center">
          {fallbackTitle}
        </p>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-zinc-100 ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
}
