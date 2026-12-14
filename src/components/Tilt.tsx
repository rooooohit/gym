import React, { useCallback, useEffect, useRef } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  maxTilt?: number;
  perspective?: number;
  scale?: number;
  speed?: number;
  glare?: boolean;
  glareColor?: string;
  disabled?: boolean;
}

/**
 * Interactive 3D perspective tilt container for images, cards, and layered content.
 * Updates CSS variables via requestAnimationFrame for smooth 60fps pointer tracking.
 */
export function TiltCard({
  children,
  className = '',
  style,
  maxTilt = 9,
  perspective = 1000,
  scale = 1.02,
  speed = 420,
  glare = true,
  glareColor = 'rgba(57, 255, 20, 0.16)',
  disabled = false,
  onPointerMove,
  onPointerLeave,
  ...rest
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const resetTransform = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    el.style.transition = `transform ${speed}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    el.style.transform = `perspective(${perspective}px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
    el.style.setProperty('--tilt-glare-opacity', '0');
  }, [perspective, speed]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      onPointerMove?.(e);
      if (disabled || e.pointerType === 'touch' || prefersReducedMotion()) return;

      const el = cardRef.current;
      if (!el) return;

      const clientX = e.clientX;
      const clientY = e.clientY;
      const prev = lastPointerRef.current;
      if (prev && prev.x === clientX && prev.y === clientY) {
        return;
      }
      lastPointerRef.current = { x: clientX, y: clientY };

      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }

      rafRef.current = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const px = Math.max(-0.5, Math.min(0.5, (clientX - rect.left) / rect.width - 0.5));
        const py = Math.max(-0.5, Math.min(0.5, (clientY - rect.top) / rect.height - 0.5));

        const rotateX = (-py * maxTilt * 2).toFixed(2);
        const rotateY = (px * maxTilt * 2).toFixed(2);
        const gx = ((px + 0.5) * 100).toFixed(1);
        const gy = ((py + 0.5) * 100).toFixed(1);

        el.style.transition = 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = `perspective(${perspective}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(${scale}, ${scale}, ${scale})`;
        el.style.setProperty('--tilt-glare-x', `${gx}%`);
        el.style.setProperty('--tilt-glare-y', `${gy}%`);
        el.style.setProperty('--tilt-glare-opacity', '1');
      });
    },
    [disabled, maxTilt, onPointerMove, perspective, scale],
  );

    const handlePointerLeave = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        onPointerLeave?.(e);
        lastPointerRef.current = null;
        resetTransform();
      },
      [onPointerLeave, resetTransform],
    );

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`tilt-card relative ${className}`}
      style={{
        transform: `perspective(${perspective}px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`,
        ...style,
      }}
      {...rest}
    >
      {children}
      {glare && !disabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: 'var(--tilt-glare-opacity, 0)',
            background: `radial-gradient(circle 280px at var(--tilt-glare-x, 50%) var(--tilt-glare-y, 50%), ${glareColor}, transparent 72%)`,
          }}
        />
      )}
    </div>
  );
}

export interface TiltTextProps {
  text: string;
  className?: string;
  wordClassName?: string;
  maxTilt?: number;
  highlightColor?: string;
  skewOnHover?: boolean;
}

/**
 * Interactive 3D tilt typography.
 * Splits text into individual 3D-reactive words that tilt, elevate in Z-space,
 * and illuminate as the pointer glides across them.
 */
export function TiltText({
  text,
  className = '',
  wordClassName = '',
  maxTilt = 16,
  highlightColor = '#39FF14',
  skewOnHover = true,
}: TiltTextProps) {
  const words = text.trim().split(/\s+/).filter(Boolean);

  const handleWordMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType === 'touch' || prefersReducedMotion()) return;
    const target = e.currentTarget;
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
    const py = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));

    const rx = (-py * maxTilt * 2).toFixed(2);
    const ry = (px * maxTilt * 2).toFixed(2);
    const skew = skewOnHover ? (px * -6).toFixed(2) : '0';

    target.style.transform = `perspective(520px) rotateX(${rx}deg) rotateY(${ry}deg) skewX(${skew}deg) translateZ(16px) scale3d(1.06, 1.06, 1.06)`;
    target.style.color = highlightColor;
    target.style.textShadow = `0 6px 22px ${highlightColor}55`;
  };

  const handleWordLeave = (e: React.PointerEvent<HTMLSpanElement>) => {
    const target = e.currentTarget;
    target.style.transform = 'perspective(520px) rotateX(0deg) rotateY(0deg) skewX(0deg) translateZ(0px) scale3d(1, 1, 1)';
    target.style.color = '';
    target.style.textShadow = '';
  };

  return (
    <span className={`tilt-text-group inline ${className}`} aria-label={text}>
      {words.map((word, index) => (
        <React.Fragment key={`${word}-${index}`}>
          <span
            aria-hidden="true"
            onPointerMove={handleWordMove}
            onPointerLeave={handleWordLeave}
            className={`tilt-word ${wordClassName}`}
          >
            {word}
          </span>
          {index < words.length - 1 ? ' ' : null}
        </React.Fragment>
      ))}
    </span>
  );
}
