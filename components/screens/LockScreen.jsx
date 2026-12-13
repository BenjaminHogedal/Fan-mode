'use client';

import localFont from 'next/font/local';
import { Camera, Flashlight, CloudSun } from 'lucide-react';
import Image from 'next/image';
import { useFanModus, useFanModusClock } from '@/context/FanModusContext';
import { formatTime } from '@/lib/fanmodus';
import FigmaScreen from '@/components/ui/FigmaScreen';
import styles from './LockScreen.module.css';

const digital = localFont({ src: '../../public/fonts/kickoff-digital-numbers.woff2', weight: '400', variable: '--font-lock-digital', display: 'swap' });

function dateLabel(kickoff, today) {
  const parsed = kickoff ? new Date(kickoff) : null;
  const date = parsed && Number.isFinite(parsed.getTime()) ? parsed : today;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date);
}

export default function LockScreen({ kickoff, onUnlock }) {
  const { session } = useFanModus();
  const { now, seconds, entries } = useFanModusClock();
  const actualNow = now - (session.demoTimeOffsetMs ?? 0);
  const currentDate = new Date(Math.max(0, actualNow));
  const currentTime = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(currentDate);

  return <FigmaScreen nodeId="fanmodus-lockscreen-demo" label="Simulated iPhone lock screen">
    <section className={`${styles.screen} ${digital.variable}`}>
      <div className={styles.wallpaper} aria-hidden="true"/>
      <div className={styles.island} aria-hidden="true"><span/></div>
      <p className={styles.dateLine}>
        <span>{dateLabel(kickoff, currentDate)}</span>
        <span className={styles.globe} aria-hidden="true">◎</span>
        <span>Dortmund · 8°C</span>
      </p>
      <div className={styles.clock} role="timer" aria-label={`Current time ${currentTime}`}>
        {currentTime.replace(/\s?(AM|PM)$/i, '')}
      </div>
      <div className={styles.weather} aria-label="Weather in Dortmund, 8 degrees Celsius">
        <CloudSun size={24} strokeWidth={2.2} aria-hidden="true"/>
        <span>8°C</span>
        <small>Dortmund</small>
      </div>

      <button className={styles.widget} type="button" onClick={() => onUnlock({ now, entries })} aria-label={`Unlock FanModus. ${formatTime(seconds)} phone-free time and ${entries} entries.`}>
        <div className={styles.brand}>
          <Image className={styles.brandIcon} src="/images/intro/vodafone.png" alt="" width={16} height={16}/>
          <span>Fan<span>Modus</span></span>
          <small><i/> Active</small>
        </div>
        <div className={styles.widgetStats}>
          <span className={styles.widgetLabel}>PHONE-FREE TIME</span>
          <strong className={styles.timer}>{formatTime(seconds)}</strong>
        </div>
      </button>

      <div className={styles.shortcuts} aria-hidden="true">
        <span><Flashlight size={26} fill="currentColor" strokeWidth={1.5}/></span>
        <span><Camera size={27} fill="currentColor" strokeWidth={1.5}/></span>
      </div>
      <div className={styles.homeIndicator} aria-hidden="true"/>
    </section>
  </FigmaScreen>;
}
