/* ==========================================================================
   Regia generale: Lenis + GSAP/ScrollTrigger/SplitText.
   Intro, navigazione, reveal di testo, media, galleria orizzontale,
   tracklist con anteprima, sequencer, marquee, footer.
   ========================================================================== */
(() => {
  const { gsap, ScrollTrigger, SplitText, CustomEase } = window;
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 900px)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Curva firma del sito: partenza decisa, atterraggio lungo e morbido
  CustomEase.create('sig', '0.16, 1, 0.3, 1');
  gsap.defaults({ ease: 'sig', duration: 1.1 });

  /* ---------------- Logo SVG ovunque serva ---------------- */
  $$('[data-logo]').forEach((el, i) => {
    const kind = el.dataset.logo;
    el.innerHTML = window.NexoLogo.markup('l' + i, { animated: kind === 'intro', words: kind !== 'mark' });
  });

  /* ---------------- Grana ---------------- */
  (() => {
    const c = $('.grain'); const ctx = c.getContext('2d');
    const W = 384, H = 240; c.width = W; c.height = H;
    const frames = Array.from({ length: 5 }, () => {
      const img = ctx.createImageData(W, H);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
      return img;
    });
    let f = 0, last = 0;
    const loop = (now) => {
      if (now - last > 70) { ctx.putImageData(frames[f++ % frames.length], 0, 0); last = now; }
      if (!reduced) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  })();

  /* ---------------- Lenis ---------------- */
  let lenis = null;
  if (!reduced) {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollTo = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.8, easing: (x) => 1 - Math.pow(1 - x, 4) });
    else document.querySelector(target)?.scrollIntoView();
  };
  $$('[data-scroll-to]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); closeMenu(); scrollTo(a.dataset.scrollTo);
  }));

  /* ---------------- Link "roll": divide le lettere ---------------- */
  $$('.roll > span').forEach((span) => {
    const txt = span.textContent;
    span.setAttribute('aria-label', txt);
    span.innerHTML = [...txt].map((ch, i) => `<span class="ch" aria-hidden="true" style="--i:${i}" data-c="${ch === ' ' ? '&nbsp;' : ch}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  });

  /* ---------------- Bottoni elastici ---------------- */
  $$('[data-elastic]').forEach((b) => {
    const label = b.querySelector('span');
    b.addEventListener('pointerenter', () => {
      gsap.to(b, { '--wdth': 125, '--wght': 860, duration: 1.1, ease: 'elastic.out(1, 0.32)', overwrite: 'auto' });
    });
    b.addEventListener('pointerleave', () => {
      gsap.to(b, { '--wdth': 94, '--wght': 700, duration: 0.9, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' });
      gsap.to(label, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      gsap.to(label, { x: (e.clientX - r.left - r.width / 2) * 0.12, y: (e.clientY - r.top - r.height / 2) * 0.25, duration: 0.5, ease: 'power3.out' });
    });
    b.addEventListener('pointerdown', () => gsap.to(b, { scale: 0.95, duration: 0.15, ease: 'power2.out' }));
    b.addEventListener('pointerup', () => gsap.to(b, { scale: 1, duration: 0.9, ease: 'elastic.out(1.2, 0.35)' }));
  });

  /* ---------------- Menu ---------------- */
  const menu = $('.menu'); const menuBtn = $('.nav__menu');
  let menuOpen = false;
  const menuTl = gsap.timeline({ paused: true })
    .set(menu, { visibility: 'visible' })
    .to(menu, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'expo.inOut' })
    .from('.menu__list a span', { yPercent: 110, stagger: 0.05, duration: 0.9 }, '-=0.35')
    .from('.menu__foot a', { opacity: 0, y: 10, stagger: 0.04, duration: 0.6 }, '-=0.6');
  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false; menuBtn.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true');
    menuTl.timeScale(1.6).reverse();
    lenis?.start();
  }
  // su desktop il bottone Menu non c'è: il menu si apre solo da mobile
  menuBtn.addEventListener('click', () => {
    if (menuOpen) return closeMenu();
    menuOpen = true; menuBtn.setAttribute('aria-expanded', 'true'); menu.setAttribute('aria-hidden', 'false');
    menuTl.timeScale(1).play();
    lenis?.stop();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  /* ---------------- Intro ---------------- */
  const loader = $('.loader');
  const bar = $('.loader__bar span');
  const loaderLogo = $('.loader__logo');
  // il logo si compone: cerchi liquidi, clessidra, linea, scritta
  const logoReady = new Promise((res) => {
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      if (reduced) return res();
      window.__logoTl = window.NexoLogo.intro($('svg', loaderLogo)).eventCallback('onComplete', res);
    });
  });

  const progress = { v: 0 };
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  const heroReady = new Promise((res) => {
    if (window.__heroReady) res();
    window.addEventListener('hero:ready', res, { once: true });
    setTimeout(res, 8000); // non restare mai bloccati sull'intro
  });
  gsap.to(progress, { v: 0.7, duration: 1.6, ease: 'power2.out', onUpdate: () => gsap.set(bar, { scaleX: progress.v }) });
  Promise.all([fontsReady, heroReady, logoReady]).then(() => {
    gsap.to(progress, {
      v: 1, duration: 0.6, ease: 'power2.inOut', delay: 0.3,
      onUpdate: () => gsap.set(bar, { scaleX: progress.v }),
      onComplete: showEnter,
    });
  });

  function showEnter() {
    gsap.to('.loader__bar', { opacity: 0, duration: 0.5 });
    gsap.fromTo('.loader__enter .btn-elastic', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 1.1 });
    gsap.to('.loader__hint', { opacity: 1, delay: 0.4, duration: 1 });
    $('[data-enter="audio"]').focus({ preventScroll: true });
  }

  $$('[data-enter]').forEach((b) => b.addEventListener('click', () => enterSite(b.dataset.enter === 'audio')));

  function enterSite(withAudio) {
    if (document.body.classList.contains('entered')) return;
    document.body.classList.add('entered');
    if (withAudio) { window.Sound.init(); window.Sound.start(); }

    // il logo dell'intro vola al suo posto nella navigazione
    const from = loaderLogo.getBoundingClientRect();
    const to = $('.nav__logo').getBoundingClientRect();
    gsap.set('.nav__logo', { opacity: 0 });

    const tl = gsap.timeline({
      onComplete: () => {
        loader.remove();
        document.body.classList.remove('is-loading');
        lenis?.start();
        ScrollTrigger.refresh();
      },
    });
    tl.to('.loader__enter .btn-elastic, .loader__hint', { autoAlpha: 0, y: -12, stagger: 0.05, duration: 0.5, ease: 'power2.in' })
      .to('.loader__bar', { opacity: 0, duration: 0.3 }, 0)
      .add(() => { window.__siteEntered = true; window.dispatchEvent(new Event('site:enter')); }, 0.2)
      .to(loader, { backgroundColor: 'rgba(15,16,19,0)', duration: 1.2, ease: 'power2.inOut' }, 0.2)
      .to(loaderLogo, {
        x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width,
        transformOrigin: '0 0', duration: 1.4, ease: 'expo.inOut',
      }, 0.25)
      .set('.nav__logo', { opacity: 1 })
      .set(loaderLogo, { opacity: 0 })
      .add(heroUiIn, '-=0.5');
  }

  function heroUiIn() {
    const tl = gsap.timeline({ delay: 0.6 });
    tl.from('.nav__links a, .nav__cta, .nav__menu', { yPercent: -120, opacity: 0, stagger: 0.06, duration: 1.2 })
      .from('.nav__credits p', { opacity: 0, y: -10, stagger: 0.07, duration: 1 }, '-=1')
      .from('.hero__side span', { yPercent: 110, duration: 1 }, '-=0.6')
      .from('[data-hero-ui]', { opacity: 0, y: 14, stagger: 0.1, duration: 1 }, '-=0.6')
      .fromTo('.hero__stairs', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.8, ease: 'expo.out', clearProps: 'clipPath' }, 0.1)
      .to('.player', { opacity: 1, y: 0, duration: 1.2, ease: 'elastic.out(1, 0.6)' }, '-=0.8');
  }

  /* ---------------- Hero allo scroll (come in Ascension: niente pin) ---------------- */
  const vh = () => window.innerHeight;
  // wordmark ed etichette escono mentre l'hero scorre via; l'avanzamento va alla scena 3D
  gsap.timeline({
    scrollTrigger: {
      trigger: '#hero', start: 'top top', end: () => '+=' + vh(), scrub: true,
      onUpdate: (self) => { window.__heroProgress = self.progress; window.dispatchEvent(new CustomEvent('hero:progress', { detail: self.progress })); },
    },
  })
    .to('.hero__side--l', { x: -60, opacity: 0, ease: 'none', duration: 0.5 }, 0)
    .to('.hero__side--r', { x: 60, opacity: 0, ease: 'none', duration: 0.5 }, 0)
    .to('[data-hero-ui]', { opacity: 0, y: 20, ease: 'none', duration: 0.3 }, 0)
    .to('#gl', { opacity: 0, ease: 'power1.in', duration: 0.4 }, 0.6)
    .to('.hero__fallback', { scale: 1.6, opacity: 0, ease: 'none', duration: 1 }, 0);
  // foto delle scale: scende più lenta della pagina (0,23 px per px, fino a 309 px su 900) e sfuma
  // tra 0,39 e 1,29 schermi di scroll, gli stessi valori misurati su Ascension
  if (!reduced) {
    gsap.fromTo('.hero__stairs', { y: 0 }, {
      y: () => vh() * 0.343, ease: 'none',
      scrollTrigger: { trigger: '#hero', start: 'top top', end: () => '+=' + vh() * 1.52, scrub: true, invalidateOnRefresh: true },
    });
    gsap.fromTo('.hero__stairs', { opacity: 1 }, {
      opacity: 0, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: '#hero', start: () => 'top top-=' + vh() * 0.39, end: () => '+=' + vh() * 0.9, scrub: true, invalidateOnRefresh: true },
    });
  }
  // fermare il rendering 3D quando l'hero non si vede più
  ScrollTrigger.create({
    trigger: '#hero', start: 'top top', end: 'bottom top',
    onLeave: () => window.dispatchEvent(new CustomEvent('hero:visible', { detail: false })),
    onEnterBack: () => window.dispatchEvent(new CustomEvent('hero:visible', { detail: true })),
  });
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => $('.nav').classList.toggle('is-scrolled', self.scroll() > 80),
  });

  /* ---------------- Media ---------------- */
  window.Stage.init();
  $$('[data-media]').forEach((fig) => {
    const inner = fig.querySelector('.media__inner');
    if (reduced || fig.closest('.biz')) return;
    gsap.fromTo(fig, { clipPath: 'inset(100% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.out',
      scrollTrigger: { trigger: fig, start: 'top 88%' },
    });
    gsap.fromTo(inner, { yPercent: -8, scale: 1.15 }, {
      yPercent: 8, scale: 1, ease: 'none',
      scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  /* ---------------- Manifesto: foto piccola al centro con la scritta ---------------- */
  if (!reduced) {
    // la foto resta piccola al centro: solo un leggero parallasse interno
    gsap.fromTo('.manifesto__photo img', { yPercent: -6 }, {
      yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: true },
    });
    gsap.from('.manifesto__photo', { opacity: 0, y: 60, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.manifesto', start: 'top 75%' } });
    // la scritta sale riga per riga
    gsap.from('.manifesto__title span', { yPercent: 120, opacity: 0, stagger: 0.14, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.manifesto', start: 'top 55%' } });
  }

  /* ---------------- Testi: si aspetta il font per dividere bene le righe ---------------- */
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    // righe che salgono da una maschera
    $$('[data-reveal="lines"]').forEach((el) => {
      if (reduced) return;
      SplitText.create(el, {
        type: 'lines', mask: 'lines', linesClass: 'line', autoSplit: true,
        onSplit(self) {
          self.masks.forEach((m) => m.classList.add('line-mask'));
          return gsap.from(self.lines, {
            yPercent: 110, rotate: 2.5, transformOrigin: '0 0', stagger: 0.09, duration: 1.3,
            scrollTrigger: { trigger: el, start: 'top 86%' },
          });
        },
      });
    });

    // parole che si accendono mentre scorri
    $$('[data-scrub="words"]').forEach((el) => {
      const split = SplitText.create(el, { type: 'words', wordsClass: 'w' });
      gsap.fromTo(split.words, { color: '#2e2f33' }, {
        color: '#f1f1f3', stagger: 0.12, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: true },
      });
    });

    // titolo gigante della galleria e del footer
    gsap.from('.foot__big span', {
      yPercent: 100, duration: 1.6, ease: 'expo.out',
      scrollTrigger: { trigger: '.foot__big', start: 'top 92%' },
    });

    ScrollTrigger.refresh();
  });

  /* ---------------- Private: righe con foto che segue il cursore ---------------- */
  const float = $('.svc__float'); const floatImg = $('img', float);
  const fx = gsap.quickTo(float, 'x', { duration: 0.6, ease: 'power3' });
  const fy = gsap.quickTo(float, 'y', { duration: 0.6, ease: 'power3' });
  const frot = gsap.quickTo(float, 'rotate', { duration: 0.8, ease: 'power3' });
  let lastX = 0;
  $$('.row').forEach((row, k) => {
    gsap.from(row, { opacity: 0, y: 50, duration: 1.2, delay: k * 0.08, scrollTrigger: { trigger: '.svc__rows', start: 'top 85%' } });
    const name = $('.row__name', row);
    row.addEventListener('pointerenter', () => {
      floatImg.src = row.dataset.img;
      gsap.to(float, { opacity: 1, scale: 1, duration: 0.6, ease: 'expo.out' });
      gsap.to(name, { '--wdth': 118, duration: 1, ease: 'elastic.out(1, 0.35)' });
      window.Sound.preview(row.dataset.preset);
    });
    row.addEventListener('pointerleave', () => {
      gsap.to(float, { opacity: 0, scale: 0.6, duration: 0.5, ease: 'power3.out' });
      gsap.to(name, { '--wdth': 94, duration: 0.8, ease: 'elastic.out(1, 0.45)' });
    });
    row.addEventListener('pointermove', (e) => {
      const w = float.offsetWidth, h = float.offsetHeight;
      fx(e.clientX - w / 2); fy(e.clientY - h / 2);
      frot(gsap.utils.clamp(-12, 12, (e.clientX - lastX) * 0.6)); lastX = e.clientX;
    });
  });

  /* ---------------- Mini player ---------------- */
  const player = $('.player');
  player.addEventListener('click', () => (window.Sound.playing ? window.Sound.stop() : window.Sound.start()));
  window.addEventListener('sound:state', (e) => {
    const on = e.detail.playing;
    player.classList.toggle('is-playing', on);
    player.setAttribute('aria-pressed', on);
    player.querySelector('use').setAttribute('href', on ? '#i-pause' : '#i-play');
    const sp = $('.seq__play');
    sp.setAttribute('aria-pressed', on);
    sp.querySelector('span').textContent = on ? 'Ferma' : 'Suona';
  });
  window.addEventListener('seq:load', (e) => {
    const title = $('.player__title');
    gsap.timeline()
      .to(title, { yPercent: -100, opacity: 0, duration: 0.25, ease: 'power2.in' })
      .add(() => { title.textContent = e.detail.title; })
      .fromTo(title, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6 });
  });

  /* ---------------- Business: scorrimento orizzontale ---------------- */
  const track = $('.biz__track');
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  const hTween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: '.biz', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true },
  });
  gsap.from('.biz__title span', { yPercent: 100, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.biz', start: 'top 70%' } });
  $$('.tier').forEach((tier) => {
    const photo = $('.tier__photo', tier); const inner = $('.media__inner', photo);
    const st = { containerAnimation: hTween, trigger: tier, scrub: true };
    gsap.fromTo(photo, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { ...st, start: 'left 100%', end: 'left 45%' } });
    gsap.fromTo(inner, { xPercent: -12, scale: 1.25 }, { xPercent: 12, scale: 1, ease: 'none', scrollTrigger: { ...st, start: 'left right', end: 'right left' } });
    gsap.from($$('.tier__body > *', tier), { x: 80, opacity: 0, stagger: 0.08, ease: 'none', scrollTrigger: { ...st, start: 'left 85%', end: 'left 35%' } });
    gsap.from($$('.tier__meter i.on', tier), { scaleX: 0, transformOrigin: 'left', stagger: 0.1, ease: 'none', scrollTrigger: { ...st, start: 'left 70%', end: 'left 40%' } });
  });

  /* ---------------- Sequencer ---------------- */
  const S = window.Sound;
  const grid = $('.seq__grid');
  const cells = {};
  S.rows.forEach((row) => {
    const r = document.createElement('div'); r.className = 'seq__row'; r.setAttribute('role', 'row');
    r.innerHTML = `<span class="seq__row-name" role="rowheader">${row.name}</span>`;
    cells[row.id] = [];
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('button');
      b.className = 'step'; b.dataset.row = row.id; b.dataset.i = i;
      b.setAttribute('role', 'gridcell');
      b.setAttribute('aria-label', `${row.name}, passo ${i + 1}`);
      b.addEventListener('click', () => {
        S.init();
        const on = S.toggle(row.id, i);
        paint();
        gsap.fromTo(b, { scale: on ? 0.7 : 1.1 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1.2, 0.4)' });
        if (on && !S.playing) {
          const t = S.ctx.currentTime + 0.01;
          if (row.id === 'kick') S.kick(t); else if (row.id === 'snare') S.snare(t); else if (row.id === 'hat') S.hat(t);
          else if (row.id === 'bass') S.bass(t, 33, 0.2); else S.bell(t, 69 + (S.melody[i] || 0));
        }
      });
      r.appendChild(b); cells[row.id].push(b);
    }
    grid.appendChild(r);
  });
  function paint() {
    S.rows.forEach((row) => cells[row.id].forEach((b, i) => {
      b.classList.toggle('is-on', S.pattern[row.id][i]);
      b.setAttribute('aria-pressed', S.pattern[row.id][i]);
    }));
  }
  paint();

  let head = -1;
  window.addEventListener('seq:step', (e) => {
    const i = e.detail.step;
    S.rows.forEach((row) => {
      if (head >= 0) cells[row.id][head].classList.remove('is-head');
      cells[row.id][i].classList.add('is-head');
    });
    head = i;
  });
  window.addEventListener('sound:state', (e) => {
    if (!e.detail.playing && head >= 0) { S.rows.forEach((row) => cells[row.id][head].classList.remove('is-head')); head = -1; }
  });

  const bpmIn = $('.seq__bpm input'); const bpmOut = $('.seq__bpm output');
  bpmIn.addEventListener('input', () => { S.setBpm(+bpmIn.value); bpmOut.textContent = bpmIn.value; });
  window.addEventListener('seq:load', (e) => {
    bpmIn.value = e.detail.bpm; bpmOut.textContent = e.detail.bpm;
    $$('[data-preset]').forEach((b) => b.classList.toggle('is-on', b.dataset.preset === e.detail.id));
    paint();
    gsap.fromTo('.step.is-on', { scale: 0.4 }, { scale: 1, duration: 0.8, stagger: { each: 0.006, from: 'start' }, ease: 'elastic.out(1, 0.5)' });
  });
  $('.seq__play').addEventListener('click', () => (S.playing ? S.stop() : S.start()));
  $$('[data-preset]').forEach((b) => b.addEventListener('click', () => { S.load(b.dataset.preset); S.start(); }));
  $('[data-seq="clear"]').addEventListener('click', () => { S.clear(); paint(); });
  $('[data-seq="random"]').addEventListener('click', () => {
    S.randomize(); paint();
    gsap.fromTo('.step.is-on', { scale: 0.3 }, { scale: 1, duration: 0.8, stagger: { each: 0.008, from: 'random' }, ease: 'elastic.out(1, 0.5)' });
  });

  // entrata della griglia: i passi arrivano a onda
  gsap.from('.step', {
    opacity: 0, scale: 0.5, duration: 0.9, ease: 'back.out(2)',
    stagger: { grid: [5, 16], from: 'start', amount: 0.9, axis: null },
    scrollTrigger: { trigger: '.seq__grid', start: 'top 80%' },
  });
  gsap.from('.seq__controls > *', {
    opacity: 0, y: 24, stagger: 0.08, duration: 1,
    scrollTrigger: { trigger: '.seq__panel', start: 'top 80%' },
  });

  // Oscilloscopio di sfondo
  (() => {
    const c = $('.seq__scope'); const ctx = c.getContext('2d');
    let vis = false, data = null;
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) requestAnimationFrame(draw); }).observe(c);
    const size = () => { c.width = c.clientWidth; c.height = c.clientHeight; };
    size(); window.addEventListener('resize', size);
    function draw(now) {
      if (!vis) return;
      requestAnimationFrame(draw);
      const w = c.width, h = c.height;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(201,203,255,0.55)';
      ctx.beginPath();
      if (S.analyser && S.playing) {
        if (!data) data = new Uint8Array(S.analyser.fftSize);
        S.analyser.getByteTimeDomainData(data);
        for (let i = 0; i < data.length; i += 2) {
          const x = (i / data.length) * w; const y = h * 0.62 + ((data[i] - 128) / 128) * h * 0.28;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
      } else {
        const t = now / 1000;
        for (let x = 0; x <= w; x += 6) {
          const y = h * 0.62 + Math.sin(x * 0.008 + t * 1.4) * 10 * Math.sin(x * 0.002 + t * 0.4);
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
      }
      ctx.stroke();
    }
  })();

  /* ---------------- Marquee guidato dalla velocità di scroll ---------------- */
  (() => {
    const row = $('.marquee__row');
    row.innerHTML += row.innerHTML; // due copie per il giro continuo
    let x = 0, dir = -1, skew = 0;
    const half = () => row.scrollWidth / 2;
    gsap.ticker.add((time, dt) => {
      const v = lenis ? lenis.velocity : 0;
      if (Math.abs(v) > 0.5) dir = v > 0 ? -1 : 1;
      x += dir * (0.06 + Math.min(Math.abs(v) * 0.02, 1.2)) * dt;
      const h = half();
      if (x <= -h) x += h; if (x > 0) x -= h;
      skew += ((reduced ? 0 : gsap.utils.clamp(-10, 10, -v * 0.6)) - skew) * 0.1;
      gsap.set(row, { x, skewX: skew });
    });
  })();

  /* ---------------- Academy ---------------- */
  if (!reduced) {
    gsap.timeline({ scrollTrigger: { trigger: '.acad__hero', start: 'top bottom', end: 'bottom top', scrub: true } })
      .fromTo('.acad__title span', { xPercent: (i) => [-40, 40, -40][i] }, { xPercent: (i) => [20, -20, 20][i], ease: 'none' }, 0);
    gsap.from('.acad__title span', { yPercent: 100, opacity: 0, stagger: 0.12, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.acad__hero', start: 'top 60%' } });
  }
  $$('.acad__list li').forEach((li) => {
    gsap.from(li, { opacity: 0, y: 40, duration: 1.1, scrollTrigger: { trigger: li, start: 'top 92%' } });
  });
  gsap.from('.jobs__cols dd', { opacity: 0, x: 30, stagger: 0.04, duration: 0.9, scrollTrigger: { trigger: '.jobs__cols', start: 'top 80%' } });

  /* ---------------- Contatti ---------------- */
  gsap.from('.contact__title span', { yPercent: 105, stagger: 0.1, duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: '.contact__title', start: 'top 85%' } });
  gsap.from('.form > *, .contact__info > *', { opacity: 0, y: 30, stagger: 0.06, duration: 1, scrollTrigger: { trigger: '.contact__body', start: 'top 80%' } });
  // Il sito è statico: la richiesta parte dall'app di posta con il testo già pronto
  const form = $('.form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    $$('[required]', form).forEach((f) => {
      const bad = !f.value.trim() || (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value));
      f.closest('.field').classList.toggle('is-invalid', bad);
      if (bad) ok = false;
    });
    const msg = $('.form__msg');
    if (!ok) {
      msg.textContent = 'Controlla i campi evidenziati: nome, cognome, email e descrizione servono per risponderti.';
      gsap.fromTo(form, { x: -8 }, { x: 0, duration: 0.6, ease: 'elastic.out(1.2, 0.3)' });
      return;
    }
    const d = Object.fromEntries(new FormData(form));
    const body = `Nome: ${d.nome} ${d.cognome}\nEmail: ${d.email}\nTelefono: ${d.telefono || '-'}\nTipo di evento: ${d.tipo}\n\n${d.messaggio}`;
    window.location.href = `mailto:informazioni@nexoeventsemedia.com?subject=${encodeURIComponent('Richiesta ' + d.tipo + ' dal sito')}&body=${encodeURIComponent(body)}`;
    msg.textContent = 'Richiesta pronta nella tua app di posta: premi invia e ti ricontattiamo a breve.';
  });

  // Etichette e intro della sezione: piccola salita
  $$('.label').forEach((l) => {
    if (l.closest('.nav, .loader, .menu, .player')) return;
    gsap.from(l, { opacity: 0, y: 16, duration: 1, scrollTrigger: { trigger: l, start: 'top 90%' } });
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
