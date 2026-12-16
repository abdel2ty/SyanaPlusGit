'use client';
import { useEffect } from 'react';
// Scroll reveal: elements marked data-rv fade up once, in reading order, the first time they enter the viewport.
export function useReveal(deps: any[]) {
  useEffect(() => {
    if (document.querySelector('.intro:not(.leave)')) return;
    const pending = () => Array.from(document.querySelectorAll<HTMLElement>('[data-rv]:not(.in)'));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      const all = () => pending().forEach(e => e.classList.add('in')); all();
      const mo = new MutationObserver(all); mo.observe(document.body, { childList: true, subtree: true }); return () => mo.disconnect();
    }
    const io = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || b.boundingClientRect.left - a.boundingClientRect.left)
        .forEach((e, i) => { const t = e.target as HTMLElement; t.style.animationDelay = Math.min(i, 6) * 70 + 'ms'; t.classList.add('in'); io.unobserve(t); });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    // A card can appear later (picking another device in the queue brings its fault card): watch for those too,
    // otherwise it stays invisible and looks as if it never loaded.
    const watch = () => pending().forEach(e => io.observe(e)); watch();
    const mo = new MutationObserver(watch); mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); io.disconnect(); };
  }, deps);
}
