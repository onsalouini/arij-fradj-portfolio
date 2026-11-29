(() => {
  const root = document.documentElement;
  const reduce = false; // toujours en mouvement
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  if (!hasGsap || reduce) root.classList.add('no-anim');

  /* ---------- split text helpers ---------- */
  $$('[data-chars]').forEach((el) => {
    el.innerHTML = [...el.textContent].map((c) => c === ' ' ? ' ' : `<span class="ch">${c}</span>`).join('');
  });
  $$('[data-words]').forEach((el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.append(' '); return; }
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('span'); i.textContent = t; w.append(i); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (hasGsap && !reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      const t = $(id); if (!t) return; e.preventDefault();
      lenis.scrollTo(t, { offset: id === '#top' ? 0 : -20 });
      history.replaceState(null, '', id);
    }));
  }

  /* ---------- intro (AF logo) ---------- */
  let introDone = false;
  const intro = $('[data-intro]');
  if (intro) {
    lenis && lenis.stop();
    scrollTo(0, 0);
    const pct = $('[data-intro-pct]');
    const t0 = 0, DUR = 2300;
    const count = (now) => {
      const p = Math.min(1, (now - t0) / DUR);
      pct.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (p < 1 && !introDone) requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
    const finish = () => {
      if (introDone) return;
      introDone = true;
      pct.textContent = '100';
      intro.classList.add('is-out');
      root.classList.remove('intro-on');
      lenis && lenis.start();
      dispatchEvent(new Event('intro:done'));
      setTimeout(() => intro.classList.add('is-gone'), 1300);
    };
    const timer = setTimeout(finish, Math.max(300, 2600 - performance.now()));
    intro.addEventListener('click', () => { clearTimeout(timer); finish(); });
  } else {
    introDone = true; root.classList.remove('intro-on');
  }

  /* ---------- progress bar + nav state ---------- */
  const bar = $('[data-progress]');
  const nav = $('[data-nav]');
  const darks = $$('.project--dark, .contact, .foot');
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    const probe = innerWidth <= 860 ? innerHeight - 40 : 40;
    const dark = darks.some((d) => { const r = d.getBoundingClientRect(); return r.top <= probe && r.bottom >= probe; });
    nav.classList.toggle('on-dark', dark);
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  /* ---------- active dock pill ---------- */
  const dock = $('[data-dock]'); const pill = $('[data-pill]');
  const links = $$('[data-link]', dock);
  const movePill = (a) => {
    if (!a) { pill.style.opacity = 0; links.forEach((l) => l.classList.remove('is-active')); return; }
    links.forEach((l) => l.classList.toggle('is-active', l === a));
    pill.style.opacity = 1; pill.style.width = a.offsetWidth + 'px';
    pill.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  const sections = links.map((a) => $(a.getAttribute('href')));
  const spy = () => {
    const y = innerHeight * 0.4; let cur = null;
    sections.forEach((s, i) => {
      if (!s) return;
      // projets spans from #projets to the end of the last project
      const end = s.id === 'projets' ? $('#p-more') : s;
      const top = s.getBoundingClientRect().top; const bot = end.getBoundingClientRect().bottom;
      if (top <= y && bot > y) cur = links[i];
    });
    movePill(cur);
  };
  addEventListener('scroll', spy, { passive: true }); addEventListener('resize', spy); spy();

  /* ---------- section spotlights ---------- */
  if (fine) $$('[data-light]').forEach((sec) => sec.addEventListener('pointermove', (e) => {
    const r = sec.getBoundingClientRect();
    sec.style.setProperty('--mx', `${e.clientX - r.left}px`); sec.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  /* ---------- hero spotlight ---------- */
  const spot = $('[data-spot]');
  if (fine) spot.addEventListener('pointermove', (e) => {
    const r = spot.getBoundingClientRect();
    spot.style.setProperty('--mx', `${e.clientX - r.left}px`); spot.style.setProperty('--my', `${e.clientY - r.top}px`);
  });

  /* ---------- magnetic buttons ---------- */
  if (fine && !reduce) $$('[data-magnetic]').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px,${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1)'; b.style.transform = ''; setTimeout(() => (b.style.transition = ''), 500); });
  });

  /* ---------- skill card glow ---------- */
  $$('.skill').forEach((c) => c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--x', `${e.clientX - r.left}px`); c.style.setProperty('--y', `${e.clientY - r.top}px`);
  }));

  /* ---------- rotating words ---------- */
  const rot = $('[data-rotator]');
  if (rot) {
    const items = $$('b', rot); let i = 0; items[0].classList.add('is-on');
    if (!reduce) setInterval(() => {
      items[i].classList.remove('is-on'); items[i].classList.add('is-out');
      const prev = items[i]; setTimeout(() => prev.classList.remove('is-out'), 600);
      i = (i + 1) % items.length; items[i].classList.add('is-on');
    }, 2600);
  }

  /* ---------- project index hover preview ---------- */
  const pv = $('[data-previewbox]'); const pvIn = pv && $('.preview__in', pv);
  const glyph = {
    fea: '<svg viewBox="0 0 100 60"><defs><radialGradient id="g1"><stop offset="0" stop-color="#E8432E"/><stop offset=".5" stop-color="#E7D85A"/><stop offset="1" stop-color="#2F6FB0"/></radialGradient></defs><rect x="5" y="15" width="90" height="30" rx="15" fill="url(#g1)"/><circle cx="20" cy="30" r="7" fill="#101317"/><circle cx="80" cy="30" r="7" fill="#101317"/></svg>',
    rfid: '<svg viewBox="0 0 100 60" fill="none" stroke="#F08A5D" stroke-width="2"><rect x="30" y="12" width="40" height="36" rx="4"/><path d="M42 30a8 8 0 0 1 16 0M37 30a13 13 0 0 1 26 0"/></svg>',
    ph: '<span>pH 7</span>', iot: '<svg viewBox="0 0 100 60" fill="none" stroke="#F08A5D" stroke-width="2"><circle cx="50" cy="40" r="4" fill="#F08A5D"/><path d="M38 28a17 17 0 0 1 24 0M30 20a28 28 0 0 1 40 0"/></svg>',
    robot: '<svg viewBox="0 0 100 60" fill="none" stroke="#F08A5D" stroke-width="2"><rect x="28" y="18" width="44" height="22" rx="5"/><circle cx="36" cy="44" r="6"/><circle cx="64" cy="44" r="6"/></svg>'
  };
  if (pv && fine) {
    let tx = 0, ty = 0, px = 0, py = 0, on = false;
    $$('[data-preview]').forEach((a) => {
      a.addEventListener('pointerenter', () => {
        const v = a.dataset.preview;
        if (glyph[v]) { pvIn.style.backgroundImage = 'none'; pvIn.innerHTML = glyph[v]; }
        else { pvIn.innerHTML = ''; pvIn.style.backgroundImage = `url(${v})`; }
        pv.classList.add('is-on'); on = true;
      });
      a.addEventListener('pointerleave', () => { pv.classList.remove('is-on'); on = false; });
    });
    addEventListener('pointermove', (e) => { tx = e.clientX + 24; ty = e.clientY - 110; });
    const loop = () => { px += (tx - px) * 0.14; py += (ty - py) * 0.14; pv.style.left = px + 'px'; pv.style.top = py + 'px'; requestAnimationFrame(loop); };
    loop();
  }

  /* ---------- compare slider ---------- */
  $$('[data-compare]').forEach((box) => {
    const input = $('[data-compare-input]', box);
    const set = (v) => box.style.setProperty('--pos', v + '%');
    input.addEventListener('input', () => { input.dataset.touched = 1; set(input.value); });
    if (!reduce) {
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return; io.disconnect();
        box.style.transition = '--pos .8s cubic-bezier(.16,1,.3,1)';
        [22, 78, 50].forEach((v, k) => setTimeout(() => { if (!input.dataset.touched) { set(v); input.value = v; } }, 500 + k * 850));
        setTimeout(() => (box.style.transition = ''), 3200);
      }, { threshold: 0.5 });
      io.observe(box);
    }
  });

  /* ---------- CAD viewer (auto cycles, pauses on interaction) ---------- */
  $$('[data-cad]').forEach((cad) => {
    const tabs = $$('[data-to]', cad); const views = $$('[data-view]', cad); const timer = $('[data-cad-timer]', cad);
    let idx = 0, auto = !reduce, t0 = performance.now(); const DUR = 3800;
    const show = (i) => {
      idx = i; const id = tabs[i].dataset.to;
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.to === id)));
      views.forEach((v) => v.classList.toggle('is-on', v.dataset.view === id));
      t0 = performance.now();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { auto = false; timer.style.transform = 'scaleX(0)'; show(i); });
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length; auto = false; tabs[n].focus(); show(n);
      });
    });
    let visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; t0 = performance.now(); }).observe(cad);
    cad.addEventListener('pointerenter', () => (cad.dataset.hover = 1));
    cad.addEventListener('pointerleave', () => { delete cad.dataset.hover; t0 = performance.now(); });
    const tick = (now) => {
      if (auto && visible && !cad.dataset.hover) {
        const p = (now - t0) / DUR; timer.style.transform = `scaleX(${Math.min(p, 1)})`;
        if (p >= 1) show((idx + 1) % tabs.length);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  /* ---------- plans fan: tap to open on touch ---------- */
  $$('[data-fan]').forEach((f) => f.addEventListener('click', () => f.classList.toggle('is-open')));

  /* ---------- FEA demo ---------- */
  const fea = $('[data-fea]');
  if (fea) {
    const hot = $('[data-fea-hot]', fea), arrow = $('[data-fea-arrow]', fea), label = $('[data-fea-label]', fea);
    const btns = $$('[data-dir]', fea);
    const dirs = [
      { a: 0, cx: 252, cy: 160, r: 72 },
      { a: -40, cx: 244, cy: 140, r: 64 },
      { a: -90, cx: 230, cy: 132, r: 58 },
    ];
    let d = 0, autoF = !reduce, timerF;
    const set = (i) => {
      d = i; const o = dirs[i];
      arrow.setAttribute('transform', `rotate(${o.a} 230 160)`); arrow.style.transform = '';
      hot.setAttribute('cx', o.cx); hot.setAttribute('cy', o.cy); hot.setAttribute('r', o.r);
      label.textContent = `Direction ${i + 1} / 3`;
      btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    };
    btns.forEach((b, k) => b.addEventListener('click', () => { autoF = false; clearInterval(timerF); set(k); }));
    if (autoF) timerF = setInterval(() => set((d + 1) % 3), 3200);
  }

  /* ---------- RFID live log ---------- */
  const tk = $('[data-tk]');
  if (tk) {
    const people = [['User A', '04:A3:1F:7C', 1], ['User B', '9B:22:E0:15', 1], ['Unknown badge', '7E:01:C4:9A', 0], ['User C', '3D:8F:62:B1', 1], ['User D', 'C0:5A:13:2E', 1]];
    let n = 0; const count = $('[data-tk-count]');
    const add = () => {
      const p = people[n % people.length]; const d = new Date(Date.UTC(2026, 0, 12, 8, 2 + n * 3));
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${p[0]}</td><td>${p[1]}</td><td>${d.toISOString().slice(11, 16)}</td><td><span class="st ${p[2] ? 'st--ok' : 'st--no'}">${p[2] ? 'Granted' : 'Denied'}</span></td>`;
      tk.prepend(tr); while (tk.children.length > 5) tk.lastChild.remove();
      n++; count.textContent = `${n} entr${n > 1 ? 'ies' : 'y'}`;
    };
    for (let k = 0; k < 3; k++) add();
    if (!reduce) {
      let vis = false; new IntersectionObserver(([e]) => (vis = e.isIntersecting)).observe(tk.closest('.tk'));
      setInterval(() => vis && add(), 2400);
    }
  }

  /* ---------- pH gauge ---------- */
  const g = $('[data-gauge]');
  if (g) {
    const needle = $('[data-needle]', g), val = $('[data-ph]', g);
    const vals = [7.0, 8.1, 7.6, 6.4, 8.3, 7.9]; let k = 0;
    const set = (v) => { needle.style.transform = `rotate(${(v / 14) * 180 - 90}deg)`; val.textContent = v.toFixed(1); };
    set(vals[0]);
    if (!reduce) { let vis = false; new IntersectionObserver(([e]) => (vis = e.isIntersecting)).observe(g); setInterval(() => { if (vis) set(vals[++k % vals.length]); }, 2200); }
  }

  /* ---------- autoplay video when visible ---------- */
  $$('video[data-autoplay]').forEach((v) => {
    if (reduce) return;
    new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.3 }).observe(v);
  });

  /* ---------- copy email ---------- */
  const toast = $('[data-toast]');
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); toast.textContent = 'Address copied'; }
    catch { toast.textContent = b.dataset.copy; }
    toast.classList.add('is-on'); setTimeout(() => toast.classList.remove('is-on'), 2200);
  }));

  /* ---------- counters ---------- */
  const runCount = (el) => {
    const end = parseFloat(el.dataset.count); const dec = +el.dataset.dec || 0; const dur = 1600; const t0 = performance.now();
    const f = (now) => { const p = Math.min(1, (now - t0) / dur); el.textContent = (end * (1 - Math.pow(1 - p, 3))).toFixed(dec); if (p < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };
  if (!reduce) {
    const cio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } }), { threshold: 0.6 });
    $$('[data-count]').forEach((el) => cio.observe(el));
  }

  /* ---------- year ---------- */
  const y = $('[data-year]'); if (y) y.textContent = new Date().getFullYear();

  /* ---------- CV overlay ---------- */
  const cv = $('[data-cv]');
  if (cv) {
    const sheet = $('[data-cv-sheet]', cv);
    $$('[data-cv-chars]', cv).forEach((el) => { el.innerHTML = [...el.textContent].map((c) => c === ' ' ? ' ' : `<span class="ch">${c}</span>`).join(''); });
    let opener = null, tlCv = null, busy = false;
    const animate = hasGsap && !reduce;

    const build = (from) => {
      const r = from.getBoundingClientRect();
      const s = sheet.getBoundingClientRect();
      const dx = r.left + r.width / 2 - (s.left + s.width / 2);
      const dy = r.top + r.height / 2 - (s.top + s.height / 2);
      const q = (sel) => $$(sel, cv);
      const t = gsap.timeline({ defaults: { ease: 'expo.out' }, paused: true });
      t.fromTo('.cv__backdrop', { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' }, 0)
        .fromTo('.cv__grid', { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, duration: 1.2 }, 0)
        .fromTo(sheet, { x: dx, y: dy, scale: 0.08, rotate: -6, opacity: 0, borderRadius: 400 },
          { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, borderRadius: 22, duration: 1.05, ease: 'expo.inOut' }, 0.05)
        .fromTo(sheet, { '--bar': 0 }, { '--bar': 1, duration: 0.01 }, 0.6)
        .fromTo('.cv__x', { scale: 0, rotate: -180 }, { scale: 1, rotate: 0, duration: 0.9, ease: 'back.out(2)' }, 0.75)
        .fromTo('.cv__ring', { strokeDashoffset: 359, rotate: -270 }, { strokeDashoffset: 0, rotate: -90, duration: 1.4 }, 0.7)
        .fromTo('.cv__photo img', { scale: 0.3, rotate: -25, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1.1, ease: 'elastic.out(1, .6)' }, 0.75)
        .fromTo('.cv__badge', { scale: 0, y: 10 }, { scale: 1, y: 0, duration: 0.7, ease: 'back.out(3)' }, 1.15)
        .fromTo(q('.cv__name .ch'), { yPercent: 115, rotate: 8 }, { yPercent: 0, rotate: 0, duration: 1, stagger: 0.035 }, 0.8)
        .fromTo(q('[data-cv-el]'), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.06 }, 0.95)
        .fromTo(q('[data-cv-row]'), { x: -28, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, stagger: 0.035 }, 1.05)
        .fromTo(q('[data-cv-chip]'), { scale: 0.4, y: 14, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.7, ease: 'back.out(2.4)', stagger: { each: 0.04, from: 'random' } }, 1.2);
      return t;
    };

    const trap = (e) => {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      const f = $$('a[href],button', sheet).filter((x) => x.offsetParent !== null);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };

    const open = (from) => {
      if (busy || !cv.hidden) return;
      opener = from; cv.hidden = false; root.classList.add('cv-open'); lenis && lenis.stop();
      sheet.scrollTop = 0;
      addEventListener('keydown', trap);
      if (animate) { busy = true; tlCv = build(from); tlCv.eventCallback('onComplete', () => (busy = false)); tlCv.play(0); }
      setTimeout(() => $('.cv__x', cv).focus({ preventScroll: true }), animate ? 700 : 0);
    };
    const close = () => {
      if (cv.hidden) return;
      removeEventListener('keydown', trap);
      const done = () => { cv.hidden = true; root.classList.remove('cv-open'); lenis && lenis.start(); busy = false; opener && opener.focus({ preventScroll: true }); };
      if (animate && tlCv) { busy = true; tlCv.eventCallback('onReverseComplete', done); tlCv.timeScale(2.2).reverse(); }
      else done();
    };

    $$('[data-cv-open]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); open(a); }));
    $$('[data-cv-close]', cv).forEach((b) => b.addEventListener('click', close));
  }

  if (!hasGsap || reduce) return;

  /* =========================================================
     GSAP choreography
     ========================================================= */
  gsap.registerPlugin(ScrollTrigger);
  const E = 'expo.out';

  // Hero entrance
  const tl = gsap.timeline({ defaults: { ease: E }, paused: !introDone });
  if (!introDone) addEventListener('intro:done', () => tl.play(), { once: true });
  tl.from('.hero__title .ch', { yPercent: 110, rotate: 6, duration: 1.2, stagger: 0.025 }, 0.1)
    .to('[data-h]', { opacity: 1, y: 0, duration: 1, stagger: 0.12 }, 0.35)
    .to('[data-h-media]', { opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 16px)', duration: 1.4 }, 0.25)
    .from('.frame--main img', { scale: 1.12, transformOrigin: '50% 0%', duration: 1.8 }, 0.25)
    .from('.dim', { scaleX: 0, duration: 1.2 }, 1.1)
    .from('.drawing', { opacity: 0, scale: 0.8, rotate: -40, duration: 1.6 }, 0.6)
    .from('.dock, .brand, .nav__cta', { y: -30, opacity: 0, duration: 1, stagger: 0.08 }, 0.5);

  // Hero parallax on scroll
  gsap.to('.hero__text', { yPercent: -12, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  $$('[data-float]').forEach((f) => gsap.to(f, { y: +f.dataset.float * 2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } }));

  // Headings word reveal
  $$('[data-words]').forEach((h) => {
    gsap.from($$('.w > span', h), { yPercent: 115, duration: 1.1, ease: E, stagger: 0.045, scrollTrigger: { trigger: h, start: 'top 85%' } });
  });

  // Generic rise
  ScrollTrigger.batch('[data-rise]', {
    start: 'top 88%',
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: E, stagger: 0.1, overwrite: true }),
  });

  // Image wipes
  $$('[data-wipe]').forEach((f) => {
    gsap.to(f, { clipPath: 'inset(0% 0 0 0 round 16px)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: f, start: 'top 90%' } });
  });
  $$('[data-speed]').forEach((img) => {
    gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // Big outline numbers drift
  $$('.phead__num:not(.phead__num--sm):not(.phead__num--xs)').forEach((n) => {
    gsap.fromTo(n, { yPercent: 20, xPercent: 6 }, { yPercent: -20, xPercent: -2, ease: 'none', scrollTrigger: { trigger: n.closest('.project'), start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // Plist rows slide in
  gsap.from('.plist li', { x: -40, opacity: 0, duration: 1, ease: E, stagger: 0.07, scrollTrigger: { trigger: '.plist', start: 'top 80%' } });

  // Horizontal gallery (desktop pin)
  const mm = gsap.matchMedia();
  mm.add('(min-width: 861px)', () => {
    const wrap = $('[data-hscroll]'); const track = $('[data-htrack]');
    const dist = () => track.scrollWidth - innerWidth;
    gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: wrap, start: 'top top+=40', end: () => '+=' + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 },
    });
    $$('figure', track).forEach((fig) => gsap.from(fig, { rotate: 3, y: 30, ease: 'none', scrollTrigger: { trigger: wrap, start: 'top top', end: () => '+=' + dist(), scrub: true } }));
  });

  // Fan opens when scrolled into view (desktop)
  mm.add('(min-width: 861px)', () => {
    ScrollTrigger.create({ trigger: '[data-fan]', start: 'top 65%', end: 'bottom 30%', toggleClass: { targets: '[data-fan]', className: 'is-open' } });
  });

  // Timeline rail + dots
  const tlEl = $('[data-timeline]');
  if (tlEl) {
    gsap.to('[data-rail]', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: tlEl, start: 'top 60%', end: 'bottom 60%', scrub: true } });
    $$('li', tlEl).forEach((li) => ScrollTrigger.create({ trigger: li, start: 'top 60%', onEnter: () => li.classList.add('is-lit'), onLeaveBack: () => li.classList.remove('is-lit') }));
    gsap.from($$('li', tlEl), { x: 30, opacity: 0, duration: 1, ease: E, stagger: 0.08, scrollTrigger: { trigger: tlEl, start: 'top 75%' } });
  }

  // Contact marquee speed follows scroll
  gsap.from('.contact__title', { scale: 0.94, transformOrigin: 'left bottom', ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 30%', scrub: true } });

  addEventListener('load', () => ScrollTrigger.refresh());
  // Safety: anything still hidden after 4s becomes visible
  setTimeout(() => $$('[data-rise]').forEach((el) => { if (getComputedStyle(el).opacity === '0' && el.getBoundingClientRect().top < innerHeight) gsap.to(el, { opacity: 1, y: 0, duration: 0.6 }); }), 4000);
})();
