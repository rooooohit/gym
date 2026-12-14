import { useState } from 'react';
import { createFallbackPosterDataUri } from '../data/fitnessMedia';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SmartImage({ src, alt, className = '', fallbackLabel }: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = failed || !src ? createFallbackPosterDataUri(fallbackLabel || alt) : src;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (!failed) setFailed(true);
      }}
      className={className}
    />
  );
}
