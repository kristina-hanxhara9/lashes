'use client';

import { useEffect } from 'react';

// Adds the class "in" to any element with class "reveal" once it scrolls into view,
// which starts its entrance animation. Watches for elements added later too.
export default function Reveal() {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }, { threshold: 0.35 });
    const scan = () => document.querySelectorAll('.reveal:not(.in):not([data-watched])').forEach((el) => { el.dataset.watched = '1'; io.observe(el); });
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
  return null;
}
