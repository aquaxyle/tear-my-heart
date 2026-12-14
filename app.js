(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Slow one-way opacity reveal (never hides or bounces back)
  const fadeElements = document.querySelectorAll('[data-fade]');

  if (reducedMotion || !('IntersectionObserver' in window)) {
    fadeElements.forEach((el) => el.classList.add('is-shown'));
  } else {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-shown');
          obs.unobserve(entry.target);
        });
      },
      {
        root: null,
        rootMargin: '0px 0px -6% 0px',
        threshold: 0.06,
      }
    );

    fadeElements.forEach((el) => observer.observe(el));
  }

  // 2. Smooth horizontal parallax drift + reading line (zero vertical bounce)
  const horizonFill = document.querySelector('[data-horizon]');
  const driftTargets = Array.from(document.querySelectorAll('[data-drift-x]')).map((el) => ({
    el,
    maxShift: parseFloat(el.dataset.driftX || '0'),
    currentX: 0,
  }));

  if (reducedMotion) return;

  let targetY = window.scrollY;
  let smoothY = window.scrollY;
  let frameId = null;

  function tick() {
    targetY = window.scrollY;
    smoothY += (targetY - smoothY) * 0.075;

    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (horizonFill && maxScroll > 0) {
      const progress = Math.min(Math.max(smoothY / maxScroll, 0), 1);
      horizonFill.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    const viewMid = smoothY + window.innerHeight * 0.5;
    const viewSpan = Math.max(window.innerHeight * 0.85, 1);

    for (let i = 0; i < driftTargets.length; i += 1) {
      const item = driftTargets[i];
      const rect = item.el.getBoundingClientRect();
      const elMid = rect.top + smoothY + rect.height * 0.5;

      // Normalized position (-1 near top/bottom edge, 0 near center)
      const norm = Math.max(Math.min((elMid - viewMid) / viewSpan, 1), -1);
      const goalX = -norm * item.maxShift;

      item.currentX += (goalX - item.currentX) * 0.1;
      item.el.style.transform = `translate3d(${item.currentX.toFixed(2)}px, 0, 0)`;
    }

    const stillMoving =
      Math.abs(targetY - smoothY) > 0.15 ||
      driftTargets.some((item) => Math.abs(item.currentX) > 0.08);

    if (stillMoving) {
      frameId = requestAnimationFrame(tick);
    } else {
      frameId = null;
    }
  }

  function scheduleTick() {
    if (!frameId) {
      frameId = requestAnimationFrame(tick);
    }
  }

  window.addEventListener('scroll', scheduleTick, { passive: true });
  window.addEventListener('resize', scheduleTick, { passive: true });
  frameId = requestAnimationFrame(tick);
})();