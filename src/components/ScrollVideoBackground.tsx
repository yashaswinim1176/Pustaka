import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const TOTAL_FRAMES = 100;
const FRAME_BASE_PATH = '/frames';
const DAMPING_SPEED = 16;

function getFrameUrl(index: number): string {
  const num = String(index + 1).padStart(3, '0');
  return `${FRAME_BASE_PATH}/${num}.webp`;
}

function findNearestLoadedFrame(
  frames: (HTMLImageElement | null)[],
  targetIndex: number
): HTMLImageElement | null {
  const direct = frames[targetIndex];
  if (direct) return direct;

  for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
    const down = targetIndex - offset;
    if (down >= 0 && frames[down]) return frames[down];
    const up = targetIndex + offset;
    if (up < TOTAL_FRAMES && frames[up]) return frames[up];
  }
  return null;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  zoomScale: number
) {
  const imgW = img.naturalWidth || 1280;
  const imgH = img.naturalHeight || 720;
  const baseScale = Math.max(canvasWidth / imgW, canvasHeight / imgH) * zoomScale;
  const drawW = imgW * baseScale;
  const drawH = imgH * baseScale;
  const dx = (canvasWidth - drawW) * 0.5;
  const dy = (canvasHeight - drawH) * 0.5;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

/**
 * Full-viewport fixed canvas that smoothly scrubs through the 100 extracted
 * library video frames in sync with page scroll progress.
 */
export function ScrollVideoBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const location = useLocation();
  const scheduleRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let disposed = false;
    let rafId: number | null = null;
    let lastTimestamp = 0;

    const frames: (HTMLImageElement | null)[] = new Array(TOTAL_FRAMES).fill(null);
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reducedMotionQuery.matches;

    const computeTargetProgress = (): number => {
      if (prefersReducedMotion) return 0;
      const docEl = document.documentElement;
      const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
      if (maxScroll <= 1) return 0;
      return Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    let targetProgress = computeTargetProgress();
    let currentProgress = targetProgress;
    let lastDrawnPos = -1;
    let lastDrawnW = 0;
    let lastDrawnH = 0;

    const syncCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(window.innerWidth * dpr));
      const height = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    const renderFrame = (progress: number, force = false) => {
      syncCanvasSize();
      const { width, height } = canvas;
      const framePos = progress * (TOTAL_FRAMES - 1);

      if (
        !force &&
        Math.abs(framePos - lastDrawnPos) < 0.002 &&
        lastDrawnW === width &&
        lastDrawnH === height
      ) {
        return;
      }

      const baseIndex = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.floor(framePos)));
      const nextIndex = Math.min(TOTAL_FRAMES - 1, baseIndex + 1);
      const blend = framePos - baseIndex;

      const baseImg = findNearestLoadedFrame(frames, baseIndex);
      if (!baseImg) return;

      const zoomScale = prefersReducedMotion ? 1 : 1 + progress * 0.032;

      ctx.globalAlpha = 1;
      drawCoverImage(ctx, baseImg, width, height, zoomScale);

      // Sub-frame crossfade when adjacent frame is decoded so slow wheel ticks stay film-smooth
      if (
        !prefersReducedMotion &&
        nextIndex !== baseIndex &&
        blend > 0.03 &&
        frames[baseIndex] &&
        frames[nextIndex]
      ) {
        ctx.globalAlpha = blend;
        drawCoverImage(ctx, frames[nextIndex]!, width, height, zoomScale);
        ctx.globalAlpha = 1;
      }

      lastDrawnPos = framePos;
      lastDrawnW = width;
      lastDrawnH = height;
    };

    const tick = (timestamp: number) => {
      rafId = null;
      if (disposed) return;

      const dt = lastTimestamp ? Math.min((timestamp - lastTimestamp) / 1000, 0.05) : 1 / 60;
      lastTimestamp = timestamp;

      const diff = targetProgress - currentProgress;
      if (prefersReducedMotion || Math.abs(diff) < 0.00025) {
        currentProgress = targetProgress;
        renderFrame(currentProgress);
        lastTimestamp = 0;
        return;
      }

      const factor = 1 - Math.exp(-DAMPING_SPEED * dt);
      currentProgress += diff * factor;
      renderFrame(currentProgress);
      rafId = window.requestAnimationFrame(tick);
    };

    const scheduleTick = (forceRedraw = false) => {
      if (disposed) return;
      if (forceRedraw) {
        lastDrawnPos = -1;
        renderFrame(currentProgress, true);
      }
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    scheduleRenderRef.current = () => {
      targetProgress = computeTargetProgress();
      scheduleTick(true);
    };

    const onScrollOrResize = () => {
      targetProgress = computeTargetProgress();
      scheduleTick(false);
    };

    const onMotionPrefChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      targetProgress = computeTargetProgress();
      currentProgress = targetProgress;
      scheduleTick(true);
    };

    const onResize = () => {
      targetProgress = computeTargetProgress();
      scheduleTick(true);
    };

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    reducedMotionQuery.addEventListener('change', onMotionPrefChange);

    const resizeObserver = new ResizeObserver(() => {
      targetProgress = computeTargetProgress();
      scheduleTick(false);
    });
    resizeObserver.observe(document.body);

    // Priority preload order: frame 0 first, anchor keyframes every 10 frames, then rest
    const loadOrder: number[] = [0];
    for (let i = 9; i < TOTAL_FRAMES; i += 10) {
      if (!loadOrder.includes(i)) loadOrder.push(i);
    }
    for (let i = 1; i < TOTAL_FRAMES; i++) {
      if (!loadOrder.includes(i)) loadOrder.push(i);
    }

    const loadSingleFrame = (index: number): Promise<void> =>
      new Promise((resolve) => {
        if (disposed) {
          resolve();
          return;
        }
        const img = new Image();
        img.decoding = 'async';

        const commitImage = () => {
          if (disposed) {
            resolve();
            return;
          }
          frames[index] = img;
          const activeIndex = Math.round(currentProgress * (TOTAL_FRAMES - 1));
          if (index === 0 || Math.abs(index - activeIndex) <= 2 || lastDrawnPos < 0) {
            scheduleTick(true);
          }
          resolve();
        };

        img.onload = () => {
          if (typeof img.decode === 'function') {
            img.decode().then(commitImage).catch(commitImage);
          } else {
            commitImage();
          }
        };
        img.onerror = () => resolve();
        img.src = getFrameUrl(index);
      });

    // Load frame 0 immediately, then run a 6-worker queue for the remaining 99 frames
    void loadSingleFrame(0).then(async () => {
      if (disposed) return;
      const rest = loadOrder.slice(1);
      let cursor = 0;
      const workerCount = 6;
      const workers = Array.from({ length: workerCount }, async () => {
        while (!disposed && cursor < rest.length) {
          const nextIdx = rest[cursor++];
          await loadSingleFrame(nextIdx);
        }
      });
      await Promise.all(workers);
      if (!disposed) {
        scheduleTick(true);
      }
    });

    return () => {
      disposed = true;
      scheduleRenderRef.current = null;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onResize);
      reducedMotionQuery.removeEventListener('change', onMotionPrefChange);
      resizeObserver.disconnect();
    };
  }, []);

  // Re-sync scroll target when navigating between routes
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      scheduleRenderRef.current?.();
    });
    return () => window.cancelAnimationFrame(id);
  }, [location.pathname, location.search]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#15110C]"
    >
      {/* Instant poster backdrop before frame 0 decodes into canvas */}
      <img
        src="/frames/001.webp"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />

      <canvas
        ref={canvasRef}
        className="relative block h-full w-full"
      />

      {/* Warm atmospheric vignette keeping library shelves vivid while ensuring crisp text contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(18, 13, 9, 0.14) 0%, rgba(15, 11, 7, 0.42) 68%, rgba(12, 9, 6, 0.62) 100%), linear-gradient(180deg, rgba(16, 12, 8, 0.44) 0%, rgba(16, 12, 8, 0.16) 45%, rgba(14, 10, 7, 0.54) 100%)',
        }}
      />
    </div>
  );
}
