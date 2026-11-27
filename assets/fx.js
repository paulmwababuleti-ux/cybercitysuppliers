// CCS site motion helpers: odometer, story carousel, zoom lightbox, scroll triggers, help drawer.
(function () {
  const CCS = (window.CCS = window.CCS || {});
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Odometer: rolls each digit of "K16,800" into place
  CCS.odometer = (el, value) => {
    const txt = CCS.K(value);
    el.innerHTML = '';
    el.setAttribute('aria-label', txt);
    const cols = [];
    [...txt].forEach((ch) => {
      if (!/\d/.test(ch)) { const s = document.createElement('span'); s.className = 'od-ch'; s.textContent = ch; el.appendChild(s); return; }
      const col = document.createElement('span'); col.className = 'od-col'; col.setAttribute('aria-hidden', 'true');
      const strip = document.createElement('span'); strip.className = 'od-strip';
      strip.innerHTML = Array.from({ length: 20 }, (_, i) => `<span>${i % 10}</span>`).join('') + `<span>${ch}</span>`;
      col.appendChild(strip); el.appendChild(col); cols.push(strip);
    });
    if (reduce()) { cols.forEach((s) => { s.style.transition = 'none'; s.style.transform = 'translateY(-20em)'; }); return; }
    void el.offsetWidth;
    cols.forEach((s, i) => { s.style.transitionDuration = 1.1 + i * 0.18 + 's'; s.style.transform = 'translateY(-20em)'; });
    setTimeout(() => { el.textContent = txt; }, (1.1 + cols.length * 0.18) * 1000 + 150);
  };

  // ---- Zoom lightbox (pinch-zoom works natively on the image)
  CCS.zoom = (src, alt, onClose) => {
    const z = document.createElement('div'); z.className = 'zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'Screen, enlarged');
    z.innerHTML = `<button class="zoom-x" aria-label="Close">✕</button><div class="zoom-in"><img src="${src}" alt="${alt || ''}"></div><p class="zoom-tip">Pinch to zoom · tap outside to close</p>`;
    const close = () => { z.remove(); document.removeEventListener('keydown', key); onClose && onClose(); };
    const key = (e) => { if (e.key === 'Escape') close(); };
    z.addEventListener('click', (e) => { if (e.target === z || e.target.closest('.zoom-x')) close(); });
    document.addEventListener('keydown', key);
    document.body.appendChild(z); z.querySelector('.zoom-x').focus();
  };

  // ---- Story carousel (WhatsApp-status style). items: [{img, tag, h, p}]
  CCS.stories = (root, items, ms = 4000) => {
    if (root._stop) root._stop();
    root.classList.add('story');
    root.innerHTML = `<div class="sb">${items.map(() => '<span><i></i></span>').join('')}</div>
      <div class="sv">${items.map((it, i) => `<figure class="sf${i ? '' : ' on'}"><div class="phone"><img src="/assets/img/p/${it.img}.webp" alt="${it.tag} in CCS POS" loading="lazy" draggable="false"></div>
        <figcaption><span class="tag">${it.tag}</span><h3>${it.h}</h3><p>${it.p}</p></figcaption></figure>`).join('')}</div>
      ${items.length > 1 ? '<button class="sn sp" aria-label="Previous">‹</button><button class="sn sx" aria-label="Next">›</button>' : ''}`;
    const bars = [...root.querySelectorAll('.sb i')], figs = [...root.querySelectorAll('.sf')];
    let idx = 0, t0 = 0, elapsed = 0, paused = false, raf = 0, visible = false;
    const show = (n) => {
      idx = (n + items.length) % items.length; elapsed = 0; t0 = performance.now();
      figs.forEach((f, i) => f.classList.toggle('on', i === idx));
      bars.forEach((b, i) => { b.style.width = i < idx ? '100%' : '0%'; });
    };
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (paused || !visible) { t0 = t - elapsed; return; }
      elapsed = t - t0; const k = Math.min(1, elapsed / ms);
      bars[idx].style.width = k * 100 + '%';
      if (k >= 1 && items.length > 1) show(idx + 1);
    };
    if (!reduce()) raf = requestAnimationFrame(loop); else bars.forEach((b) => (b.style.width = '100%'));
    const io = new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting; }), { threshold: 0.4 }); io.observe(root);
    // hold = pause, tap = open zoom, swipe = next/previous
    let downAt = 0, x0 = 0;
    const view = root.querySelector('.sv');
    view.addEventListener('pointerdown', (e) => { downAt = performance.now(); x0 = e.clientX; paused = true; root.classList.add('held'); });
    const up = (e) => {
      if (!downAt) return; const held = performance.now() - downAt, dx = e.clientX - x0; downAt = 0; root.classList.remove('held');
      if (Math.abs(dx) > 40) { show(idx + (dx < 0 ? 1 : -1)); paused = false; return; }
      if (held < 300) { const im = figs[idx].querySelector('img'); CCS.zoom(im.src, im.alt, () => { paused = false; }); } else paused = false;
    };
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', () => { downAt = 0; paused = false; root.classList.remove('held'); });
    root.querySelector('.sp')?.addEventListener('click', () => show(idx - 1));
    root.querySelector('.sx')?.addEventListener('click', () => show(idx + 1));
    show(0);
    root._stop = () => { cancelAnimationFrame(raf); io.disconnect(); };
  };

  // ---- Elements with .when-seen get .seen once scrolled into view
  CCS.whenSeen = () => {
    const els = document.querySelectorAll('.when-seen:not(.seen)');
    if (!('IntersectionObserver' in window) || reduce()) { els.forEach((e) => e.classList.add('seen')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: 0.35 });
    els.forEach((e) => io.observe(e));
  };

  // ---- Help drawer
  CCS.helpDrawer = () => {
    const pill = document.getElementById('helpPill'), dr = document.getElementById('helpDrawer');
    if (!pill || !dr) return;
    const open = () => { dr.hidden = false; requestAnimationFrame(() => dr.classList.add('open')); document.body.style.overflow = 'hidden'; dr.querySelector('.dr-x').focus(); };
    const close = () => { dr.classList.remove('open'); document.body.style.overflow = ''; setTimeout(() => { dr.hidden = true; }, 350); pill.focus(); };
    pill.addEventListener('click', open);
    dr.addEventListener('click', (e) => { if (e.target === dr || e.target.closest('.dr-x')) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dr.hidden) close(); });
  };
})();
