import React, { Suspense, lazy, useEffect, useState } from 'react';
import { TOAST_WAKE_EVENT } from './toastHelper';

const LazyGlassToaster = lazy(() =>
  import('@/components/liquid-glass/glass-toast').then((m) => ({
    default: m.GlassToaster,
  }))
);

export const PublicToaster: React.FC = () => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const wake = () => {
      if (active) setReady(true);
    };

    window.addEventListener(TOAST_WAKE_EVENT, wake, { once: true });

    let idleId: number | undefined;
    let timerId: number | undefined;
    const scheduleIdle = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(wake, { timeout: 2500 });
      } else {
        timerId = window.setTimeout(wake, 1200);
      }
    };

    if (document.readyState === 'complete') {
      scheduleIdle();
    } else {
      window.addEventListener('load', scheduleIdle, { once: true });
    }

    return () => {
      active = false;
      window.removeEventListener(TOAST_WAKE_EVENT, wake);
      window.removeEventListener('load', scheduleIdle);
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  if (!ready) return null;

  return (
    <Suspense fallback={null}>
      <LazyGlassToaster side="top" align="end" offset={68} />
    </Suspense>
  );
};

export default PublicToaster;
