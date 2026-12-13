'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { FigmaSvg } from '@/components/ui/FigmaScreen';
import styles from './WelcomeBackModal.module.css';

function formatAwayTime(milliseconds) {
  const totalSeconds = Math.floor(Math.max(0, milliseconds) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export default function WelcomeBackModal({ entriesEarned, timeAwayMs, onClose }) {
  const reducedMotion = useReducedMotion();
  const backButton = useRef(null);

  useEffect(() => {
    backButton.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return <motion.div
    className={styles.backdrop}
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: reducedMotion ? 0 : .18 }}
    onClick={onClose}
  >
    <motion.section
      className={styles.card}
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-back-title"
      initial={{ opacity: 0, y: reducedMotion ? 0 : '100%' }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reducedMotion ? 0 : '100%' }}
      transition={{ duration: reducedMotion ? 0 : .34, ease: [.2, .8, .2, 1] }}
      onClick={(event) => event.stopPropagation()}
    >
      <button className={styles.close} type="button" onClick={onClose} aria-label="Close welcome back message"><FigmaSvg src="/images/result/close.svg"/></button>
      <div className={styles.ticketArt} aria-hidden="true">
        <div className={styles.rays}><FigmaSvg src="/images/result/rays.svg"/></div>
        <Image src="/images/result/ticket.png" alt="" fill sizes="138px"/>
      </div>
      <h1 id="welcome-back-title">WELCOME BACK!</h1>
      {entriesEarned > 0 ? <>
        <strong className={styles.earned}>+{entriesEarned}</strong>
        <h2>ENTRIES EARNED</h2>
        <p className={styles.since}>Since you last checked</p>
      </> : <p className={styles.timeAway}>You were phone-free for <strong>{formatAwayTime(timeAwayMs)}</strong></p>}
      <button ref={backButton} className={styles.backToMatch} type="button" onClick={onClose}>Back to the match</button>
    </motion.section>
  </motion.div>;
}
