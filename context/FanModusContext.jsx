'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { initialSession, sessionReducer, restoreSession, elapsedSeconds, STORAGE_KEY } from '@/lib/fanmodus';
import { ensureAnonSession } from '@/lib/supabase';
import { LOTTERY_ENABLED } from '@/lib/config';

const FanModusContext = createContext(null);
const FanModusClockContext = createContext(null);
export function FanModusProvider({ children, match }) {
  const [session, dispatch] = useReducer(sessionReducer, initialSession);
  const [ready, setReady] = useState(false);
  const [wallNow, setNow] = useState(0);
  const now = wallNow + (session.demoTimeOffsetMs ?? 0);
  const [storageWarning, setStorageWarning] = useState(false);
  const [supabaseAuthReady, setSupabaseAuthReady] = useState(false);
  const [supabaseUserId, setSupabaseUserId] = useState(null);
  const skipStorageWrite = useRef(false);
  useEffect(() => {
    if (!LOTTERY_ENABLED) return undefined;
    let active = true;
    ensureAnonSession()
      .then((authSession) => { if (active) setSupabaseUserId(authSession.user.id); })
      .catch((error) => { console.error('[Supabase] Anonymous sign-in failed; the app will continue.', error); })
      .finally(() => { if (active) setSupabaseAuthReady(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const restore = setTimeout(() => {
      const query = new URLSearchParams(window.location.search);
      const options = { demoMode: query.get('demo') === '1' || (process.env.NODE_ENV === 'development' && query.get('demo') !== '0') };
      let raw = null;
      try { raw = localStorage.getItem(STORAGE_KEY); } catch { setStorageWarning(true); }
      dispatch({ type: 'RESTORE', session: restoreSession(raw, options, Date.now()) });
      setNow(Date.now());
      setReady(true);
    }, 0);
    return () => clearTimeout(restore);
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (skipStorageWrite.current) {
      skipStorageWrite.current = false;
      try {
        localStorage.clear();
        sessionStorage.clear();
      } catch { queueMicrotask(() => setStorageWarning(true)); }
      return;
    }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(session)); } catch { queueMicrotask(() => setStorageWarning(true)); }
  }, [session, ready]);
  useEffect(() => {
    if (!ready) return;
    const tick = () => { const time = Date.now(); setNow(time); dispatch({ type: 'TICK', now: time }); };
    const interval = setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', tick); };
  }, [ready]);
  const seconds = elapsedSeconds(session, now);
  const resetFlow = useCallback(() => {
    skipStorageWrite.current = true;
    dispatch({ type: 'RESET' });
  }, []);
  // Clock ticks only notify consumers that display time; navigation and overlays
  // retain their context value until the session itself changes.
  const value = useMemo(() => ({ session, dispatch, ready, storageWarning, match, supabaseAuthReady, supabaseUserId, resetFlow }), [session, ready, storageWarning, match, supabaseAuthReady, supabaseUserId, resetFlow]);
  const clock = useMemo(() => ({ now, seconds, entries: Math.floor(seconds / 60) }), [now, seconds]);
  return <FanModusContext.Provider value={value}><FanModusClockContext.Provider value={clock}>{children}</FanModusClockContext.Provider></FanModusContext.Provider>;
}
export const useFanModus = () => useContext(FanModusContext);
export const useFanModusClock = () => useContext(FanModusClockContext);
