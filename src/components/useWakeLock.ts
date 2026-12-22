import { useEffect } from 'react';

export const wakeLockSupported = () => 'wakeLock' in navigator;

/** Keep the screen on while `active`. The system drops the lock when the app is hidden, so ask again on return. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !wakeLockSupported()) return;
    let lock: WakeLockSentinel | null = null;
    let pending = false;
    let cancelled = false;

    const request = async () => {
      if (pending || cancelled || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
      pending = true;
      try {
        const l = await navigator.wakeLock.request('screen');
        if (cancelled) void l.release();
        else lock = l;
      } catch {
        /* refused (e.g. low power mode, or no tap yet): the next tap tries again */
      } finally {
        pending = false;
      }
    };

    void request();
    document.addEventListener('visibilitychange', request);
    document.addEventListener('click', request);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', request);
      document.removeEventListener('click', request);
      void lock?.release();
    };
  }, [active]);
}
