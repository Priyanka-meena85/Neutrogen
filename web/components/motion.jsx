'use client';

import { useEffect } from 'react';
import { useLocation } from '@/components/router-compat';
import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import Lenis from 'lenis';

/**
 * Momentum ("buttery") wheel/trackpad scrolling via Lenis.
 * Off for the admin workspace, for reduced-motion users, and inside fixed overlays
 * (drawers/modals keep their own native scrolling). Touch devices stay native.
 */
export function SmoothScroll() {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const enabled = !reduce && !pathname.startsWith('/admin');

  useEffect(() => {
    if (!enabled) return undefined;
    const lenis = new Lenis({
      lerp: 0.09,
      wheelMultiplier: 0.95,
      prevent: (node) => Boolean(node.closest?.('.fixed, [data-lenis-prevent], textarea, select')),
    });
    let raf;
    const loop = (time) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, [enabled]);

  return null;
}

/** Thin gold reading-progress line under the very top edge. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="bg-gold-gradient pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left"
    />
  );
}

/** Fade-and-rise a block once as it enters the viewport. */
export function Reveal({ children, delay = 0, y = 28, className = '' }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
