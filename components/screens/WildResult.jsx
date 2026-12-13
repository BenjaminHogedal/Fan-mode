'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { useFanModus, useFanModusClock } from '@/context/FanModusContext';
import { useSound } from '@/context/SoundContext';
import { formatTime } from '@/lib/fanmodus';
import FigmaScreen, { FigmaSvg } from '@/components/ui/FigmaScreen';
import styles from './WildResult.module.css';

const confetti = Array.from({ length: 36 }, (_, index) => {
  const side = index < 18 ? 1 : -1;
  const seed = index * 37;
  return {
    side,
    startY: `${36 + (seed % 44)}%`,
    drift: `${side * (75 + (seed % 150))}px`,
    rise: `${-(90 + ((seed * 3) % 160))}px`,
    duration: `${1.6 + ((seed % 10) / 10)}s`,
    delay: `${(seed % 7) * 0.025}s`,
    width: `${6 + (seed % 7)}px`,
    height: `${8 + ((seed * 2) % 10)}px`,
    color: ['#FDE100', '#000000', '#F2EFE5'][index % 3],
    rotation: `${side * (360 + (seed % 300))}deg`,
  };
});

const scarves = Array.from({ length: 10 }, (_, index) => index);
const smoke = Array.from({ length: 5 }, (_, index) => index);
const stickerConfetti = Array.from({ length: 14 }, (_, index) => {
  const angle = (Math.PI * 2 * index) / 14;
  return {
    x: `${Math.cos(angle) * (36 + (index % 3) * 8)}px`,
    y: `${Math.sin(angle) * (30 + (index % 4) * 7)}px`,
    color: ['#FDE100', '#000000', '#F2EFE5'][index % 3],
  };
});
const rain = Array.from({ length: 22 }, (_, index) => {
  const seed = index * 29;
  return {
    left: `${(seed * 7) % 100}%`,
    top: `${-40 - (seed % 520)}px`,
    duration: `${3.2 + ((seed % 12) / 10)}s`,
    delay: `${-((seed % 30) / 10)}s`,
    width: `${5 + (seed % 6)}px`,
    height: `${8 + ((seed * 3) % 9)}px`,
    color: ['#FDE100', '#000000', '#F2EFE5'][index % 3],
  };
});

export default function WildResult({ onReturn, animateOnPlay = false }) {
  const { dispatch } = useFanModus();
  const { entries, seconds } = useFanModusClock();
  const sound = useSound();
  const prefersReducedMotion = useReducedMotion();
  // The explicit demo button is an opt-in to the full reveal, including when
  // the browser normally asks the app to reduce motion.
  const reducedMotion = Boolean(prefersReducedMotion) && !animateOnPlay;
  const [displayedEntries, setDisplayedEntries] = useState(0);
  const [pulse, setPulse] = useState(0);
  const [landed, setLanded] = useState(false);
  const [stampLanded, setStampLanded] = useState(false);
  const [stickerBurst, setStickerBurst] = useState(0);
  const raysRef = useRef(null);
  const hasLanded = Boolean(reducedMotion) || landed;
  const showStampBurst = Boolean(reducedMotion) || stampLanded;
  const visibleEntries = reducedMotion ? entries : displayedEntries;

  useEffect(() => {
    if (reducedMotion) return undefined;

    let frame = 0;
    let timer = 0;
    let startedAt = 0;
    let previousTens = 0;
    const duration = 1500;
    setDisplayedEntries(0);
    setPulse(0);
    setLanded(false);

    const tick = (now) => {
      if (!startedAt) startedAt = now;
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      const nextValue = Math.round(entries * eased);
      const nextTens = Math.floor(nextValue / 10);
      setDisplayedEntries(nextValue);
      if (nextTens > previousTens) setPulse((value) => value + nextTens - previousTens);
      previousTens = nextTens;

      if (progress < 1) {
        frame = window.requestAnimationFrame(tick);
        return;
      }

      setDisplayedEntries(entries);
      setLanded(true);
      sound.restorePreference();
      if (!sound.getMuted()) void sound.play('crowd', { restart: true });
      try {
        navigator.vibrate?.([60, 40, 120]);
      } catch { /* Haptics are optional and browser controlled. */ }
    };

    timer = window.setTimeout(() => {
      frame = window.requestAnimationFrame(tick);
    }, 300);

    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [entries, reducedMotion, sound]);

  useEffect(() => {
    if (!animateOnPlay || !raysRef.current?.animate) return undefined;
    const spin = raysRef.current.animate(
      [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
      { duration: 8000, iterations: Infinity, easing: 'linear' },
    );
    return () => spin.cancel();
  }, [animateOnPlay]);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const timer = window.setTimeout(() => setStampLanded(true), 1000);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  useEffect(() => {
    if (!stampLanded || reducedMotion) return undefined;
    const timer = window.setInterval(() => setStickerBurst((value) => value + 1), 800);
    return () => window.clearInterval(timer);
  }, [reducedMotion, stampLanded]);

  return <FigmaScreen nodeId="wild-result-c-plus" label="Wild match result demo">
    <div className={styles.scene} data-landed={hasLanded} data-stamp-landed={Boolean(reducedMotion) || stampLanded} data-reduced={Boolean(reducedMotion)} data-motion-opt-in={animateOnPlay ? 'true' : undefined}>
      <div className={styles.background}>
        <Image src="/images/result/background.webp" alt="" fill sizes="(max-width: 430px) 100vw, 430px" priority/>
      </div>
      <div className={styles.shade} aria-hidden="true"/>

      <div ref={raysRef} className={styles.rays} aria-hidden="true"><FigmaSvg src="/images/result/rays.svg"/></div>
      <div className={styles.ticketBlack} aria-hidden="true"/>
      <div className={styles.ticketMotion}>
        <div className={styles.ticket} data-landed={hasLanded} aria-hidden="true"><Image src="/images/result/ticket.png" alt="" fill sizes="230px"/></div>
      </div>

      <div className={styles.ticker} aria-label="Phone-free · 90 minutes · Pure football">
        <div className={styles.tickerTrack} aria-hidden="true">
          <span>PHONE-FREE · 90 MINUTES · PURE FOOTBALL · </span>
          <span>PHONE-FREE · 90 MINUTES · PURE FOOTBALL · </span>
        </div>
      </div>

      <button className={styles.close} type="button" onClick={onReturn} aria-label="Return to the standard result">
        <FigmaSvg src="/images/result/close.svg"/>
      </button>

      <p className={styles.collected}>YOU HAVE COLLECTED</p>
      <div className={styles.brushTop} aria-hidden="true"><FigmaSvg src="/images/result/brush-top.svg"/></div>
      <div className={styles.brushNumber} aria-hidden="true"><FigmaSvg src="/images/result/brush-number.svg"/></div>
      <div className={styles.numberWrap} key={pulse > 0 ? pulse : 'idle'} data-landed={hasLanded} data-pulse={pulse}>
        <strong className={styles.entries} aria-label={`${entries} entries`}>{visibleEntries.toLocaleString('en-US')}</strong>
      </div>
      <div className={styles.brushBottom} aria-hidden="true"><FigmaSvg src="/images/result/brush-bottom.svg"/></div>
      <p className={styles.entriesLabel}>entries!</p>
      <div className={styles.awesomeMotion}>
        <div className={styles.paper} aria-hidden="true"><Image src="/images/result/paper.webp" alt="" fill sizes="328px"/></div>
        <p className={styles.awesome}><span>YOU ARE AWESOME!</span></p>
        {stickerBurst > 0 && <div key={stickerBurst} className={styles.stickerConfetti} aria-hidden="true">
          {stickerConfetti.map((piece, index) => <i key={index} style={{ '--burst-x': piece.x, '--burst-y': piece.y, '--piece-color': piece.color }}/>) }
        </div>}
      </div>

      <div className={styles.scarves} aria-hidden="true">
        {scarves.map((scarf) => <span key={scarf} style={{ '--scarf-delay': `${scarf * -0.07}s` }}/>) }
      </div>

      {hasLanded && !reducedMotion && <>
        <div className={styles.flash} aria-hidden="true"/>
        <div className={styles.confetti} aria-hidden="true">
          {confetti.map((piece, index) => <i key={index} data-side={piece.side} style={{
            '--start-y': piece.startY,
            '--drift-x': piece.drift,
            '--rise-y': piece.rise,
            '--fall-duration': piece.duration,
            '--piece-delay': piece.delay,
            '--piece-width': piece.width,
            '--piece-height': piece.height,
            '--piece-color': piece.color,
            '--piece-rotation': piece.rotation,
          }}/>) }
        </div>
        <div className={styles.confettiRain} aria-hidden="true">
          {rain.map((piece, index) => <i key={`rain-${index}`} style={{
            '--rain-left': piece.left,
            '--rain-top': piece.top,
            '--fall-duration': piece.duration,
            '--piece-delay': piece.delay,
            '--piece-width': piece.width,
            '--piece-height': piece.height,
            '--piece-color': piece.color,
          }}/>) }
        </div>
        <div className={styles.smoke} aria-hidden="true">
          {smoke.map((puff) => <i key={puff} style={{ '--smoke-left': `${3 + puff * 22}%`, '--smoke-delay': `${puff * 0.06}s` }}/>) }
        </div>
      </>}
      {showStampBurst && !reducedMotion && <div className={`${styles.confetti} ${styles.stampBurst}`} aria-hidden="true">
        {confetti.slice(0, 22).map((piece, index) => <i key={index} data-side={piece.side} style={{
          '--start-y': piece.startY,
          '--drift-x': piece.drift,
          '--rise-y': piece.rise,
          '--fall-duration': piece.duration,
          '--piece-delay': piece.delay,
          '--piece-width': piece.width,
          '--piece-height': piece.height,
          '--piece-color': piece.color,
          '--piece-rotation': piece.rotation,
        }}/>) }
      </div>}

      <div className={styles.time}><span>Phone-free time</span><strong>{formatTime(seconds)}</strong></div>
      <button className={styles.cta} type="button" onClick={() => dispatch({ type: 'NAVIGATE', screen: 'thanks' })}>
        <span>View your match ticket</span><FigmaSvg src="/images/result/arrow.svg"/>
      </button>
    </div>
  </FigmaScreen>;
}
