'use client';
import Image from 'next/image';
import localFont from 'next/font/local';
import { motion } from 'motion/react';
import FigmaScreen, { FigmaLayer, FigmaSvg, FigmaWordmark } from '@/components/ui/FigmaScreen';
import { howDesign as design, onboardingAssets as assets } from '@/lib/onboarding-design';
import styles from './Onboarding.module.css';

const stepNumber = localFont({ src: '../../public/fonts/kalam-bold.ttf', weight: '700', variable: '--font-step-number', display: 'swap' });

export default function HowItWorks({ onContinue }) {
  return <FigmaScreen nodeId="1047:1109" label="How FanModus works">
    <FigmaLayer layer={design.photo} className={styles.stadium}><Image src={assets.stadium} alt="" fill sizes="556px" priority/></FigmaLayer>
    <FigmaWordmark/>
    <FigmaLayer layer={design.title} as="h1" className={styles.howTitle}>How it<br/>works</FigmaLayer>
    <FigmaLayer layer={design.underline} className={styles.decoration}><FigmaSvg src={assets.underline}/></FigmaLayer>
    <ol className={styles.steps}>{design.steps.map(step => <li key={step.number}>
      <FigmaLayer layer={step.circle} className={styles.decoration}><FigmaSvg src={assets.circle}/></FigmaLayer>
      <FigmaLayer layer={step.digit} as="span" className={`${styles.digit} ${stepNumber.variable}`} aria-hidden="true">{step.number}</FigmaLayer>
      {step.strips.map(([asset, layer]) => <FigmaLayer key={asset} layer={layer} className={styles.decoration}><FigmaSvg src={assets[asset]}/></FigmaLayer>)}
      <FigmaLayer layer={step.title} as="h2" className={styles.stepTitle}>{step.lines.map((line, i) => <span key={line}>{i > 0 && <br/>}{line}</span>)}</FigmaLayer>
      <FigmaLayer layer={step.description} as="p" className={styles.stepDescription}>{step.text}</FigmaLayer>
    </li>)}</ol>
    <FigmaLayer layer={design.paper} className={styles.paperWrap}><motion.button type="button" className={styles.paperButton} aria-label="Continue to prizes" whileTap={{ scale: .98 }} onClick={onContinue}><span className={styles.paperTexture} aria-hidden="true"/><span>Continue</span><FigmaSvg src={assets.nextArrow}/></motion.button></FigmaLayer>
  </FigmaScreen>;
}
