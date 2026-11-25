'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import type { CarouselEngine } from '../canvas/liquid-carousel/engine';
import { useNearViewport } from '@/lib/use-near-viewport';
import styles from './WorkSection.module.css';

interface ProjectItem {
  id: string;
  index: string;
  title: string;
  description: string;
  poster: string;
  videoSrc?: string;
  href: string;
  result?: {
    value: string;
    label: string;
  };
}

const PROJECTS: ProjectItem[] = [
  ...[
    ['neo-brutalist-acid', 'Neo-brutalist Acid'],
    ['kpop-carousel', 'K-pop Carousel'],
    ['neumorphism', 'Neumorphism'],
    ['bauhaus-primaries', 'Bauhaus Primaries'],
    ['warm-stationery', 'Warm Stationery'],
  ].map(([slug, title], index) => ({
    id: String(index + 1).padStart(2, '0'),
    index: 'Design concept',
    title,
    description: 'An independent website design concept from the Coxvin preview collection.',
    poster: `/images/optimized/project-previews/${slug}.webp`,
    href: `/project-demos/index.html?preview=/${slug}`,
  })),
  {
    id: '06',
    index: 'Live project',
    title: 'Gulf Fiber',
    description:
      "Industrial corporate platform and digital infrastructure engineered for Pakistan's premier polyester staple fibre manufacturer.",
    poster: '/images/optimized/project-previews/gulf-fiber.webp',
    href: 'https://www.gulffiber.co/',
    videoSrc: '/videos/work/gulf-fiber-preview.mp4',
    result: {
      value: '15,000 T',
      label: 'Annual Production Capacity',
    },
  },
  {
    id: '07',
    index: 'Live project',
    title: 'Flozen AI',
    description:
      'Autonomous agent platform orchestrating vector indexing, continuous data pipelines, and deterministic tool use.',
    poster: '/images/optimized/project-previews/flozen-ai.webp',
    href: 'https://flozenai.co/',
  },
];


const carouselProjects = PROJECTS.map((p) => ({ brand: p.title, description: p.description, image: { src: p.poster } }));

export default function WorkSection() {
  const { ref: sectionRef, nearby } = useNearViewport<HTMLDivElement>();
  const mount = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const engine = useRef<CarouselEngine | null>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [fallback, setFallback] = useState(false);
  const [ready, setReady] = useState(false);
  const [entryDone, setEntryDone] = useState(false);
  const [touchView, setTouchView] = useState<boolean | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const project = PROJECTS[active];

  useEffect(() => {
    const media = matchMedia('(max-width: 700px), (pointer: coarse)');
    const update = () => setTouchView(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const host = mount.current;
    if (!host || !nearby || touchView !== false) return;
    let cancelled = false;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const settings = { current: {
      panelHeight: 450, panelAspect: 16 / 9, gap: 12, glide: .075, wheelSensitivity: 1, snap: true,
      snapDistance: 60, snapDelay: 120, speedShrink: 60, lensShape: 'circle',
      lensRotation: 65, lensWidth: .565, lensHeight: 1, lensX: .5, lensY: .5,
      dispersion: 11, zoom: 0, blur: 0, glow: 4.2, blueRing: 6, blueColor: '#009dff',
      shimmer: !motion.matches, rimWave: .6, entryAnimation: !motion.matches,
      focusScale: motion.matches ? 1 : 1.18, background: '#ffffff', pixelRatio: 1.5,
    }};
    const updateMotion = () => {
      settings.current.shimmer = !motion.matches;
      settings.current.glide = motion.matches ? 1 : .075;
      settings.current.speedShrink = motion.matches ? 100000 : 60;
      settings.current.focusScale = motion.matches ? 1 : 1.18;
    };
    updateMotion();
    const lost = (event: Event) => { event.preventDefault(); setFallback(true); };
    void import('../canvas/liquid-carousel/engine').then(({ createCarousel }) => {
      if (cancelled) return;
      engine.current = createCarousel(host, {
        projects: carouselProjects, propsRef: settings,
        cursorElement: matchMedia('(hover: hover)').matches ? cursor.current : null,
        staticMode: false,
        onActiveChange: (index) => { activeRef.current = index; setActive(index); },
        onFocusChange: (focused) => { if (focused) window.location.assign(PROJECTS[activeRef.current].href); },
        onEntryDone: setEntryDone,
        onReady: () => setReady(true),
      });
      host.querySelector('canvas')?.addEventListener('webglcontextlost', lost);
    }).catch((error: unknown) => {
      if (cancelled) return;
      console.error('Selected Work carousel initialization failed', error);
      setFallback(true);
    });
    motion.addEventListener('change', updateMotion);
    return () => {
      cancelled = true;
      motion.removeEventListener('change', updateMotion);
      host.querySelector('canvas')?.removeEventListener('webglcontextlost', lost);
      engine.current?.destroy();
      engine.current = null;
    };
  }, [nearby, touchView]);

  const navigate = (direction: number) => {
    if (touchView || fallback || !engine.current) {
      const next = (active + direction + PROJECTS.length) % PROJECTS.length;
      activeRef.current = next;
      setActive(next);
    } else engine.current?.navigate(direction);
  };

  return (
    <section id="work" data-preload-state={touchView || ready || fallback ? 'ready' : 'loading'} data-theme-section="light" className={styles.section} aria-labelledby="selected-work-title">
      <div ref={sectionRef} className={styles.inner}>
        <div className={styles.heading}>
          <h2 id="selected-work-title">Selected Work</h2>
          <span className={styles.count}>{String(active + 1).padStart(2, '0')} / {String(PROJECTS.length).padStart(2, '0')}</span>
        </div>
        <div className={styles.stage} data-touch-view={touchView} aria-label="Selected Work carousel" aria-busy={!touchView && nearby && !fallback && (!ready || !entryDone)} tabIndex={0}
          onTouchStart={(event) => { const point = event.touches[0]; touchStart.current = { x: point.clientX, y: point.clientY }; }}
          onTouchCancel={() => { touchStart.current = null; }}
          onTouchEnd={(event) => {
            const start = touchStart.current;
            touchStart.current = null;
            if (!touchView || !start) return;
            const point = event.changedTouches[0];
            const dx = point.clientX - start.x;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(point.clientY - start.y) * 1.5) {
              event.preventDefault();
              navigate(dx < 0 ? 1 : -1);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') { event.preventDefault(); navigate(1); }
            if (event.key === 'ArrowLeft') { event.preventDefault(); navigate(-1); }
            if (event.key === 'Enter' && event.target === event.currentTarget) window.location.assign(project.href);
          }}>
          <div ref={mount} className={styles.canvas} aria-hidden="true" />
          {(touchView || fallback || !ready) && <a className={styles.fallback} href={project.href} aria-label={`Visit ${project.title}`}>
            <Image src={project.poster} alt={project.title} width={1200} height={800} sizes="(max-width: 700px) calc(100vw - 40px), 80vw" />
          </a>}
          <div ref={cursor} className={styles.cursor} aria-hidden="true">View</div>
        </div>
        <div className={styles.details} aria-live="polite">
          <div><p className={styles.index}>{project.index}</p><h3>{project.title}</h3></div>
          <div><p className={styles.description}>{project.description}</p>
            {project.result && <p className={styles.result}><strong>{project.result.value}</strong>{project.result.label}</p>}
          </div>
          <div className={styles.controls}>
            <button type="button" disabled={!touchView && !fallback && !entryDone} onClick={() => navigate(-1)} aria-label="Previous story" title="Previous story">←</button>
            <a href={project.href} aria-label={`Preview ${project.title}`}>Preview ↗</a>
            <button type="button" disabled={!touchView && !fallback && !entryDone} onClick={() => navigate(1)} aria-label="Next story" title="Next story">→</button>
          </div>
        </div>
        <noscript><ul>{PROJECTS.map(item => <li key={item.id} className="py-2"><a href={item.href} className="underline">{item.title}</a> - {item.index}</li>)}</ul></noscript>
      </div>
    </section>
  );
}
