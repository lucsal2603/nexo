/* ==========================================================================
   Regia generale: Lenis + GSAP/ScrollTrigger/SplitText.
   Caricamento (la console diventa il logo), navigazione, hero come in
   Ascension, reveal di testo, foto, Business in orizzontale, marquee,
   Academy, contatti.
   ========================================================================== */
(() => {
  const { gsap, ScrollTrigger, SplitText, CustomEase } = window;
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const touch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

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
    el.innerHTML = kind === 'scena' ? window.NexoLogo.scenaMarkup() : window.NexoLogo.markup('l' + i);
  });

  /* ---------------- Cursore: freccia che punta dove vai, come in Google Maps ---------------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const cur = $('.cursore'), freccia = $('svg', cur);
    document.documentElement.classList.add('cursore-on');
    const mx = gsap.quickTo(cur, 'x', { duration: reduced ? 0 : 0.18, ease: 'power3' });
    const my = gsap.quickTo(cur, 'y', { duration: reduced ? 0 : 0.18, ease: 'power3' });
    const RIPOSO = -28; // da fermo è inclinata come un cursore normale
    let px = 0, py = 0, angolo = RIPOSO, meta = RIPOSO, fermo = 0, scala = 1, scalaMeta = 1;
    window.addEventListener('pointermove', (e) => {
      const dx = e.clientX - px, dy = e.clientY - py;
      px = e.clientX; py = e.clientY;
      mx(px); my(py);
      cur.classList.add('is-visibile');
      // si gira verso la direzione del movimento, solo se il movimento è deciso
      if (dx * dx + dy * dy > 9) { meta = Math.atan2(dy, dx) * 180 / Math.PI + 90; fermo = 0; }
      const t = e.target.closest && e.target.closest('a, button, label, .disco, [data-media], input, textarea');
      const campo = t && (t.matches('input, textarea') || t.closest('.field'));
      cur.classList.toggle('is-link', !!t && !campo);
      cur.style.visibility = campo ? 'hidden' : '';
      scalaMeta = t && !campo ? 1.45 : 1;
    }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-visibile'));
    window.addEventListener('pointerdown', () => { scala = 0.75; });
    gsap.ticker.add((time, dt) => {
      fermo += dt;
      if (fermo > 260) meta = RIPOSO; // dopo un attimo da fermo torna in posizione normale
      // rotazione sempre per la via più breve
      let d = ((meta - angolo + 540) % 360) - 180;
      angolo += d * (reduced ? 1 : Math.min(1, 0.22 * dt / 16.7));
      scala += (scalaMeta - scala) * 0.2;
      freccia.style.transform = `rotate(${angolo.toFixed(2)}deg) scale(${scala.toFixed(3)})`;
    });
  }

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
      if (!reduced && !touch) requestAnimationFrame(loop);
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
    e.preventDefault();
    const daMenu = menuOpen;
    closeMenu();
    if (daMenu) setTimeout(() => scrollTo(a.dataset.scrollTo), 380); else scrollTo(a.dataset.scrollTo);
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

  /* ---------------- Menu a tendina (telefono) ---------------- */
  const menu = $('.menu'); const menuBtn = $('.nav__menu');
  let menuOpen = false;
  const menuTl = gsap.timeline({ paused: true })
    .set(menu, { visibility: 'visible' })
    .to(menu, { clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'expo.inOut' })
    .from('.menu__voce span', { yPercent: 110, stagger: 0.05, duration: 0.8 }, '-=0.35')
    .from('.menu__freccia', { opacity: 0, x: -12, stagger: 0.05, duration: 0.6 }, '<0.1')
    .from('.menu__foot > *', { opacity: 0, y: 16, stagger: 0.06, duration: 0.7 }, '-=0.6');
  // evidenzia la sezione in cui ti trovi
  const segnaQui = () => {
    let qui = null;
    $$('.menu__list a').forEach((a) => {
      const t = document.querySelector(a.getAttribute('href'));
      if (t && t.getBoundingClientRect().top < window.innerHeight * 0.4) qui = a;
    });
    $$('.menu__list a').forEach((a) => a.classList.toggle('is-qui', a === qui));
  };
  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'Apri il menu');
    menu.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('menu-bloccato');
    $('.nav').classList.remove('menu-aperto');
    menuTl.timeScale(1.7).reverse();
    lenis?.start();
  }
  menuBtn.addEventListener('click', () => {
    if (menuOpen) return closeMenu();
    menuOpen = true;
    segnaQui();
    menuBtn.setAttribute('aria-expanded', 'true'); menuBtn.setAttribute('aria-label', 'Chiudi il menu');
    menu.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('menu-bloccato');
    $('.nav').classList.add('menu-aperto');
    menuTl.timeScale(1).play(0);
    lenis?.stop();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  // se lo schermo diventa largo (telefono ruotato, finestra allargata) il menu si chiude
  window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) closeMenu(); });

  /* ---------------- Caricamento: la console diventa il logo, poi il pannello sale ---------------- */
  const car = $('.caricamento');
  function apri() {
    window.__siteEntered = true;
    window.dispatchEvent(new Event('site:enter'));
  }
  function fineCaricamento() {
    car.remove();
    document.body.classList.remove('is-loading');
    lenis?.start();
    ScrollTrigger.refresh();
  }
  function entra() {
    if (reduced) { fineCaricamento(); apri(); heroUiIn(); return; }
    const logo = window.NexoLogo.scena($('.caricamento__scena svg'));
    window.__logoTl = logo;
    const tl = gsap.timeline({ onComplete: fineCaricamento });
    tl.add(logo, 0.15);
    const fine = 0.15 + logo.duration() + 0.25;
    // come in Pronto Staff: il logo sale e sparisce, il pannello si alza con il bordo curvo
    tl.to('.caricamento__scena', { y: -30, opacity: 0, duration: 0.45, ease: 'power2.in' }, fine)
      .add(apri, fine + 0.1)
      .to(car, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, fine + 0.15)
      .to('.caricamento__curva path', { attr: { d: 'M0 0 L1000 0 Q500 0 0 0Z' }, duration: 0.9, ease: 'power4.inOut' }, fine + 0.45)
      .add(heroUiIn, fine + 0.2);
  }
  // si parte appena il font è pronto (al massimo dopo 2 secondi)
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 2000))]).then(entra);

  function heroUiIn() {
    const tl = gsap.timeline({ delay: 0.3 });
    tl.from('.nav__logo', { y: -20, opacity: 0, duration: 1.1 }, 0)
      .from('.nav__links a, .nav__cta, .nav__menu', { yPercent: -120, opacity: 0, stagger: 0.06, duration: 1.2 }, 0)
      .from('.nav__credits p', { opacity: 0, y: -10, stagger: 0.07, duration: 1 }, '-=1')
      .from('.hero__side span', { yPercent: 110, duration: 1 }, '-=0.6')
      .from('[data-hero-ui]', { opacity: 0, y: 14, stagger: 0.1, duration: 1 }, '-=0.6')
      .fromTo('.hero__stairs', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.8, ease: 'expo.out', clearProps: 'clipPath' }, 0.1);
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
    trigger: '#hero', start: 'top top', end: () => '+=' + vh(),
    onLeave: () => { $('#gl').style.visibility = 'hidden'; window.dispatchEvent(new CustomEvent('hero:visible', { detail: false })); },
    onEnterBack: () => { $('#gl').style.visibility = ''; window.dispatchEvent(new CustomEvent('hero:visible', { detail: true })); },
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

  /* ---------------- Private: il disco esce dalla busta e gira ---------------- */
  $$('.disco').forEach((d, k) => {
    const vinile = $('.disco__piatto', d);
    // scorrendo il disco esce appena dalla busta, ruotando
    gsap.fromTo(d, { '--scroll': 0 }, {
      '--scroll': 1, ease: 'none',
      scrollTrigger: { trigger: d, start: 'top 90%', end: 'top 40%', scrub: 0.6 },
    });
    gsap.fromTo(vinile, { rotate: 0 }, {
      rotate: 120, ease: 'none',
      scrollTrigger: { trigger: d, start: 'top 90%', end: 'top 40%', scrub: 0.6 },
    });
    gsap.from($$('.disco__busta, .disco__nome, .disco__testo', d), {
      y: 50, opacity: 0, stagger: 0.08, duration: 1.2, delay: isMobile ? 0 : k * 0.1,
      scrollTrigger: { trigger: d, start: 'top 88%' },
    });
    // al passaggio del mouse esce molto e si fa spazio, e gira come su un piatto
    const giro = gsap.to(vinile, { rotate: '+=360', duration: 1.8, ease: 'none', repeat: -1, paused: true });
    d.addEventListener('pointerenter', () => { giro.play(); gsap.to(d, { '--hover': 1, duration: 0.9, ease: 'expo.out', overwrite: 'auto' }); });
    d.addEventListener('pointerleave', () => { giro.pause(); gsap.to(d, { '--hover': 0, duration: 0.8, ease: 'expo.out', overwrite: 'auto' }); });
  });

  /* ---------------- Business: scorrimento orizzontale ---------------- */
  gsap.from('.biz__title span', { yPercent: 100, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.biz', start: 'top 70%' } });
  gsap.matchMedia()
    .add('(min-width: 901px)', () => {
      const track = $('.biz__track');
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const hTween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.biz', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true },
      });
      $$('.tier').forEach((tier) => {
        const photo = $('.tier__photo', tier); const inner = $('.media__inner', photo);
        const st = { containerAnimation: hTween, trigger: tier, scrub: true };
        gsap.fromTo(photo, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { ...st, start: 'left 100%', end: 'left 45%' } });
        gsap.fromTo(inner, { xPercent: -12, scale: 1.25 }, { xPercent: 12, scale: 1, ease: 'none', scrollTrigger: { ...st, start: 'left right', end: 'right left' } });
        gsap.from($$('.tier__body > *', tier), { x: 80, opacity: 0, stagger: 0.08, ease: 'none', scrollTrigger: { ...st, start: 'left 85%', end: 'left 35%' } });
        gsap.from($$('.tier__meter i.on', tier), { scaleX: 0, transformOrigin: 'left', stagger: 0.1, ease: 'none', scrollTrigger: { ...st, start: 'left 70%', end: 'left 40%' } });
      });
    })
    .add('(max-width: 900px)', () => {
      // telefono: ogni pacchetto si scopre dal basso mentre arriva
      $$('.tier').forEach((tier) => {
        gsap.fromTo($('.tier__photo', tier), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: tier, start: 'top 85%' } });
        gsap.from($$('.tier__body > *', tier), { y: 30, opacity: 0, stagger: 0.07, duration: 1, scrollTrigger: { trigger: tier, start: 'top 70%' } });
      });
    });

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
    if (l.closest('.nav, .caricamento, .menu')) return;
    gsap.from(l, { opacity: 0, y: 16, duration: 1, scrollTrigger: { trigger: l, start: 'top 90%' } });
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
