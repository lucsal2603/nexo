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

  window.NexoLogo = { markup, intro };
})();
