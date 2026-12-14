import { useEffect, useRef } from 'react';

const TOTAL_FRAMES = 238;
const KEYFRAME_STRIDE = 15;
const WINDOW_BACK = 16;
const WINDOW_AHEAD = 24;
const MAX_CANVAS_WIDTH = 3840;
const MAX_CANVAS_HEIGHT = 2160;

function getFrameUrl(frameIndex: number): string {
  const num = String(frameIndex + 1).padStart(3, '0');
  return `/scroll-frames/ezgif-frame-${num}.jpg`;
}

function isKeyframe(index: number): boolean {
  return index === 0 || index === TOTAL_FRAMES - 1 || index % KEYFRAME_STRIDE === 0;
}

function drawBitmapCover(
  ctx: CanvasRenderingContext2D,
  bitmap: ImageBitmap | HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  alpha = 1,
) {
  const imgWidth =
    bitmap instanceof HTMLImageElement ? bitmap.naturalWidth || 1920 : bitmap.width || 1920;
  const imgHeight =
    bitmap instanceof HTMLImageElement ? bitmap.naturalHeight || 1080 : bitmap.height || 1080;

  const imgRatio = imgWidth / imgHeight;
  const canvasRatio = canvasWidth / canvasHeight;

  let drawWidth = canvasWidth;
  let drawHeight = canvasHeight;
  let offsetX = 0;
  let offsetY = 0;

  if (canvasRatio > imgRatio) {
    drawWidth = canvasWidth;
    drawHeight = canvasWidth / imgRatio;
    offsetY = (canvasHeight - drawHeight) / 2;
  } else {
    drawHeight = canvasHeight;
    drawWidth = canvasHeight * imgRatio;
    offsetX = (canvasWidth - drawWidth) / 2;
  }

  ctx.globalAlpha = alpha;
  ctx.drawImage(bitmap, offsetX, offsetY, drawWidth, drawHeight);
}

/**
 * 4K-capable, GPU-friendly scroll-scrubbed background canvas.
 * - Preloads compressed frame Blobs into memory (~15MB total)
 * - Decodes frames off the main thread via createImageBitmap in a sliding window + keyframes
 * - Renders to a HiDPI (up to 4K 3840x2160) canvas with sub-frame motion interpolation
 */
export function ScrollFrameBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx =
      canvas.getContext('2d', { alpha: false, desynchronized: true }) ||
      canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let cancelled = false;
    const blobs: Array<Blob | null> = new Array(TOTAL_FRAMES).fill(null);
    const bitmaps: Array<ImageBitmap | HTMLImageElement | null> = new Array(TOTAL_FRAMES).fill(null);
    const decoding = new Set<number>();

    let cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    let viewportWidth = window.innerWidth;
    let viewportHeight = window.innerHeight;

    let currentFrame = 0;
    let targetFrame = 0;
    let lastScrollDirection = 1;
    let lastTargetFrame = 0;
    let lastDrawnFrameValue = -1;
    let lastTimestamp = performance.now();
    let rafId: number | null = null;
    let windowCenter = -1;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const syncCanvasSize = () => {
      viewportWidth = window.innerWidth;
      viewportHeight = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Scale up to 4K resolution cap while preserving viewport aspect ratio
      let targetW = Math.round(viewportWidth * dpr);
      let targetH = Math.round(viewportHeight * dpr);
      const scaleDown = Math.min(1, MAX_CANVAS_WIDTH / targetW, MAX_CANVAS_HEIGHT / targetH);
      targetW = Math.max(1, Math.round(targetW * scaleDown));
      targetH = Math.max(1, Math.round(targetH * scaleDown));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const scaleX = targetW / Math.max(1, viewportWidth);
      const scaleY = targetH / Math.max(1, viewportHeight);
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      lastDrawnFrameValue = -1;
    };

    const syncMaxScroll = () => {
      cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    };

    const decodeFrame = async (idx: number) => {
      if (cancelled || idx < 0 || idx >= TOTAL_FRAMES) return;
      if (bitmaps[idx] || decoding.has(idx)) return;
      const blob = blobs[idx];
      if (!blob) return;

      decoding.add(idx);
      try {
        if (typeof createImageBitmap === 'function') {
          const bmp = await createImageBitmap(blob);
          if (cancelled) {
            bmp.close();
            return;
          }
          bitmaps[idx] = bmp;
        } else {
          const url = URL.createObjectURL(blob);
          const img = new Image();
          img.src = url;
          await img.decode().catch(() => {});
          URL.revokeObjectURL(url);
          if (!cancelled) bitmaps[idx] = img;
        }
        if (idx === 0 || Math.abs(idx - currentFrame) <= 2) {
          lastDrawnFrameValue = -1;
        }
      } catch {
        // Ignore transient decode failure; nearest decoded frame will be used
      } finally {
        decoding.delete(idx);
      }
    };

    const maintainBitmapWindow = (centerIdx: number) => {
      if (centerIdx === windowCenter) return;
      windowCenter = centerIdx;

      const minKeep = Math.max(
        0,
        centerIdx - (lastScrollDirection >= 0 ? WINDOW_BACK : WINDOW_AHEAD),
      );
      const maxKeep = Math.min(
        TOTAL_FRAMES - 1,
        centerIdx + (lastScrollDirection >= 0 ? WINDOW_AHEAD : WINDOW_BACK),
      );

      // Evict far-away non-keyframes to prevent VRAM thrashing/stutter
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (bitmaps[i] && !isKeyframe(i) && (i < minKeep - 4 || i > maxKeep + 4)) {
          const bmp = bitmaps[i];
          bitmaps[i] = null;
          if (bmp && typeof ImageBitmap !== 'undefined' && bmp instanceof ImageBitmap) {
            bmp.close();
          }
        }
      }

      // Decode outward from center so immediate frames decode first
      decodeFrame(centerIdx);
      const radius = Math.max(centerIdx - minKeep, maxKeep - centerIdx);
      for (let offset = 1; offset <= radius; offset++) {
        const ahead = centerIdx + offset * lastScrollDirection;
        const behind = centerIdx - offset * lastScrollDirection;
        if (ahead >= minKeep && ahead <= maxKeep) decodeFrame(ahead);
        if (behind >= minKeep && behind <= maxKeep) decodeFrame(behind);
      }
    };

    const findNearestDecoded = (desired: number): number => {
      if (bitmaps[desired]) return desired;
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        if (desired - offset >= 0 && bitmaps[desired - offset]) return desired - offset;
        if (desired + offset < TOTAL_FRAMES && bitmaps[desired + offset]) return desired + offset;
      }
      return -1;
    };

    const drawInterpolatedFrame = (frameValue: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, frameValue));
      // Quantize to 1/4 frame steps to avoid redundant draws at rest while preserving silky motion
      const quantized = Math.round(clamped * 4) / 4;
      if (quantized === lastDrawnFrameValue) return;

      const baseIdx = Math.floor(clamped);
      const nextIdx = Math.min(TOTAL_FRAMES - 1, baseIdx + 1);
      const frac = clamped - baseIdx;

      const baseBitmap = bitmaps[baseIdx];
      if (!baseBitmap) {
        const fallbackIdx = findNearestDecoded(baseIdx);
        if (fallbackIdx === -1) return;
        const fallbackBmp = bitmaps[fallbackIdx];
        if (!fallbackBmp) return;
        drawBitmapCover(ctx, fallbackBmp, viewportWidth, viewportHeight, 1);
        lastDrawnFrameValue = quantized;
        return;
      }

      drawBitmapCover(ctx, baseBitmap, viewportWidth, viewportHeight, 1);

      const nextBitmap = bitmaps[nextIdx];
      if (nextBitmap && nextIdx !== baseIdx && frac > 0.02) {
        drawBitmapCover(ctx, nextBitmap, viewportWidth, viewportHeight, frac);
        ctx.globalAlpha = 1;
      }

      lastDrawnFrameValue = quantized;
    };

    const tick = (now: number) => {
      if (cancelled) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      const progress = Math.min(1, Math.max(0, window.scrollY / cachedMaxScroll));
      targetFrame = progress * (TOTAL_FRAMES - 1);

      if (Math.abs(targetFrame - lastTargetFrame) > 0.01) {
        lastScrollDirection = targetFrame >= lastTargetFrame ? 1 : -1;
        lastTargetFrame = targetFrame;
      }

      if (prefersReducedMotion) {
        currentFrame = targetFrame;
      } else {
        // Frame-rate independent exponential smoothing (silky at 60Hz, 120Hz, 144Hz)
        const factor = 1 - Math.exp(-16 * dt);
        const diff = targetFrame - currentFrame;
        currentFrame = Math.abs(diff) < 0.01 ? targetFrame : currentFrame + diff * factor;
      }

      maintainBitmapWindow(Math.round(currentFrame));
      drawInterpolatedFrame(currentFrame);

      rafId = requestAnimationFrame(tick);
    };

    const fetchFrameBlob = async (idx: number) => {
      if (cancelled || blobs[idx]) return;
      try {
        const res = await fetch(getFrameUrl(idx));
        if (!res.ok || cancelled) return;
        const blob = await res.blob();
        if (cancelled) return;
        blobs[idx] = blob;

        if (isKeyframe(idx) || Math.abs(idx - Math.round(currentFrame)) <= WINDOW_AHEAD) {
          await decodeFrame(idx);
        }
      } catch {
        // Ignore network abort
      }
    };

    const preloadAllBlobs = async () => {
      // Load frame 0 immediately so initial hero frame appears right away
      await fetchFrameBlob(0);

      // Build progressive fetch order: keyframes first, then stride 4, then remaining
      const order: number[] = [];
      const seen = new Set<number>([0]);
      for (const stride of [KEYFRAME_STRIDE, 4, 2, 1]) {
        for (let i = 0; i < TOTAL_FRAMES; i += stride) {
          if (!seen.has(i)) {
            seen.add(i);
            order.push(i);
          }
        }
      }

      let cursor = 0;
      const worker = async () => {
        while (!cancelled && cursor < order.length) {
          const nextIdx = order[cursor++];
          await fetchFrameBlob(nextIdx);
        }
      };

      await Promise.all(Array.from({ length: 10 }, () => worker()));
    };

    syncCanvasSize();
    syncMaxScroll();
    preloadAllBlobs();
    rafId = requestAnimationFrame(tick);

    const handleResize = () => {
      syncCanvasSize();
      syncMaxScroll();
      lastDrawnFrameValue = -1;
    };

    window.addEventListener('resize', handleResize, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        syncMaxScroll();
      });
      resizeObserver.observe(document.body);
    }

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        const bmp = bitmaps[i];
        bitmaps[i] = null;
        if (bmp && typeof ImageBitmap !== 'undefined' && bmp instanceof ImageBitmap) {
          bmp.close();
        }
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{ transform: 'translate3d(0, 0, 0)', contain: 'strict' }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{
          filter: 'contrast(1.06) saturate(1.08)',
        }}
      />
    </div>
  );
}
