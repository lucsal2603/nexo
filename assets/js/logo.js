// Logo NEXO in SVG + animazione del loader (console -> logo)
(() => {
  const BLUE = '#0265fc', GREY = '#c4c5c9', INK = '#0b0c0e', TEXT = '#e4e5e9';
  const BOW = 'M44,22 C58,30 68,52 80,53.3 C88,53.7 97,37.5 110,36.6 A33,33 0 0 1 110,71.4 C97,70.5 88,54.7 80,54.7 C68,56 58,78 44,86 A43,43 0 0 1 44,22 Z';

  function markup() {
    return `
<svg class="nexo-logo" viewBox="0 0 414 107" role="img" aria-label="NEXO Events &amp; Media">
  <g class="nl-mark">
    <circle cx="34" cy="54" r="34" fill="${GREY}"/>
    <circle cx="112" cy="54" r="17.5" fill="${GREY}"/>
    <circle cx="138" cy="54" r="5" fill="${GREY}"/>
    <circle cx="73" cy="54" r="43" fill="${BLUE}"/>
    <path fill="${INK}" d="${BOW}"/>
  </g>
  <line x1="163" y1="3" x2="163" y2="104" stroke="${GREY}" stroke-width="1.6"/>
  <text class="nl-name" x="178" y="66" fill="${TEXT}" font-size="64" textLength="218" lengthAdjust="spacingAndGlyphs">NEXO</text>
  <text class="nl-sub" x="179" y="95" fill="${GREY}" font-size="15" textLength="166" lengthAdjust="spacingAndGlyphs">EVENTS &amp; MEDIA</text>
</svg>`;
  }

  // loader: piatti + crossfader -> forma d'onda -> simbolo del logo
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
    const rings = qq('.sc-ring');
    const details = qq('.sc-groove, .sc-label, .sc-tick');
    const ticks = qq('.sc-tick');
    const knob = q('.sc-knob'), track = q('.sc-track');
    const bow = q('.sc-bow');
    const bars = qq('.sc-wave line');
    // altezza della clessidra sopra ogni barra
    const env = WAVE_X.map((x) => {
      if (!bow.isPointInFill) return 18;
      for (let y = 0; y <= 54; y += 0.5) {
        const pt = svg.createSVGPoint(); pt.x = x; pt.y = y;
        if (bow.isPointInFill(pt)) return 54 - y;
      }
      return 0.6;
    });
    const n = bars.length;
    const play = (lato) => bars.map((_, i) => {
      const pos = i / (n - 1);
      const peso = lato === 'sx' ? 1.15 - pos * 0.9 : lato === 'dx' ? 0.25 + pos * 0.9 : 0.7;
      return Math.max(1.5, (6 + Math.random() * 22) * peso);
    });
    const onde = (h) => ({ attr: { y1: (i) => 54 - h[i], y2: (i) => 54 + h[i] } });

    gsap.set(mark, { x: 132, scale: 1.22, svgOrigin: '75 54' });
    rings.forEach((r) => { const c = 2 * Math.PI * 30; gsap.set(r, { attr: { 'stroke-dasharray': c, 'stroke-dashoffset': c } }); });
    gsap.set(details, { opacity: 0 });
    gsap.set(track, { scaleX: 0, svgOrigin: '75 96' });
    gsap.set(knob, { opacity: 0, y: 8 });
    gsap.set(q('.nl-line'), { scaleY: 0, svgOrigin: '163 54' });
    gsap.set([q('.nl-name'), q('.nl-sub')], { y: 80 });

    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(rings, { attr: { 'stroke-dashoffset': 0 }, duration: 0.9, ease: 'power3.inOut', stagger: 0.12 }, 0)
      .to(details, { opacity: (i, el) => (el.classList.contains('sc-groove') ? el.getAttribute('opacity') || 0.5 : 1), duration: 0.5, stagger: 0.03 }, 0.55)
      .to(track, { scaleX: 1, duration: 0.6, ease: 'power3.out' }, 0.5)
      .to(knob, { opacity: 1, y: 0, duration: 0.6, ease: 'back.out(2.4)' }, 0.7)
      .to(ticks[0], { rotation: 540, svgOrigin: '20 54', duration: 2.1, ease: 'power2.inOut' }, 0.7)
      .to(ticks[1], { rotation: -540, svgOrigin: '130 54', duration: 2.1, ease: 'power2.inOut' }, 0.7)
      .to(knob, { x: -13, duration: 0.35, ease: 'power2.inOut' }, 1.1)
      .to(knob, { x: 13, duration: 0.45, ease: 'power2.inOut' }, 1.45)
      .to(knob, { x: 0, duration: 0.35, ease: 'power2.inOut' }, 1.9)
      .to(bars, { ...onde(play('mix')), duration: 0.35, ease: 'power2.out', stagger: { each: 0.008, from: 'center' } }, 0.95)
      .to(bars, { ...onde(play('sx')), duration: 0.3, ease: 'power1.inOut', stagger: 0.004 }, 1.15)
      .to(bars, { ...onde(play('sx')), duration: 0.25, ease: 'power1.inOut', stagger: 0.004 }, 1.42)
      .to(bars, { ...onde(play('dx')), duration: 0.3, ease: 'power1.inOut', stagger: 0.004 }, 1.62)
      .to(bars, { ...onde(play('dx')), duration: 0.25, ease: 'power1.inOut', stagger: 0.004 }, 1.88)
      .to(bars, { ...onde(play('mix')), duration: 0.3, ease: 'power1.inOut', stagger: 0.004 }, 2.1)
      .to(bars, { ...onde(play('mix')), duration: 0.3, ease: 'power1.inOut', stagger: 0.004 }, 2.4)
      .to(q('.sc-blue'), { attr: { r: 43 }, duration: 0.9, ease: 'elastic.out(1, 0.6)' }, 2.85)
      .to(q('.sc-jogL .sc-fill'), { attr: { cx: 34, r: 34 }, opacity: 1, duration: 0.8, ease: 'power3.inOut' }, 2.8)
      .to(q('.sc-jogR .sc-fill'), { attr: { cx: 112, r: 17.5 }, opacity: 1, duration: 0.8, ease: 'power3.inOut' }, 2.8)
      .to(qq('.sc-jogL .sc-ring, .sc-jogL .sc-groove, .sc-jogL .sc-label'), { attr: { cx: 34 }, opacity: 0, duration: 0.6, ease: 'power3.inOut' }, 2.8)
      .to(qq('.sc-jogR .sc-ring, .sc-jogR .sc-groove, .sc-jogR .sc-label'), { attr: { cx: 112 }, opacity: 0, duration: 0.6, ease: 'power3.inOut' }, 2.8)
      .to(ticks, { opacity: 0, duration: 0.3 }, 2.8)
      .to(track, { scaleX: 0, opacity: 0, duration: 0.4, ease: 'power2.in' }, 2.8)
      .to(knob, { attr: { x: 133, y: 49, width: 10, height: 10, rx: 5 }, x: 0, y: 0, duration: 0.85, ease: 'power3.inOut' }, 2.85)
      .to(knob, { fill: GREY, duration: 0.5 }, 3.1)
      .to(bars, { ...onde(env), duration: 0.7, ease: 'power3.inOut', stagger: { each: 0.006, from: 'center' } }, 2.75)
      .to(bars, { attr: { 'stroke-width': 3.2 }, stroke: INK, duration: 0.5, ease: 'power2.inOut' }, 3.2)
      .to(bow, { opacity: 1, duration: 0.35, ease: 'power2.inOut' }, 3.55)
      .to(q('.sc-wave'), { opacity: 0, duration: 0.3 }, 3.75)
      .to(mark, { x: 0, scale: 1, duration: 1.0, ease: 'expo.inOut' }, 3.65)
      .to(q('.nl-line'), { scaleY: 1, duration: 0.8, ease: 'expo.inOut' }, 4.15)
      .to(q('.nl-name'), { y: 0, duration: 1.1, ease: 'expo.out' }, 4.3)
      .to(q('.nl-sub'), { y: 0, duration: 1.1, ease: 'expo.out' }, 4.42);
    return tl;
  }

  window.NexoLogo = { markup, scenaMarkup, scena };
})();
