'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import styles from './SiteLoader.module.css';

const RevealContext = createContext(true);
export const useSiteRevealed = () => useContext(RevealContext);

// The intro is decoration, never a readiness gate for content or input.
export default function SiteLoader({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const dismiss = () => setVisible(false);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) dismiss();
    const timer = window.setTimeout(dismiss, 450);
    window.addEventListener('pointerdown', dismiss, { once: true });
    window.addEventListener('keydown', dismiss, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', dismiss);
      window.removeEventListener('keydown', dismiss);
    };
  }, []);
  return <RevealContext.Provider value={true}>
    {children}
    {visible && <div className={styles.loader} data-site-loader aria-hidden="true">
      <div className={styles.top}><span>COXVIN</span><span>SOFTWARE / AI / DIGITAL SYSTEMS</span></div>
      <div className={styles.center}>
        <div className={styles.logo}><div className={styles.fill} /></div>
        <div className={styles.caption}>Ideas into systems.</div>
      </div>
      <div className={styles.bottom}><span>Welcome to Coxvin</span></div>
    </div>}
    <noscript><style>{'[data-site-loader]{display:none!important}'}</style></noscript>
  </RevealContext.Provider>;
}
