/* ==========================================================================
   Motore audio: synth WebAudio + sequencer a 16 passi.
   Tutti i suoni sono sintetizzati (nessun file): cassa, rullante, hi-hat,
   basso e campane FM, più un pad di sottofondo.
   Espone window.Sound. Emette eventi window "beat" e "seq:step".
   ========================================================================== */
(() => {
  const ROWS = [
    { id: 'kick', name: 'Cassa' },
    { id: 'snare', name: 'Rullante' },
    { id: 'hat', name: 'Hi-hat' },
    { id: 'bass', name: 'Basso' },
    { id: 'bell', name: 'Campane' },
  ];

  const p = (s) => s.split('').map((c) => c === 'x');

  // Ogni traccia del disco ha un suo giro di partenza
  const PRESETS = {
    notturno: {
      title: 'Notturno', bpm: 128, chords: [0, -4, 3, -2],
      kick:  p('x...x...x...x...'),
      snare: p('....x.......x...'),
      hat:   p('..x...x...x...x.'),
      bass:  p('..x...x...x...xx'),
      bell:  p('x..x..x...x..x..'),
      melody: [12, 0, 0, 7, 0, 0, 15, 0, 0, 0, 14, 0, 0, 10, 0, 0],
    },
    vetro: {
      title: 'Vetro', bpm: 140, chords: [0, 0, -5, -2],
      kick:  p('x.........x.....'),
      snare: p('....x..x....x...'),
      hat:   p('x.xxx.x.x.xxx.x.'),
      bass:  p('x.....x...x.....'),
      bell:  p('..x.....x..x..x.'),
      melody: [0, 0, 19, 0, 0, 0, 0, 0, 17, 0, 0, 15, 0, 0, 12, 0],
    },
    marea: {
      title: 'Marea', bpm: 122, chords: [0, 0, -4, -4],
      kick:  p('x...x...x...x...'),
      snare: p('................'),
      hat:   p('..x...x...x..xx.'),
      bass:  p('.xxx.xxx.xxx.xxx'),
      bell:  p('x.......x.....x.'),
      melody: [7, 0, 0, 0, 0, 0, 0, 0, 12, 0, 0, 0, 0, 0, 10, 0],
    },
    corsa: {
      title: 'Ultima corsa', bpm: 146, chords: [0, 1, 0, -2],
      kick:  p('x...x...x...x..x'),
      snare: p('....x.......x.xx'),
      hat:   p('xxxxxxxxxxxxxxxx'),
      bass:  p('..x...x...x...x.'),
      bell:  p('x.x...x.x...x.x.'),
      melody: [12, 0, 15, 0, 0, 0, 12, 0, 19, 0, 0, 0, 17, 0, 15, 0],
    },
  };

  const ROOT = 45; // La1 (A2 in notazione MIDI)
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.rows = ROWS;
      this.presets = PRESETS;
      this.pattern = {};
      this.melody = [];
      this.chords = [0];
      this.bpm = 128;
      this.step = 0;
      this.bar = 0;
      this.playing = false;
      this.current = 'notturno';
      this.load('notturno');
    }

    // -------- setup (solo dopo un gesto dell'utente) --------
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = (this.ctx = new AC());

      this.comp = ctx.createDynamicsCompressor();
      this.comp.threshold.value = -14; this.comp.ratio.value = 4;
      this.master = ctx.createGain(); this.master.gain.value = 0.0;
      this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 2048;
      this.master.connect(this.comp).connect(this.analyser).connect(ctx.destination);

      // Riverbero sintetico (rumore che decade)
      this.verb = ctx.createConvolver();
      const len = ctx.sampleRate * 2.6;
      const ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      }
      this.verb.buffer = ir;
      this.verbGain = ctx.createGain(); this.verbGain.gain.value = 0.32;
      this.verb.connect(this.verbGain).connect(this.master);

      // Delay per le campane
      this.delay = ctx.createDelay(1.5);
      this.delayFb = ctx.createGain(); this.delayFb.gain.value = 0.38;
      this.delayOut = ctx.createGain(); this.delayOut.gain.value = 0.28;
      this.delay.connect(this.delayFb).connect(this.delay);
      this.delay.connect(this.delayOut).connect(this.master);

      // Buffer di rumore bianco
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const nd = this.noise.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

      this.master.gain.setTargetAtTime(0.85, ctx.currentTime, 0.4);
    }

    get ready() { return !!this.ctx; }

    // -------- strumenti --------
    kick(t) {
      const { ctx } = this;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.setValueAtTime(160, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(1.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      o.connect(g).connect(this.master);
      o.start(t); o.stop(t + 0.45);
      // click d'attacco
      const c = ctx.createBufferSource(); c.buffer = this.noise;
      const cf = ctx.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 2000;
      const cg = ctx.createGain(); cg.gain.setValueAtTime(0.25, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.015);
      c.connect(cf).connect(cg).connect(this.master); c.start(t); c.stop(t + 0.02);
    }

    snare(t) {
      const { ctx } = this;
      const n = ctx.createBufferSource(); n.buffer = this.noise;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.7;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      n.connect(f).connect(g); g.connect(this.master); g.connect(this.verb);
      n.start(t); n.stop(t + 0.25);
      const o = ctx.createOscillator(); o.type = 'triangle';
      const og = ctx.createGain();
      o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
      og.gain.setValueAtTime(0.4, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(og).connect(this.master); o.start(t); o.stop(t + 0.14);
    }

    hat(t, open) {
      const { ctx } = this;
      const n = ctx.createBufferSource(); n.buffer = this.noise;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 8200;
      const g = ctx.createGain();
      const d = open ? 0.18 : 0.045;
      g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      n.connect(f).connect(g).connect(this.master); n.start(t); n.stop(t + d + 0.02);
    }

    bass(t, note, len) {
      const { ctx } = this;
      const f = mtof(note);
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = f;
      const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = f / 2;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6;
      lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(180, t + len * 0.9);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + len);
      const g2 = ctx.createGain(); g2.gain.value = 0.5;
      o1.connect(lp); o2.connect(g2).connect(lp); lp.connect(g).connect(this.master);
      o1.start(t); o2.start(t); o1.stop(t + len + 0.02); o2.stop(t + len + 0.02);
    }

    // Campana FM: il segno di riconoscimento del suono
    bell(t, note) {
      const { ctx } = this;
      const f = mtof(note);
      const car = ctx.createOscillator(); car.frequency.value = f;
      const mod = ctx.createOscillator(); mod.frequency.value = f * 3.5;
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 1.4);
      mod.connect(mg).connect(car.frequency);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.26, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
      car.connect(g); g.connect(this.master); g.connect(this.verb); g.connect(this.delay);
      car.start(t); mod.start(t); car.stop(t + 1.9); mod.stop(t + 1.9);
    }

    pad(t, root, dur) {
      const { ctx } = this;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + dur * 0.3);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      lp.connect(g); g.connect(this.master); g.connect(this.verb);
      [0, 3, 7, 12].forEach((iv, k) => {
        [-6, 6].forEach((det) => {
          const o = ctx.createOscillator(); o.type = 'sawtooth';
          o.frequency.value = mtof(ROOT + 12 + root + iv); o.detune.value = det + k;
          o.connect(lp); o.start(t); o.stop(t + dur + 0.05);
        });
      });
    }

    // -------- sequencer --------
    load(id) {
      const pr = PRESETS[id]; if (!pr) return;
      this.current = id;
      ROWS.forEach((r) => (this.pattern[r.id] = pr[r.id].slice()));
      this.melody = pr.melody.slice();
      this.chords = pr.chords.slice();
      this.bpm = pr.bpm;
      window.dispatchEvent(new CustomEvent('seq:load', { detail: { id, title: pr.title, bpm: pr.bpm } }));
    }

    toggle(row, i) {
      this.pattern[row][i] = !this.pattern[row][i];
      if (row === 'bell' && this.pattern[row][i] && !this.melody[i]) this.melody[i] = [0, 7, 12, 15][Math.floor(Math.random() * 4)];
      return this.pattern[row][i];
    }

    clear() { ROWS.forEach((r) => this.pattern[r.id].fill(false)); }

    randomize() {
      const dens = { kick: 0.3, snare: 0.15, hat: 0.55, bass: 0.4, bell: 0.25 };
      ROWS.forEach((r) => { this.pattern[r.id] = this.pattern[r.id].map(() => Math.random() < dens[r.id]); });
      this.pattern.kick[0] = true;
      this.melody = this.melody.map(() => [0, 3, 7, 10, 12, 15, 19][Math.floor(Math.random() * 7)]);
    }

    start() {
      this.init(); if (!this.ctx || this.playing) return;
      this.playing = true;
      this.step = 0; this.bar = 0;
      this.nextTime = this.ctx.currentTime + 0.06;
      this.timer = setInterval(() => this.schedule(), 25);
      window.dispatchEvent(new CustomEvent('sound:state', { detail: { playing: true, id: this.current } }));
    }

    stop() {
      if (!this.playing) return;
      this.playing = false;
      clearInterval(this.timer);
      window.dispatchEvent(new CustomEvent('sound:state', { detail: { playing: false, id: this.current } }));
    }

    schedule() {
      const ctx = this.ctx;
      while (this.nextTime < ctx.currentTime + 0.12) {
        this.play(this.step, this.nextTime);
        this.nextTime += 60 / this.bpm / 4;
        this.step = (this.step + 1) % 16;
        if (this.step === 0) this.bar = (this.bar + 1) % this.chords.length;
      }
    }

    play(i, t) {
      const pt = this.pattern; const s16 = 60 / this.bpm / 4;
      const root = this.chords[this.bar] || 0;
      const hits = [];
      if (i === 0) this.pad(t, root, s16 * 16);
      if (pt.kick[i]) { this.kick(t); hits.push('kick'); }
      if (pt.snare[i]) { this.snare(t); hits.push('snare'); }
      if (pt.hat[i]) { this.hat(t, i % 4 === 2 && !pt.hat[(i + 1) % 16]); hits.push('hat'); }
      if (pt.bass[i]) { this.bass(t, ROOT + root - 12 + (i % 8 === 7 ? 12 : 0), s16 * 0.9); hits.push('bass'); }
      if (pt.bell[i]) { this.bell(t, ROOT + 24 + root + (this.melody[i] || 0)); hits.push('bell'); }
      const delay = Math.max(0, (t - this.ctx.currentTime) * 1000);
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('seq:step', { detail: { step: i, hits } }));
        hits.forEach((h) => window.dispatchEvent(new CustomEvent('beat', { detail: { type: h } })));
      }, delay);
    }

    setBpm(v) { this.bpm = v; }

    // Anteprima veloce di una traccia (hover sulla tracklist): una frase di campane
    preview(id) {
      if (!this.ctx || this.playing) return;
      const pr = PRESETS[id]; if (!pr) return;
      const t0 = this.ctx.currentTime + 0.02; const s16 = 60 / pr.bpm / 4;
      let k = 0;
      pr.bell.forEach((on, i) => { if (on && k < 4) { this.bell(t0 + i * s16, ROOT + 24 + pr.melody[i]); k++; } });
    }
  }

  window.Sound = new SoundEngine();
})();
