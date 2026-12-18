'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Lightweight scroll reveal wrapper respecting prefers-reduced-motion. */
export function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`lr-reveal ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

/** 3D parallax card layer driven smoothly by scroll position (zero heavy 3D library). */
export function DepthParallax({
  children,
  className = '',
  speed = 0.06,
  tiltX = 0,
  tiltY = 0,
}: {
  children: ReactNode;
  className?: string;
  speed?: number;
  tiltX?: number;
  tiltY?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const mid = rect.top + rect.height / 2 - window.innerHeight / 2;
        const ty = Math.max(-36, Math.min(36, -mid * speed));
        const rx = tiltX + Math.max(-5, Math.min(5, mid * 0.008));
        const ry = tiltY;
        el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [speed, tiltX, tiltY]);

  return (
    <div ref={ref} className={`lr-card-3d ${className}`}>
      {children}
    </div>
  );
}
