'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useNearViewport } from '@/lib/use-near-viewport';
import { services as SERVICES } from '@/lib/content';
import styles from './ServicesSection.module.css';

const IntegrationCardDemo = dynamic(() => import('@/components/ui/integration-card'));
const DigitalMarquee = dynamic(() => import('@/components/ui/digital-marquee'));
const BusinessSystemsGrid = dynamic(() => import('@/components/ui/business-systems-grid'));
const BrandDirectionCarousel = dynamic(() => import('@/components/ui/brand-direction-carousel'));
const CloudInfrastructure = dynamic(() => import('@/components/ui/service-operations').then(module => module.CloudInfrastructure));
const SystemPerformance = dynamic(() => import('@/components/ui/service-operations').then(module => module.SystemPerformance));

export default function ServiceTabs() {
  const { ref, nearby } = useNearViewport<HTMLDivElement>();
  const [active, setActive] = useState(0);
  const [touchView, setTouchView] = useState<boolean | null>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastPointerSelection = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const media = matchMedia('(max-width: 700px), (pointer: coarse)');
    const update = () => setTouchView(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === 'ArrowDown') next = (index + 1) % SERVICES.length;
    else if (event.key === 'ArrowUp') next = (index - 1 + SERVICES.length) % SERVICES.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = SERVICES.length - 1;
    else return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus({ preventScroll: true });
  };

  return (
    <div ref={ref} className={styles.tabsCard}>
      <div className={styles.tabList} role="tablist" aria-label="Services" aria-orientation="vertical">
        {SERVICES.map((service, index) => (
          <button key={service.id} ref={(node) => { tabs.current[index] = node; }}
            type="button" role="tab" id={`service-tab-${service.id}`}
            aria-label={service.title} aria-selected={active === index}
            aria-controls="service-preview" tabIndex={active === index ? 0 : -1}
            className={styles.tab} onClick={() => setActive(index)}
            onPointerMove={(event) => {
              if (event.pointerType !== 'mouse' || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
              const previous = lastPointerSelection.current;
              // Expanding tabs can move under a stationary pointer. Only real movement selects.
              if (previous && Math.hypot(event.clientX - previous.x, event.clientY - previous.y) < 4) return;
              lastPointerSelection.current = { x: event.clientX, y: event.clientY };
              setActive(index);
            }}
            onKeyDown={(event) => onKeyDown(event, index)}>
            <span className={styles.tabHeading}><span className={styles.number} aria-hidden="true">{service.id}</span><span>{service.title}</span></span>
            <span className={styles.description} aria-hidden={active !== index}>
              <span>{service.description}</span>
            </span>
          </button>
        ))}
      </div>
      <div id="service-preview" role="tabpanel" aria-labelledby={`service-tab-${SERVICES[active].id}`}
        tabIndex={0} className={styles.visual} data-service={SERVICES[active].id}>
        <div className={styles.previewLayer} hidden={active !== 1}>{active === 1 && <BrandDirectionCarousel />}</div>
        <div className={styles.previewLayer} hidden={active !== 3}>{active === 3 && <IntegrationCardDemo />}</div>
        <div className={styles.previewLayer} hidden={active !== 4}>{active === 4 && <CloudInfrastructure />}</div>
        <div className={styles.previewLayer} hidden={active !== 5}>{active === 5 && <SystemPerformance />}</div>
        {nearby && touchView === false && <DigitalMarquee active={SERVICES[active].id === '01'} />}
        {touchView && active === 0 && <ul className={styles.mobileGallery} aria-label="Interface designs" tabIndex={0}>
          {[0, 5, 10, 13, 20, 25].map(index => <li key={index}>
            <Image src={`/images/optimized/digital-marquee/${index}.webp`} alt={`Interface design ${index + 1}`} width={970} height={700} sizes="(max-width: 700px) 80vw, 420px" />
          </li>)}
        </ul>}
        <div className={styles.previewLayer} hidden={active !== 2}>{active === 2 && <BusinessSystemsGrid active />}</div>
      </div>
    </div>
  );
}
