/* ==========================================================================
   Media: se l'elemento ha una foto (data-src) o un video (data-video) li
   carica; altrimenti disegna "luci da palco" generative su canvas 2D, con
   fasci che ruotano, foschia e la sagoma del pubblico. Si accendono sui beat.
   Disegna solo quando il riquadro è visibile.
   ========================================================================== */
(() => {
  const TONES = {
    lavanda: ['201,203,255', '255,255,255', '150,155,255'],
    rosso: ['230,40,50', '255,120,90', '255,230,230'],
    bianco: ['255,255,255', '210,214,255', '255,245,230'],
  };

  const instances = [];
  let flash = 0;
  window.addEventListener('beat', (e) => {
    if (e.detail.type === 'kick') flash = 1;
    else if (e.detail.type === 'snare') flash = Math.max(flash, 0.6);
  });

  function makeCrowd(n) {
    const heads = [];
    for (let i = 0; i < n; i++) heads.push({ x: Math.random(), r: 0.035 + Math.random() * 0.03, h: Math.random(), ph: Math.random() * 6.28, arm: Math.random() < 0.18 });
    return heads.sort((a, b) => a.h - b.h);
  }

  function Stage(fig) {
    const inner = document.createElement('div');
    inner.className = 'media__inner';
    fig.prepend(inner);

    const src = fig.dataset.src;
    const vid = fig.dataset.video;
    if (vid) {
      const v = document.createElement('video');
      Object.assign(v, { src: vid, muted: true, loop: true, playsInline: true, autoplay: true });
      v.setAttribute('playsinline', '');
      inner.appendChild(v);
      fig._video = v;
      return;
    }
    if (src) {
      const img = new Image();
      img.src = src; img.alt = fig.getAttribute('aria-label') || '';
      img.loading = 'lazy'; img.decoding = 'async';
      inner.appendChild(img);
      return;
    }

    const c = document.createElement('canvas');
    inner.appendChild(c);
    const ctx = c.getContext('2d');
    const tone = TONES[fig.dataset.tone] || TONES.lavanda;
    const seed = Math.random() * 100;
    const beams = Array.from({ length: 6 }, (_, i) => ({
      x: 0.1 + (i / 5) * 0.8, sp: 0.25 + Math.random() * 0.5, ph: Math.random() * 6.28,
      col: tone[i % tone.length], w: 0.05 + Math.random() * 0.06,
    }));
    const crowd = makeCrowd(26);
    const st = { c, ctx, beams, crowd, seed, tone, visible: false, w: 0, h: 0 };

    const resize = () => {
      const r = inner.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      st.w = c.width = Math.max(2, Math.round(r.width * dpr * 0.6));
      st.h = c.height = Math.max(2, Math.round(r.height * dpr * 0.6));
    };
    resize();
    new ResizeObserver(resize).observe(inner);
    new IntersectionObserver(([en]) => { st.visible = en.isIntersecting; }, { rootMargin: '100px' }).observe(fig);
    instances.push(st);
  }

  function draw(st, t) {
    const { ctx, w, h, beams, crowd, tone } = st;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#07070a';
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';
    // foschia di fondo
    const hz = ctx.createRadialGradient(w * 0.5, h * 0.25, 0, w * 0.5, h * 0.25, h * 0.9);
    hz.addColorStop(0, `rgba(${tone[0]},${0.16 + flash * 0.2})`);
    hz.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hz; ctx.fillRect(0, 0, w, h);

    // fasci di luce
    beams.forEach((b, i) => {
      const ang = Math.sin(t * b.sp + b.ph + st.seed) * 0.55;
      const ox = b.x * w, oy = -h * 0.02;
      const len = h * 1.25;
      const spread = b.w * w * (1 + flash * 0.4);
      const ex = ox + Math.sin(ang) * len, ey = oy + Math.cos(ang) * len;
      const nx = Math.cos(ang) * spread, ny = -Math.sin(ang) * spread;
      const g = ctx.createLinearGradient(ox, oy, ex, ey);
      const a = 0.22 + flash * 0.25 + 0.08 * Math.sin(t * 3 + i);
      g.addColorStop(0, `rgba(${b.col},${a + 0.25})`);
      g.addColorStop(1, `rgba(${b.col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ex + nx, ey + ny);
      ctx.lineTo(ex - nx, ey - ny);
      ctx.closePath(); ctx.fill();
      // sorgente
      const sg = ctx.createRadialGradient(ox, oy + 2, 0, ox, oy + 2, w * 0.06);
      sg.addColorStop(0, `rgba(255,255,255,${0.7 + flash * 0.3})`);
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(ox - w * 0.06, oy - w * 0.06, w * 0.12, w * 0.12);
    });

    // pubblico in controluce
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#050507';
    const base = h * 0.82;
    crowd.forEach((p) => {
      const bob = Math.sin(t * 4.2 + p.ph) * h * 0.008 * (1 + flash * 1.5);
      const cx = p.x * w, cy = base + p.h * h * 0.1 + bob;
      const r = p.r * w;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(cx - r * 1.6, cy + r * 0.6, r * 3.2, h);
      if (p.arm) {
        ctx.save(); ctx.translate(cx + r, cy);
        ctx.rotate(-0.4 + Math.sin(t * 4.2 + p.ph) * 0.25);
        ctx.fillRect(0, -r * 3.6, r * 0.55, r * 3.8);
        ctx.restore();
      }
    });
  }

  function loop(now) {
    const t = now / 1000;
    for (const st of instances) if (st.visible) draw(st, t);
    flash *= 0.9;
    requestAnimationFrame(loop);
  }

  window.Stage = {
    init() {
      document.querySelectorAll('[data-media]').forEach(Stage);
      if (instances.length) requestAnimationFrame(loop);
    },
  };
})();
