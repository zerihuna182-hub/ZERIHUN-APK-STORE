import { useState } from 'react';
import { Package } from 'lucide-react';
import { resolveApiUrl } from '../lib/api';

interface AppIconProps {
  src: string;
  alt: string;
  sizeClass?: string;
}

export function AppIcon({ src, alt, sizeClass = 'w-16 h-16' }: AppIconProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveApiUrl(src);

  if (failed || !resolvedSrc) {
    return (
      <div
        className={`${sizeClass} shrink-0 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-gold)] flex items-center justify-center text-[var(--accent-gold)]`}
        aria-label={alt}
      >
        <Package className="w-7 h-7" strokeWidth={1.6} />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 rounded-2xl object-cover border border-[var(--border-gold)] bg-[var(--bg-surface-alt)]`}
    />
  );
}
