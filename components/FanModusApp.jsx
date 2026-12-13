'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, SlidersHorizontal, Menu, BarChart3 } from 'lucide-react';
import { FanModusProvider, useFanModus, useFanModusClock } from '@/context/FanModusContext';
import { supabase } from '@/lib/supabase';
import { LOTTERY_ENABLED } from '@/lib/config';
import { SoundProvider } from '@/context/SoundContext';
import { useSound } from '@/context/SoundContext';
import { motionSettings, AUTO_SHARE } from '@/lib/motion';
import { BvbMenu } from './screens/BeforeMatch';
import HowItWorks from './screens/HowItWorks';
import Prizes from './screens/Prizes';
import Intro from './screens/Intro';
import Activation from './screens/Activation';
import Kickoff from './screens/Kickoff';
import { ActiveHalf, HalfTime } from './screens/LiveMatch';
import { ActivationProgress, ActivationSuccess, FullTime, CollectingEntries } from './screens/MatchDay';
import { MatchSummary, ThankYou, PrizeReveal } from './screens/AfterMatch';
import WildResult from './screens/WildResult';
import LockScreen from './screens/LockScreen';
import { Button, MatchHeader } from './ui/Primitives';
import LoadingState from './ui/LoadingState';
import ErrorState from './ui/ErrorState';
import Modal from './ui/Modal';
import { usePreviewTools } from './ui/DesktopViewport';
import StatusBar from './ui/StatusBar';
import SoundToggle from './ui/SoundToggle';
import PreviewFit from './ui/PreviewFit';
import ShareSheet from './overlays/ShareSheet';
import DemoControls from './overlays/DemoControls';
import LocationDialog from './overlays/LocationDialog';
import WelcomeBackModal from './overlays/WelcomeBackModal';
export default function FanModusApp({
  match,
  matchError
}) {
  return <FanModusProvider match={match}>
    <SoundProvider>
      <MotionConfig reducedMotion="user">
        <AppContent matchError={matchError} />
      </MotionConfig>
    </SoundProvider>
  </FanModusProvider>;
}
function AppContent({
  matchError
}) {
  const {
    session,
    dispatch,
    ready,
    storageWarning,
    match,
    supabaseAuthReady,
    supabaseUserId,
    resetFlow
  } = useFanModus();
  const sound = useSound();
  const [overlay, setOverlay] = useState(null);
  const [lockedAt, setLockedAt] = useState(null);
  const [welcomeBack, setWelcomeBack] = useState(null);
  const [slideTarget, setSlideTarget] = useState(null);
  const demoPreview = useRef(false);
  const [online, setOnline] = useState(true);
  const [networkRetry, setNetworkRetry] = useState(false);
  const [drawStatus, setDrawStatus] = useState(null);
  const toolsHost = usePreviewTools();
  const main = useRef(null);
  const wildResultAction = useRef(null);
  const prizeDemo = useRef(null);
  const shareOpened = useRef(false);
  const activating = useRef(false);
  const reduced = useReducedMotion();
  const closeOverlay = useCallback(() => {
    demoPreview.current = false;
    setOverlay(null);
  }, []);
  const showDemoState = state => {
    demoPreview.current = true;
    setOverlay(state);
  };
  const openLocation = useCallback(() => setOverlay('location'), []);
  const lockPhone = useCallback((snapshot) => setLockedAt(snapshot), []);
  const unlockPhone = useCallback((snapshot) => {
    if (!lockedAt) return;
    setWelcomeBack({
      entriesEarned: Math.max(0, snapshot.entries - lockedAt.entriesAtLock),
      timeAwayMs: Math.max(0, snapshot.now - lockedAt.lockedAt),
    });
    setLockedAt(null);
    setOverlay('welcome-back');
  }, [lockedAt]);
  const previewWelcomeBack = useCallback(() => {
    setWelcomeBack({ entriesEarned: 1, timeAwayMs: 60_000 });
    setOverlay('welcome-back');
  }, []);
  const closeWelcomeBack = useCallback(() => {
    setWelcomeBack(null);
    setOverlay(null);
  }, []);
  const startOver = useCallback(() => {
    demoPreview.current = false;
    activating.current = false;
    shareOpened.current = false;
    setOverlay(null);
    setLockedAt(null);
    setWelcomeBack(null);
    setSlideTarget(null);
    setNetworkRetry(false);
    setDrawStatus(null);
    sound.stop();
    resetFlow();
  }, [sound, resetFlow]);
  const screen = session.currentScreen;
  const matchId = match?.id;
  const canAdvanceTime = ['activating', 'activated', 'kickoff', 'first', 'halftime', 'second', 'fulltime', 'collecting'].includes(screen);
  const tokens = motionSettings;
  const slide = slideTarget === screen;
  const screenVariants = {
    enter: ({
      slide,
      reduced
    }) => ({
      opacity: slide ? 1 : 0,
      x: slide && !reduced ? '100%' : '0%',
      y: slide || reduced ? 0 : tokens.distance
    }),
    visible: {
      opacity: 1,
      x: '0%',
      y: 0
    },
    exit: ({
      slide,
      reduced
    }) => ({
      opacity: slide ? 1 : 0,
      x: slide && !reduced ? '-100%' : '0%',
      y: slide || reduced ? 0 : -tokens.distance / 2
    })
  };
  function continueWithSlide(target) {
    setSlideTarget(target);
    dispatch({
      type: 'NAVIGATE',
      screen: target
    });
  }
  useEffect(() => {
    const offline = () => {
      setOnline(false);
      setOverlay('connection');
    };
    const online = () => {
      setOnline(true);
      setNetworkRetry(false);
    };
    window.addEventListener('offline', offline);
    window.addEventListener('online', online);
    if (!navigator.onLine) offline();
    return () => {
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', online);
    };
  }, []);
  useEffect(() => {
    if (ready) {
      main.current?.focus({
        preventScroll: true
      });
      window.scrollTo({
        top: 0,
        behavior: 'instant'
      });
    }
    if (screen !== 'activating') activating.current = false;
    if (screen !== 'thanks') shareOpened.current = false;
    if (screen === 'thanks' && AUTO_SHARE && !shareOpened.current) {
      const id = setTimeout(() => {
        setOverlay('share');
        shareOpened.current = true;
      }, 900);
      return () => clearTimeout(id);
    }
  }, [screen, ready, session.demoMode]);
  useEffect(() => {
    if (overlay !== 'loading') return;
    const id = setTimeout(() => setOverlay(null), 6500);
    return () => clearTimeout(id);
  }, [overlay]);
  useEffect(() => {
    if (!LOTTERY_ENABLED || screen !== 'prize') return undefined;

    let active = true;
    queueMicrotask(() => {
      if (active) setDrawStatus('pending');
    });
    if (!supabaseAuthReady) return () => { active = false; };
    if (!supabase || matchId == null || !supabaseUserId) {
      console.error('[Supabase] Cannot check the draw status without a match and anonymous user session.');
      queueMicrotask(() => {
        if (active) setDrawStatus(null);
      });
      return () => { active = false; };
    }

    let retryTimer;
    const pollStatus = async () => {
      try {
        const { data, error } = await supabase.rpc('my_draw_status', { p_match: matchId });
        if (error) throw error;
        const row = Array.isArray(data) ? data[0] : data;
        const status = typeof row === 'string' ? row : row?.my_draw_status;
        if (!['pending', 'won', 'lost'].includes(status)) throw new Error(`Unexpected draw status: ${String(status)}`);
        if (!active) return;
        setDrawStatus(status);
        if (status === 'pending') retryTimer = window.setTimeout(pollStatus, 5000);
      } catch (error) {
        if (!active) return;
        console.error('[Supabase] Could not read the draw status; the app will continue.', error);
        setDrawStatus(null);
      }
    };

    void pollStatus();
    return () => {
      active = false;
      window.clearTimeout(retryTimer);
    };
  }, [screen, supabaseAuthReady, supabaseUserId, matchId]);
  function validateActivation() {
    if (!online) {
      setOverlay('connection');
      return false;
    }
    if (session.locationPermission !== 'granted') {
      setOverlay('location');
      return false;
    }
    return true;
  }
  function activate() {
    if (activating.current || !validateActivation()) return false;
    activating.current = true;
    dispatch({
      type: 'ACTIVATE'
    });
    return true;
  }
  function allowLocation() {
    dispatch({
      type: 'LOCATION',
      permission: 'granted'
    });
    closeOverlay();
  }
  const screens = {
    menu: <BvbMenu />,
    intro: <Intro onContinue={() => continueWithSlide('how')} />,
    how: <HowItWorks onContinue={() => continueWithSlide('prizes')} />,
    prizes: <Prizes />,
    activation: <Activation onLocation={openLocation} onValidate={validateActivation} onActivate={activate} />,
    activating: <ActivationProgress />,
    activated: <ActivationSuccess />,
    kickoff: <Kickoff onNext={() => dispatch({
      type: 'ADVANCE_MATCH'
    })} />,
    first: <ActiveHalf onNext={() => dispatch({
      type: 'ADVANCE_MATCH'
    })} />,
    halftime: <HalfTime />,
    second: <ActiveHalf onNext={() => dispatch({
      type: 'ADVANCE_MATCH'
    })} />,
    fulltime: <FullTime />,
    collecting: <CollectingEntries />,
    summary: <SummaryResultDemo actionRef={wildResultAction} />,
    thanks: <ThankYou onShare={() => setOverlay('share')} onStats={() => setOverlay('stats')} />,
    prize: <PrizeReveal ref={prizeDemo} drawStatus={drawStatus} />
  };
  const canBack = ['intro', 'how', 'prizes', 'activation', 'thanks', 'prize'].includes(screen);
  if (!match) return <div className="app-shell" data-screen="connection">
    <SoundToggle/>
    <header className="app-header">
      <StatusBar />
    </header>
    <main id="main" className="screen-container">
      <ErrorState type="connection" message={matchError} onRetry={() => window.location.reload()} />
    </main>
  </div>;
  return <>
    <div className="app-shell" data-screen={screen} data-overlay={Boolean(overlay)} data-overlay-kind={overlay || undefined} data-state-preview={['loading', 'connection', 'connection-alt', 'activation-error', 'location-error'].includes(overlay)}>
      {!lockedAt && <SoundToggle screen={screen} hidden={!ready || screen === 'menu' || Boolean(overlay)}/>}
      <header className="app-header">
        <StatusBar tone="light" />
      </header>
      {!lockedAt && screen !== 'menu' && <button className="screen-back icon-button" aria-label={canBack ? 'Go back' : 'Back to BVB menu'} onClick={() => dispatch({
        type: canBack ? 'BACK' : 'NAVIGATE',
        screen: 'menu'
      })}>
        {canBack ? <ArrowLeft size={20} /> : <Menu size={20} />}
      </button>}
      {storageWarning && <p className="storage-warning" role="status">Session storage is unavailable. Keep this tab open during the demo.</p>}
      <main id="main" ref={main} tabIndex={-1} aria-label="FanModus experience" inert={overlay ? true : undefined}>
        <PreviewFit className="screen-transition-viewport">
          {ready && <AnimatePresence mode="wait" initial={false} custom={{
            slide,
            reduced
          }}>
            <motion.div className="screen-container" key={lockedAt ? 'lock-screen' : screen} custom={{
              slide,
              reduced
            }} variants={screenVariants} initial="enter" animate="visible" exit="exit" transition={slide ? {
              duration: reduced ? 0 : 0.3,
              ease: [0.22, 1, 0.36, 1]
            } : {
              duration: tokens.duration
            }} onAnimationComplete={definition => {
              if (definition === 'visible') setSlideTarget(null);
            }}>
              {lockedAt
                ? <LockScreen kickoff={match?.kickoff} onUnlock={unlockPhone} />
                : screens[screen]}
            </motion.div>
          </AnimatePresence>}
        </PreviewFit>
      </main>
      <EntrySubmission active={screen === 'collecting'} matchId={matchId} authReady={supabaseAuthReady} userId={supabaseUserId}/>
      {!ready && <div className="loading-state-host">
        <LoadingState />
      </div>}
      {ready && session.demoMode && toolsHost && createPortal(<div className="demo-toolbar">
        <button className="demo-toggle" onClick={() => setOverlay('demo')} aria-label="Open demo controls"><SlidersHorizontal size={15} /> DEMO</button>
        <button className="demo-win" type="button" onClick={startOver}>↺ Start forfra</button>
        <button onClick={() => showDemoState('connection')}>Error state 1</button>
        <button onClick={() => showDemoState('connection-alt')}>Error state 2</button>
        <button onClick={() => showDemoState('activation-error')}>Error state 3</button>
        <button onClick={() => showDemoState('loading')}>Loading</button>
        {canAdvanceTime && !overlay && <button className="demo-time" aria-label="Advance demo time by one minute" onClick={() => dispatch({
          type: 'DEMO_FORWARD_MINUTE'
        })}>+1 min</button>}
        {screen === 'prize' && <button className="demo-win" disabled={Boolean(overlay)} onClick={() => prizeDemo.current?.showWinner()}>★ Play winning reveal</button>}
        {screen === 'summary' && <button className="demo-win" disabled={Boolean(overlay)} onClick={() => wildResultAction.current?.()}>🔥 Play wilder C</button>}
        {['first', 'second'].includes(screen) && <>
          <LockPhoneDemoButton disabled={Boolean(overlay || lockedAt)} onLock={lockPhone}/>
          <button className="demo-win" type="button" disabled={Boolean(overlay || lockedAt)} onClick={previewWelcomeBack}>👋 Welcome back</button>
        </>}
      </div>, toolsHost)}
      <AnimatePresence>{overlay === 'share' && <ShareSheet key="share" onClose={closeOverlay} />} {overlay === 'demo' && <DemoControls key="demo" onClose={closeOverlay} />} {overlay === 'location' && <LocationDialog key="location" onClose={closeOverlay} onAllow={allowLocation} onDeny={() => {
          dispatch({
            type: 'LOCATION',
            permission: 'denied'
          });
          setOverlay('location-error');
        }} />} {['connection', 'connection-alt', 'activation-error', 'location-error'].includes(overlay) && <Modal className="state-modal" key={overlay} title="Error state" onClose={closeOverlay}>
          <ErrorState type={{
            connection: 'connection',
            'connection-alt': 'connection-alt',
            'activation-error': 'activation',
            'location-error': 'location'
          }[overlay]} message={overlay === 'connection' && networkRetry ? 'You’re still offline. Reconnect, then try again. Your session is safe.' : null} onClose={closeOverlay} onRetry={() => {
            if (demoPreview.current) {
              closeOverlay();
              return;
            }
            if (overlay === 'connection') {
              if (!navigator.onLine) setNetworkRetry(true);else closeOverlay();
            } else if (overlay === 'activation-error' && session.locationPermission === 'granted') {
              closeOverlay();
              dispatch({
                type: 'ACTIVATE'
              });
            } else {
              dispatch({
                type: 'NAVIGATE',
                screen: 'activation'
              });
              setOverlay('location');
            }
          }} />
        </Modal>} {overlay === 'welcome-back' && welcomeBack && <WelcomeBackModal key="welcome-back" entriesEarned={welcomeBack.entriesEarned} timeAwayMs={welcomeBack.timeAwayMs} onClose={closeWelcomeBack}/>} {overlay === 'loading' && <Modal className="state-modal" key="loading" title="Loading" onClose={closeOverlay}>
          <LoadingState onClose={closeOverlay} />
        </Modal>} {overlay === 'stats' && <Modal key="stats" title="MATCH STATISTICS" onClose={closeOverlay}>
          <div className="stats-dialog">
            <BarChart3 size={33} />
            <MatchHeader phase="FULL TIME · DEMO MATCH" score />
            <h2>THE MATCH IN NUMBERS</h2>
            {[['Possession', '54%', '46%'], ['Shots', '16', '11'], ['Shots on target', '7', '4'], ['Corners', '6', '3']].map(([label, home, away]) => <div className="stat-row" key={label}>
              <strong>
                {home}
              </strong>
              <span>
                {label}
              </span>
              <strong>
                {away}
              </strong>
            </div>)}
            <p className="fine-print">Illustrative match statistics for this prototype.</p>
            <Button onClick={closeOverlay}>BACK TO YOUR MATCHDAY</Button>
          </div>
        </Modal>}</AnimatePresence>
    </div>
  </>;
}

function SummaryResultDemo({ actionRef }) {
  const [wildResult, setWildResult] = useState(false);
  const [animationRun, setAnimationRun] = useState(0);
  useEffect(() => {
    actionRef.current = () => {
      setWildResult(true);
      setAnimationRun((run) => run + 1);
    };
    return () => { actionRef.current = null; };
  }, [actionRef]);
  return wildResult ? <WildResult key={animationRun} animateOnPlay onReturn={() => setWildResult(false)} /> : <MatchSummary />;
}

function LockPhoneDemoButton({ disabled, onLock }) {
  const { now, entries } = useFanModusClock();
  return <button className="demo-win" type="button" disabled={disabled} onClick={() => onLock({ lockedAt: now, entriesAtLock: entries })}>🔒 Lock phone</button>;
}

function EntrySubmission({ active, matchId, authReady, userId }) {
  const { entries } = useFanModusClock();
  const collectingRun = useRef(false);
  const pendingSubmission = useRef(null);

  useEffect(() => {
    if (!LOTTERY_ENABLED) return;
    if (active && !collectingRun.current) {
      collectingRun.current = true;
      pendingSubmission.current = { matchId, entries };
    } else if (!active) {
      collectingRun.current = false;
    }

    if (!pendingSubmission.current || !authReady) return;
    const submission = pendingSubmission.current;
    pendingSubmission.current = null;

    if (!supabase || submission.matchId == null || !userId) {
      console.error('[Supabase] Cannot save match entries without a match and anonymous user session.');
      return;
    }

    void supabase.from('entries').upsert({
      match_id: submission.matchId,
      user_id: userId,
      entries: submission.entries,
    }, { onConflict: 'match_id,user_id' }).then(({ error }) => {
      if (error) console.error('[Supabase] Could not save match entries; the app will continue.', error);
    }).catch((error) => {
      console.error('[Supabase] Could not save match entries; the app will continue.', error);
    });
  }, [active, matchId, entries, authReady, userId]);

  return null;
}
