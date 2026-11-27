/* ==========================================================================
   Logo NEXO ricostruito in SVG (dal logo ufficiale) + animazione d'apertura.
   Sequenza: nasce il cerchio blu, ne esce come un liquido il cerchio grigio
   di sinistra, poi quello di destra e la goccia; si apre la clessidra nera,
   si traccia la linea e la scritta arriva da destra con un'onda liquida.
   Espone window.NexoLogo = { markup(uid, opts), intro(svg) }.
   ========================================================================== */
(() => {
  const BLUE = '#0265fc', GREY = '#c4c5c9', INK = '#0b0c0e', TEXT = '#e4e5e9';

  function markup(uid, { animated = false, mark = true, words = true } = {}) {
    const vb = words ? '0 0 414 107' : '0 0 146 107';
    const goo = animated ? `filter="url(#goo-${uid})"` : '';
    return `
<svg class="nexo-logo" viewBox="${vb}" role="img" aria-label="NEXO Events &amp; Media">
  ${animated ? `<defs>
    <filter id="goo-${uid}" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/>
      <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"/>
    </filter>
    <filter id="liq-${uid}" x="-10%" y="-30%" width="120%" height="160%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/>
      <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -6"/>
    </filter>
    <clipPath id="clip-big-${uid}"><rect x="170" y="0" width="0" height="107"/></clipPath>
    <clipPath id="clip-small-${uid}"><rect x="170" y="70" width="0" height="37"/></clipPath>
  </defs>` : ''}
  ${mark ? `<g class="nl-mark" ${goo}>
    <circle class="nl-l" cx="34" cy="54" r="34" fill="${GREY}"/>
    <circle class="nl-r" cx="112" cy="54" r="17.5" fill="${GREY}"/>
    <circle class="nl-dot" cx="138" cy="54" r="5" fill="${GREY}"/>
    <circle class="nl-blue" cx="73" cy="54" r="43" fill="${BLUE}"/>
    <path class="nl-bow" fill="${INK}" d="M44,22 C58,30 68,52 80,53.3 C88,53.7 97,37.5 110,36.6 A33,33 0 0 1 110,71.4 C97,70.5 88,54.7 80,54.7 C68,56 58,78 44,86 A43,43 0 0 1 44,22 Z"/>
  </g>` : ''}
  ${words ? `<line class="nl-line" x1="163" y1="3" x2="163" y2="104" stroke="${GREY}" stroke-width="1.6"/>
  <g class="nl-words" ${animated ? `filter="url(#liq-${uid})"` : ''}>
    <g ${animated ? `clip-path="url(#clip-big-${uid})"` : ''}><text class="nl-name" x="178" y="66" fill="${TEXT}" font-size="64" textLength="218" lengthAdjust="spacingAndGlyphs">NEXO</text></g>
    <g ${animated ? `clip-path="url(#clip-small-${uid})"` : ''}><text class="nl-sub" x="179" y="95" fill="${GREY}" font-size="15" textLength="166" lengthAdjust="spacingAndGlyphs">EVENTS &amp; MEDIA</text></g>
  </g>` : ''}
</svg>`;
  }

  function intro(svg) {
    const gsap = window.gsap;
    const q = (s) => svg.querySelector(s);
    const blur = svg.querySelector('filter[id^="goo"] feGaussianBlur');
    const liq = svg.querySelector('filter[id^="liq"] feGaussianBlur');
    const clipBig = svg.querySelector('clipPath[id^="clip-big"] rect');
    const clipSmall = svg.querySelector('clipPath[id^="clip-small"] rect');
    const markG = q('.nl-mark');

    gsap.set(q('.nl-blue'), { attr: { r: 0 } });
    gsap.set(q('.nl-l'), { attr: { cx: 58, r: 14 } });
    gsap.set(q('.nl-r'), { attr: { cx: 98, r: 7 } });
    gsap.set(q('.nl-dot'), { attr: { cx: 112, r: 2 } });
    gsap.set(q('.nl-bow'), { scaleY: 0, scaleX: 0.6, transformOrigin: '80px 54px', opacity: 0 });
    gsap.set(q('.nl-line'), { scaleY: 0, transformOrigin: '163px 54px' });
    gsap.set(q('.nl-sub'), { x: -40 });
    gsap.set(q('.nl-name'), { x: -90 });

    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(q('.nl-blue'), { attr: { r: 43 }, duration: 1, ease: 'elastic.out(1, 0.5)' }, 0)
      // il cerchio grigio "cola" fuori a sinistra: prima si allunga, poi si stacca e si gonfia
      .to(q('.nl-l'), { attr: { cx: 30, r: 22 }, duration: 0.7, ease: 'power2.in' }, 0.45)
      .to(q('.nl-l'), { attr: { cx: 34, r: 34 }, duration: 1, ease: 'elastic.out(1, 0.55)' }, 1.15)
      // a destra: cerchio e goccia che si staccano
      .to(q('.nl-r'), { attr: { cx: 116, r: 12 }, duration: 0.6, ease: 'power2.in' }, 0.75)
      .to(q('.nl-r'), { attr: { cx: 112, r: 17.5 }, duration: 0.9, ease: 'elastic.out(1, 0.5)' }, 1.35)
      .to(q('.nl-dot'), { attr: { cx: 146, r: 4 }, duration: 0.55, ease: 'power2.in' }, 1.0)
      .to(q('.nl-dot'), { attr: { cx: 138, r: 5 }, duration: 0.9, ease: 'elastic.out(1, 0.45)' }, 1.55)
      .to(blur, { attr: { stdDeviation: 0.01 }, duration: 0.9, ease: 'power2.in' }, 1.7)
      .add(() => markG.removeAttribute('filter'), 2.62)
      // la clessidra si apre dal centro
      .to(q('.nl-bow'), { scaleY: 1, scaleX: 1, opacity: 1, duration: 1.1 }, 1.7)
      // linea e scritte: escono da dietro la linea e si condensano
      .to(q('.nl-line'), { scaleY: 1, duration: 0.9, ease: 'expo.inOut' }, 2.0)
      .to(clipBig, { attr: { width: 244 }, duration: 1.4, ease: 'expo.out' }, 2.45)
      .to(q('.nl-name'), { x: 0, duration: 1.6, ease: 'expo.out' }, 2.45)
      .to(clipSmall, { attr: { width: 244 }, duration: 1.3, ease: 'expo.out' }, 2.85)
      .to(q('.nl-sub'), { x: 0, duration: 1.4, ease: 'expo.out' }, 2.85)
      .to(liq, { attr: { stdDeviation: 0.01 }, duration: 1.6, ease: 'power2.inOut' }, 2.55)
      .add(() => q('.nl-words').removeAttribute('filter'), 4.2);
    return tl;
  }

  /* ------------------------------------------------------------------------
     Caricamento: la console diventa il logo (stessa idea di Pronto Staff,
     dove vassoio e bicchieri diventano il "+").
     1. si disegnano due piatti e il crossfader: i piatti girano, il fader mixa
     2. tra i piatti compare la forma d'onda della musica: quando il fader va
        a sinistra suona più forte la traccia di sinistra, e viceversa
     3. tutto si fonde nel simbolo: piatto sinistro = cerchio grigio grande,
        piatto destro = cerchio piccolo, manopola = puntino, cerchio blu al
        centro; la forma d'onda prende la sagoma del crossfade (una traccia
        sfuma al centro e lì entra l'altra) e diventa la clessidra nera
     4. il simbolo scivola al suo posto, linea e scritte salgono da sotto
     ------------------------------------------------------------------------ */
  const BOW = 'M44,22 C58,30 68,52 80,53.3 C88,53.7 97,37.5 110,36.6 A33,33 0 0 1 110,71.4 C97,70.5 88,54.7 80,54.7 C68,56 58,78 44,86 A43,43 0 0 1 44,22 Z';
  // barre della forma d'onda: da x 30 a 116, passo 2.4
  const WAVE_X = Array.from({ length: 37 }, (_, i) => 30.6 + i * 2.4);

  function jog(cls, cx) {
    return `<g class="${cls}">
      <circle class="sc-fill" cx="${cx}" cy="54" r="30" fill="${GREY}" opacity="0"/>
      <circle class="sc-ring" cx="${cx}" cy="54" r="30" fill="none" stroke="${GREY}" stroke-width="2"/>
      <circle class="sc-groove" cx="${cx}" cy="54" r="21" fill="none" stroke="${GREY}" stroke-width="1" opacity="0.55"/>
      <circle class="sc-groove" cx="${cx}" cy="54" r="15" fill="none" stroke="${GREY}" stroke-width="1" opacity="0.4"/>
      <circle class="sc-label" cx="${cx}" cy="54" r="7" fill="none" stroke="${BLUE}" stroke-width="2"/>
      <line class="sc-tick" x1="${cx}" y1="54" x2="${cx}" y2="26" stroke="${TEXT}" stroke-width="2.2" stroke-linecap="round"/>
    </g>`;
  }

  function scenaMarkup() {
    return `
<svg class="nexo-logo nexo-scena" viewBox="0 0 414 107" aria-hidden="true">
  <defs>
    <clipPath id="sc-clip-name"><rect x="170" y="0" width="244" height="72"/></clipPath>
    <clipPath id="sc-clip-sub"><rect x="170" y="74" width="244" height="33"/></clipPath>
  </defs>
  <g class="sc-mark">
    ${jog('sc-jogL', 20)}
    ${jog('sc-jogR', 130)}
    <g class="sc-fader">
      <line class="sc-track" x1="58" y1="96" x2="92" y2="96" stroke="${GREY}" stroke-width="1.6" stroke-linecap="round"/>
      <rect class="sc-knob" x="71" y="90" width="8" height="12" rx="1.6" fill="${TEXT}"/>
    </g>
    <circle class="sc-blue" cx="73" cy="54" r="0" fill="${BLUE}"/>
    <g class="sc-wave">${WAVE_X.map((x) => `<line x1="${x}" y1="54" x2="${x}" y2="54" stroke="#9cc0ff" stroke-width="1.4" stroke-linecap="round"/>`).join('')}</g>
    <path class="sc-bow" d="${BOW}" fill="${INK}" opacity="0"/>
  </g>
  <line class="nl-line" x1="163" y1="3" x2="163" y2="104" stroke="${GREY}" stroke-width="1.6"/>
  <g clip-path="url(#sc-clip-name)"><text class="nl-name" x="178" y="66" fill="${TEXT}" font-size="64" textLength="218" lengthAdjust="spacingAndGlyphs">NEXO</text></g>
  <g clip-path="url(#sc-clip-sub)"><text class="nl-sub" x="179" y="95" fill="${GREY}" font-size="15" textLength="166" lengthAdjust="spacingAndGlyphs">EVENTS &amp; MEDIA</text></g>
</svg>`;
  }

  function scena(svg) {
    const gsap = window.gsap;
    const q = (s) => svg.querySelector(s);
    const qq = (s) => [...svg.querySelectorAll(s)];
    const mark = q('.sc-mark');
    const L = q('.sc-jogL'), R = q('.sc-jogR');
    const rings = qq('.sc-ring');
    const details = qq('.sc-groove, .sc-label, .sc-tick');
    const ticks = qq('.sc-tick');
    const knob = q('.sc-knob'), track = q('.sc-track');
    const bow = q('.sc-bow');
    const bars = qq('.sc-wave line');
    // sagoma del crossfade: per ogni barra, metà altezza della clessidra in quel punto
    const env = WAVE_X.map((x) => {
      if (!bow.isPointInFill) return 18;
      for (let y = 0; y <= 54; y += 0.5) {
        const pt = svg.createSVGPoint(); pt.x = x; pt.y = y;
        if (bow.isPointInFill(pt)) return 54 - y;
      }
      return 0.6;
    });
    // altezze "suonate": la traccia del lato verso cui sta il fader suona più forte
    const n = bars.length;
    const play = (lato) => bars.map((_, i) => {
      const pos = i / (n - 1);
      const peso = lato === 'sx' ? 1.15 - pos * 0.9 : lato === 'dx' ? 0.25 + pos * 0.9 : 0.7;
      return Math.max(1.5, (6 + Math.random() * 22) * peso);
    });
    const onde = (h) => ({ attr: { y1: (i) => 54 - h[i], y2: (i) => 54 + h[i] } });

    // il simbolo parte al centro della scena, più grande
    gsap.set(mark, { x: 132, scale: 1.22, svgOrigin: '75 54' });
    rings.forEach((r) => { const c = 2 * Math.PI * 30; gsap.set(r, { attr: { 'stroke-dasharray': c, 'stroke-dashoffset': c } }); });
    gsap.set(details, { opacity: 0 });
    gsap.set(track, { scaleX: 0, svgOrigin: '75 96' });
    gsap.set(knob, { opacity: 0, y: 8 });
    gsap.set(q('.nl-line'), { scaleY: 0, svgOrigin: '163 54' });
    gsap.set([q('.nl-name'), q('.nl-sub')], { y: 80 });

    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    // 1. la console si disegna
    tl.to(rings, { attr: { 'stroke-dashoffset': 0 }, duration: 0.9, ease: 'power3.inOut', stagger: 0.12 }, 0)
      .to(details, { opacity: (i, el) => (el.classList.contains('sc-groove') ? el.getAttribute('opacity') || 0.5 : 1), duration: 0.5, stagger: 0.03 }, 0.55)
      .to(track, { scaleX: 1, duration: 0.6, ease: 'power3.out' }, 0.5)
      .to(knob, { opacity: 1, y: 0, duration: 0.6, ease: 'back.out(2.4)' }, 0.7)
      // i piatti girano, il crossfader mixa da un lato all'altro
      .to(ticks[0], { rotation: 540, svgOrigin: '20 54', duration: 2.1, ease: 'power2.inOut' }, 0.7)
      .to(ticks[1], { rotation: -540, svgOrigin: '130 54', duration: 2.1, ease: 'power2.inOut' }, 0.7)
      .to(knob, { x: -13, duration: 0.35, ease: 'power2.inOut' }, 1.1)
      .to(knob, { x: 13, duration: 0.45, ease: 'power2.inOut' }, 1.45)
      .to(knob, { x: 0, duration: 0.35, ease: 'power2.inOut' }, 1.9)
      // 2. la forma d'onda: le due tracce che suonano e si mixano col fader
      .to(bars, { ...onde(play('mix')), duration: 0.35, ease: 'power2.out', stagger: { each: 0.008, from: 'center' } }, 0.95)
      .to(bars, { ...onde(play('sx')), duration: 0.3, ease: 'power1.inOut', stagger: 0.004 }, 1.15)
      .to(bars, { ...onde(play('sx')), duration: 0.25, ease: 'power1.inOut', stagger: 0.004 }, 1.42)
      .to(bars, { ...onde(play('dx')), duration: 0.3, ease: 'power1.inOut', stagger: 0.004 }, 1.62)
      .to(bars, { ...onde(play('dx')), duration: 0.25, ease: 'power1.inOut', stagger: 0.004 }, 1.88)
      .to(bars, { ...onde(play('mix')), duration: 0.3, ease: 'power1.inOut', stagger: 0.004 }, 2.1)
      .to(bars, { ...onde(play('mix')), duration: 0.3, ease: 'power1.inOut', stagger: 0.004 }, 2.4)
      // 3. tutto si fonde nel simbolo
      .to(q('.sc-blue'), { attr: { r: 43 }, duration: 0.9, ease: 'elastic.out(1, 0.6)' }, 2.85)
      .to(q('.sc-jogL .sc-fill'), { attr: { cx: 34, r: 34 }, opacity: 1, duration: 0.8, ease: 'power3.inOut' }, 2.8)
      .to(q('.sc-jogR .sc-fill'), { attr: { cx: 112, r: 17.5 }, opacity: 1, duration: 0.8, ease: 'power3.inOut' }, 2.8)
      .to(qq('.sc-jogL .sc-ring, .sc-jogL .sc-groove, .sc-jogL .sc-label'), { attr: { cx: 34 }, opacity: 0, duration: 0.6, ease: 'power3.inOut' }, 2.8)
      .to(qq('.sc-jogR .sc-ring, .sc-jogR .sc-groove, .sc-jogR .sc-label'), { attr: { cx: 112 }, opacity: 0, duration: 0.6, ease: 'power3.inOut' }, 2.8)
      .to(ticks, { opacity: 0, duration: 0.3 }, 2.8)
      .to(track, { scaleX: 0, opacity: 0, duration: 0.4, ease: 'power2.in' }, 2.8)
      // la manopola del crossfader diventa il puntino
      .to(knob, { attr: { x: 133, y: 49, width: 10, height: 10, rx: 5 }, x: 0, y: 0, duration: 0.85, ease: 'power3.inOut' }, 2.85)
      .to(knob, { fill: GREY, duration: 0.5 }, 3.1)
      // la forma d'onda prende la sagoma del crossfade, le barre si toccano e diventano la clessidra
      .to(bars, { ...onde(env), duration: 0.7, ease: 'power3.inOut', stagger: { each: 0.006, from: 'center' } }, 2.75)
      .to(bars, { attr: { 'stroke-width': 3.2 }, stroke: INK, duration: 0.5, ease: 'power2.inOut' }, 3.2)
      .to(bow, { opacity: 1, duration: 0.35, ease: 'power2.inOut' }, 3.55)
      .to(q('.sc-wave'), { opacity: 0, duration: 0.3 }, 3.75)
      // 4. il simbolo va al suo posto, poi linea e scritte
      .to(mark, { x: 0, scale: 1, duration: 1.0, ease: 'expo.inOut' }, 3.65)
      .to(q('.nl-line'), { scaleY: 1, duration: 0.8, ease: 'expo.inOut' }, 4.15)
      .to(q('.nl-name'), { y: 0, duration: 1.1, ease: 'expo.out' }, 4.3)
      .to(q('.nl-sub'), { y: 0, duration: 1.1, ease: 'expo.out' }, 4.42);
    return tl;
  }

  window.NexoLogo = { markup, intro, scenaMarkup, scena };
})();
