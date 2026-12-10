import { useEffect, useState } from 'react';
import type { ScaleSetting } from './types';

export const LOGICAL_W = 480;
export const LOGICAL_H = 270;

export function computeScale(
  locked: ScaleSetting,
  viewportW = window.innerWidth,
  viewportH = window.innerHeight,
): number {
  if (locked !== 'auto') return locked;
  const fit = Math.min(viewportW / LOGICAL_W, viewportH / LOGICAL_H);
  // 分数自适应填充屏幕（不取整留黑边），横屏/全屏时尽量铺满。
  return Math.min(8, Math.max(0.5, fit));
}

let gestureGuardInstalled = false;

function installGestureGuard(): void {
  if (gestureGuardInstalled || typeof window === 'undefined') return;
  gestureGuardInstalled = true;
  let startX = 0;
  let startY = 0;
  window.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1) return;
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
  }, { passive: true });
  window.addEventListener('touchmove', (event) => {
    if (!immersiveOn() || event.touches.length !== 1) return;
    const dx = event.touches[0].clientX - startX;
    const dy = event.touches[0].clientY - startY;
    const nearEdge = startX < window.innerWidth * 0.12 || startX > window.innerWidth * 0.88;
    if (nearEdge && Math.abs(dx) > 18 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      event.preventDefault();
    }
  }, { passive: false });
}

function immersiveOn(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.immersive === 'true';
}

/**
 * 全屏切换。
 * 触屏设备用「页面内沉浸模式」而不是 requestFullscreen：
 * 部分手机浏览器在系统全屏下会接管左右边缘滑动（调音量/亮度），
 * 页面无法拦截这些浏览器级手势，只能绕开系统全屏。
 */
export function useFullscreen(): { fullscreen: boolean; toggle: () => void } {
  const [fullscreen, setFullscreen] = useState(immersiveOn);
  useEffect(() => {
    installGestureGuard();
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement) || immersiveOn());
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const toggle = () => {
    const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    if (coarse) {
      const next = !immersiveOn();
      if (next) {
        document.documentElement.dataset.immersive = 'true';
        try { (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape')?.catch?.(() => {}); } catch { /* noop */ }
      } else {
        delete document.documentElement.dataset.immersive;
        try { (screen.orientation as unknown as { unlock?: () => void })?.unlock?.(); } catch { /* noop */ }
      }
      setFullscreen(next);
      return;
    }
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      try { (screen.orientation as unknown as { unlock?: () => void })?.unlock?.(); } catch { /* noop */ }
    } else {
      void document.documentElement.requestFullscreen?.().then(() => {
        const orient = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
        orient?.lock?.('landscape').catch(() => {});
      }).catch(() => {});
    }
  };
  return { fullscreen, toggle };
}

export function useGameScale(locked: ScaleSetting): number {
  const [scale, setScale] = useState(() => {
    if (typeof window === 'undefined') return 2;
    return computeScale(locked);
  });

  useEffect(() => {
    const update = () => {
      const vv = window.visualViewport;
      setScale(
        computeScale(
          locked,
          vv?.width ?? window.innerWidth,
          vv?.height ?? window.innerHeight,
        ),
      );
    };
    update();
    window.addEventListener('resize', update);
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, [locked]);

  useEffect(() => {
    document.documentElement.style.setProperty('--s', String(scale));
  }, [scale]);

  return scale;
}