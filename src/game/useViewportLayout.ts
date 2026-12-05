import { useCallback, useEffect, useState } from 'react';

export interface ViewportLayoutState {
  width: number;
  height: number;
  isLandscape: boolean;
  isShortLandscape: boolean;
  isTouchDevice: boolean;
  isFullscreen: boolean;
}

function readViewportState(): ViewportLayoutState {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      isLandscape: true,
      isShortLandscape: false,
      isTouchDevice: false,
      isFullscreen: false,
    };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const isLandscape = width > height;
  const isShortLandscape = isLandscape && height <= 540;
  const isTouchDevice = Boolean(
    window.matchMedia?.('(pointer: coarse)').matches ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
  );
  const isFullscreen = Boolean(document.fullscreenElement);
  return {
    width,
    height,
    isLandscape,
    isShortLandscape,
    isTouchDevice,
    isFullscreen,
  };
}

export function useViewportLayout() {
  const [layout, setLayout] = useState<ViewportLayoutState>(readViewportState);

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setLayout(readViewportState());
      });
    };
    const delayedSync = () => {
      sync();
      window.setTimeout(sync, 180);
    };

    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', delayedSync);
    document.addEventListener('fullscreenchange', sync);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', delayedSync);
      document.removeEventListener('fullscreenchange', sync);
    };
  }, []);

  const toggleLandscapeFullscreen = useCallback(async (): Promise<{
    entered: boolean;
    orientationLocked: boolean;
  }> => {
    try {
      if (document.fullscreenElement) {
        try {
          (screen.orientation as unknown as { unlock?: () => void })?.unlock?.();
        } catch {
          // ignore
        }
        await document.exitFullscreen();
        return { entered: false, orientationLocked: false };
      }

      const root = document.documentElement;
      if (root.requestFullscreen) {
        await root.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
      }

      let orientationLocked = false;
      try {
        const orientation = screen.orientation as unknown as {
          lock?: (mode: string) => Promise<void>;
        };
        if (orientation?.lock) {
          await orientation.lock('landscape');
          orientationLocked = true;
        }
      } catch {
        orientationLocked = false;
      }

      return { entered: Boolean(document.fullscreenElement), orientationLocked };
    } catch {
      return { entered: Boolean(document.fullscreenElement), orientationLocked: false };
    }
  }, []);

  return {
    ...layout,
    toggleLandscapeFullscreen,
  };
}
