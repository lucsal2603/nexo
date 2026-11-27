/* ==========================================================================
   Hero 3D: wordmark cromato ad arco sopra la foto principale (le scale che
   salgono verso la porta di luce), polvere nel fascio e scintille.
   Se la foto manca, al suo posto c'è un varco di luce costruito in 3D.
   Bloom in post-produzione.
   - all'ingresso: la camera parte dentro la luce e si allontana ("dezoom")
     mentre le lettere arrivano dal fondo una dopo l'altra;
   - allo scroll: le lettere si aprono e la camera attraversa il varco;
   - segue il puntatore e pulsa sui beat del sequencer.
   ========================================================================== */
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(max-width: 900px)').matches;

function fail() {
  document.documentElement.classList.add('no-webgl');
  window.__heroReady = true;
  window.dispatchEvent(new Event('hero:ready'));
}

async function init() {
  const canvas = document.getElementById('gl');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { fail(); return; }

  const DPR = Math.min(window.devicePixelRatio || 1, isMobile ? 1.3 : 1.75);
  renderer.setPixelRatio(DPR);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const BG = new THREE.Color('#121314');
  const scene = new THREE.Scene();
  scene.background = BG;
  scene.fog = new THREE.Fog(BG, 9, 26);

  const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.05, 80);

  // ---------- Ambiente per i riflessi del cromo: stanza buia con strisce di luce ----------
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  // Cupola con gradiente: cielo lavanda luminoso, orizzonte netto, terra scura.
  // È il riflesso classico del cromo: metà alta chiara, metà bassa scura.
  envScene.add(new THREE.Mesh(
    new THREE.SphereGeometry(20, 64, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vP;
        void main(){
          float y = vP.y;
          vec3 sky = mix(vec3(0.12, 0.25, 0.62), vec3(1.0, 1.06, 1.22), smoothstep(0.02, 0.75, y));
          vec3 ground = mix(vec3(0.015, 0.015, 0.025), vec3(0.09, 0.09, 0.15), smoothstep(-0.05, -0.9, y));
          vec3 c = mix(ground, sky, smoothstep(-0.01, 0.015, y));
          c += vec3(2.6) * exp(-pow((y - 0.03) * 70.0, 2.0));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  ));
  const strip = (w, h, color, intensity, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(...pos); m.rotation.set(...rot); envScene.add(m);
  };
  strip(0.6, 12, '#ffffff', 2.5, [-4, 2, 9], [0, Math.PI, 0]);
  strip(0.4, 12, '#5f95ff', 2.2, [5, 2, 8], [0, Math.PI, 0]);
  strip(14, 0.8, '#ffffff', 2.0, [0, 9, 0], [Math.PI / 2, 0, 0]);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;

  // ---------- Wordmark ----------
  const word = (document.documentElement.dataset.wordmark || 'NOTTURNO').toUpperCase();
  let font;
  try { font = await new FontLoader().loadAsync('assets/fonts/archivo-black.typeface.json'); } catch (e) { fail(); return; }

  const chrome = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d6e3ff'), metalness: 1, roughness: 0.06,
    clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.25,
    iridescence: 0.2, iridescenceIOR: 1.4,
  });

  const SIZE = 1.25, CONDENSE = 0.8;
  const TRACK = word.length <= 5 ? 0.09 : -0.035; // le parole corte respirano di più
  const res = font.data.resolution;
  const letters = [];
  const glyphW = [...word].map((ch) => ((font.data.glyphs[ch] || font.data.glyphs['?'] || { ha: 600 }).ha / res) * SIZE * CONDENSE + TRACK);
  const W = glyphW.reduce((a, b) => a + b, 0) - TRACK;
  const capH = SIZE * 0.72;
  const wordGroup = new THREE.Group();
  scene.add(wordGroup);

  let cursor = -W / 2;
  [...word].forEach((ch, idx) => {
    if (ch === ' ') { cursor += glyphW[idx]; return; }
    let geo = new TextGeometry(ch, {
      font, size: SIZE, depth: 0.22, curveSegments: 10,
      bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.045, bevelSegments: 6,
    });
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      // coordinate globali, poi deformazione ad arco
      const gx = pos.getX(i) * CONDENSE + cursor;
      const u = THREE.MathUtils.clamp(gx / (W / 2), -1.1, 1.1);
      const bend = 1 - u * u;
      const y = pos.getY(i) - capH / 2;
      pos.setXYZ(
        i,
        gx * (1 + 0.04 * bend),
        y * (1 + 0.42 * bend) + 0.42 * bend,
        pos.getZ(i) - 0.17 - 1.1 * u * u,
      );
    }
    // normali morbide dopo la deformazione: effetto cromo "gonfio"
    geo.deleteAttribute('normal');
    geo.deleteAttribute('uv');
    geo = mergeVertices(geo, 1e-4);
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    const c = new THREE.Vector3(); geo.boundingBox.getCenter(c);
    geo.translate(-c.x, -c.y, -c.z);
    const mesh = new THREE.Mesh(geo, chrome);
    mesh.position.copy(c);
    mesh.userData = { home: c.clone(), u: c.x / (W / 2), i: idx };
    wordGroup.add(mesh);
    letters.push(mesh);
    cursor += glyphW[idx];
  });
  wordGroup.position.y = 0.55;

  // ---------- Varco di luce ----------
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, -1.15, -3.2);
  scene.add(portalGroup);

  const PORTAL_H = 2.3, PORTAL_W = 1.05;
  const portalMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.7), toneMapped: false });
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(PORTAL_W, PORTAL_H), portalMat);
  portal.position.y = PORTAL_H / 2 - 1.2;
  portalGroup.add(portal);

  // Foto vera dell'artista nel varco, se presente (data-hero-photo su <html>)
  const heroPhoto = document.documentElement.dataset.heroPhoto;
  if (heroPhoto) {
    new THREE.TextureLoader().load(heroPhoto, (tx) => {
      tx.colorSpace = THREE.SRGBColorSpace;
      portalMat.map = tx; portalMat.color.setScalar(1.3); portalMat.needsUpdate = true;
    });
  }

  const radial = (inner, outer, stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, inner, 128, 128, outer);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };

  const glowTex = radial(0, 128, [[0, 'rgba(225,226,255,0.55)'], [0.3, 'rgba(170,175,255,0.14)'], [1, 'rgba(0,0,0,0)']]);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.set(2.6, 3.6, 1);
  glow.position.set(0, portal.position.y, -0.05);
  portalGroup.add(glow);

  // Lama di luce sul pavimento
  const fan = document.createElement('canvas'); fan.width = 256; fan.height = 512;
  const fg = fan.getContext('2d');
  const lg = fg.createLinearGradient(0, 0, 0, 512);
  lg.addColorStop(0, 'rgba(235,236,255,0.95)'); lg.addColorStop(0.5, 'rgba(190,195,255,0.25)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
  fg.fillStyle = lg;
  fg.beginPath(); fg.moveTo(98, 0); fg.lineTo(158, 0); fg.lineTo(256, 512); fg.lineTo(0, 512); fg.closePath(); fg.fill();
  const fanTex = new THREE.CanvasTexture(fan); fanTex.colorSpace = THREE.SRGBColorSpace;
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7), new THREE.MeshBasicMaterial({ map: fanTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.4 }));
  spill.rotation.x = -Math.PI / 2;
  spill.position.set(0, -1.199, 3.5);
  portalGroup.add(spill);

  // Pavimento lucido
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshBasicMaterial({ color: '#0c0c0e' }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.36;
  scene.add(floor);

  // Muro scuro con il varco (quattro pannelli attorno all'apertura)
  const wallMat = new THREE.MeshBasicMaterial({ color: '#111214' });
  const wall = new THREE.Group();
  const panel = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat); m.position.set(x, y, 0); wall.add(m); };
  const top = portal.position.y + PORTAL_H / 2, bottom = portal.position.y - PORTAL_H / 2;
  panel(40, 20, 0, top + 10);
  panel(20, PORTAL_H + 0.01, -(PORTAL_W / 2 + 10), portal.position.y);
  panel(20, PORTAL_H + 0.01, PORTAL_W / 2 + 10, portal.position.y);
  panel(40, 4, 0, bottom - 2);
  wall.position.z = 0.002;
  portalGroup.add(wall);

  // ---------- Foto principale a tutto schermo ----------
  // La porta di luce della foto: centro e altezza in coordinate dell'immagine (0-1 dall'alto)
  const DOOR = { u: 0.5, v: 0.37 };
  const BG_Z = -10;
  let bg = null, bgAspect = 16 / 9;
  const heroBg = document.documentElement.dataset.heroBg;
  if (heroBg) {
    const tx = await new THREE.TextureLoader().loadAsync(heroBg).catch(() => null);
    if (tx) {
      tx.colorSpace = THREE.SRGBColorSpace;
      bgAspect = tx.image.width / tx.image.height;
      bg = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.ShaderMaterial({
          uniforms: { map: { value: tx }, uPulse: { value: 0 }, uBoost: { value: 0.45 } },
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `uniform sampler2D map; uniform float uPulse; uniform float uBoost; varying vec2 vUv;
            void main(){
              vec3 c = texture2D(map, vUv).rgb;
              float l = dot(c, vec3(0.299, 0.587, 0.114));
              // solo le luci forti (la porta) superano la soglia del bloom
              c *= 1.0 + (uBoost + uPulse * 0.8) * smoothstep(0.55, 0.95, l);
              c = mix(c, c * vec3(0.92, 0.97, 1.08), 0.6);
              // bordi sfumati nel colore della pagina (serve quando lo schermo è verticale)
              float f = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x) * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
              c = mix(vec3(0.0052, 0.0056, 0.0075), c, f);
              gl_FragColor = vec4(c, 1.0);
            }`,
          depthWrite: false,
        }),
      );
      bg.position.z = BG_Z;
      scene.add(bg);
      portalGroup.visible = false;
      floor.visible = false;
    }
  }
  const door = new THREE.Vector3(0, portal.position.y + portalGroup.position.y, portalGroup.position.z);

  // ---------- Polvere nel fascio ----------
  const DUST = isMobile ? 220 : 420;
  const dGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(DUST * 3);
  const dSeed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 3.4;
    dPos[i * 3 + 1] = -2.3 + Math.random() * 4.5;
    dPos[i * 3 + 2] = -3 + Math.random() * 6.5;
    dSeed[i] = Math.random();
  }
  if (bg) {
    for (let i = 0; i < DUST; i++) {
      dPos[i * 3] = (Math.random() - 0.5) * 5;
      dPos[i * 3 + 1] = -3 + Math.random() * 6;
      dPos[i * 3 + 2] = BG_Z + 2 + Math.random() * 8;
    }
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dotTex = radial(0, 128, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.3)'], [1, 'rgba(0,0,0,0)']]);
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ map: dotTex, size: 0.03, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, color: '#dfe0ff' }));
  scene.add(dust);

  // ---------- Scintille a quattro punte sugli spigoli del cromo ----------
  const sc = document.createElement('canvas'); sc.width = sc.height = 256;
  const sg = sc.getContext('2d');
  sg.translate(128, 128);
  const core = sg.createRadialGradient(0, 0, 0, 0, 0, 40);
  core.addColorStop(0, 'rgba(255,255,255,1)'); core.addColorStop(1, 'rgba(255,255,255,0)');
  sg.fillStyle = core; sg.fillRect(-128, -128, 256, 256);
  [[1, 128, 7], [0.55, 70, 4]].forEach(([a, len, wd], k) => {
    sg.save(); sg.rotate(k * Math.PI / 4);
    for (let r = 0; r < 4; r++) {
      sg.rotate(Math.PI / 2);
      const ray = sg.createLinearGradient(0, 0, 0, len);
      ray.addColorStop(0, `rgba(255,255,255,${a})`); ray.addColorStop(1, 'rgba(255,255,255,0)');
      sg.fillStyle = ray;
      sg.beginPath(); sg.moveTo(-wd, 0); sg.lineTo(0, len); sg.lineTo(wd, 0); sg.closePath(); sg.fill();
    }
    sg.restore();
  });
  const sparkTex = new THREE.CanvasTexture(sc); sparkTex.colorSpace = THREE.SRGBColorSpace;
  const sparks = [];
  const sparkSpots = [[-0.98, 0.95], [0.97, 0.9], [-0.35, 1.25], [0.42, 1.2], [0.05, -0.1], [-0.7, -0.15]];
  sparkSpots.forEach(([u, v], k) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, color: new THREE.Color(1.6, 1.6, 1.8), toneMapped: false }));
    const x = u * W / 2;
    const bend = 1 - u * u;
    s.position.set(x, (v - 0.5) * capH * (1 + 0.42 * bend) + 0.42 * bend, 0.3 - 1.1 * u * u);
    s.userData = { base: 0.55 + Math.random() * 0.5, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.2, k };
    s.scale.setScalar(0);
    wordGroup.add(s); sparks.push(s);
  });

  // ---------- Post-produzione ----------
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(DPR);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.55, 0.55, 1.15);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---------- Inquadratura responsive ----------
  let baseZ = 9;
  const fit = () => {
    const a = window.innerWidth / window.innerHeight;
    camera.aspect = a; camera.updateProjectionMatrix();
    const half = THREE.MathUtils.degToRad(camera.fov / 2);
    const needed = (W * (a < 1 ? 0.56 : 0.62)) / (Math.tan(half) * a);
    baseZ = Math.max(bg ? 12 : 9, needed);
    scene.fog.near = baseZ - 1; scene.fog.far = baseZ + 18;
    const halfT = Math.tan(half);
    if (bg) {
      // la foto copre sempre lo schermo (con margine per il movimento del mouse)
      const visH = 2 * halfT * (baseZ - BG_Z);
      // orizzontale: la foto copre lo schermo; verticale: resta intera in larghezza
      // per buona parte, centrata, e sfuma nel nero
      const ph = a >= 1 ? Math.max(visH, (visH * a) / bgAspect) * 1.12 : Math.max((visH * a * 2.1) / bgAspect, visH * 0.5);
      bg.scale.set(ph * bgAspect, ph, 1);
      door.set((DOOR.u - 0.5) * ph * bgAspect, (0.5 - DOOR.v) * ph, BG_Z);
      // il wordmark sta sopra la porta, come una scritta sul muro
      wordGroup.position.y = halfT * baseZ * 0.3;
    }
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    bloom.setSize(window.innerWidth, window.innerHeight);
  };
  fit();
  window.addEventListener('resize', fit);

  // ---------- Stato animato (guidato da GSAP) ----------
  const S = {
    intro: 0,   // 0 = camera dentro la luce, 1 = inquadratura finale
    scroll: 0,  // avanzamento dello scroll nell'hero
    pulse: 0,   // impulso dai beat
    sparkle: 0,
  };
  letters.forEach((m) => {
    m.userData.enter = 0;
    m.position.set(m.userData.home.x, m.userData.home.y - 2.5, m.userData.home.z - 9);
    m.rotation.set(-1.4, 0, 0);
  });

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  window.addEventListener('beat', (e) => {
    const t = e.detail.type;
    if (t === 'kick') S.pulse = 1;
    if (t === 'bell') S.sparkle = 1;
  });

  const gsap = window.gsap;

  const enter = () => {
    if (reduced) {
      S.intro = 1; letters.forEach((m) => (m.userData.enter = 1));
      return;
    }
    gsap.to(S, { intro: 1, duration: 3.2, ease: 'expo.out' });
    const order = letters.slice().sort((a, b) => Math.abs(a.userData.u) - Math.abs(b.userData.u));
    order.forEach((m, k) => {
      gsap.to(m.userData, { enter: 1, duration: 2.1, delay: 0.25 + k * 0.07, ease: 'expo.out' });
    });
  };
  if (window.__siteEntered) enter(); else window.addEventListener('site:enter', enter, { once: true });

  // Scroll: la camera entra nel varco (avanzamento dal trigger dell'hero in main.js)
  S.scroll = window.__heroProgress || 0;
  window.addEventListener('hero:progress', (e) => { S.scroll = e.detail; });

  // Disegna solo quando serve
  let active = true;
  window.addEventListener('hero:visible', (e) => { active = e.detail; if (active) tick(); });

  const t0 = performance.now();
  const lerp = THREE.MathUtils.lerp;
  const easeIn = (x) => x * x * x;

  function tick() {
    if (!active) return;
    requestAnimationFrame(tick);
    const t = (performance.now() - t0) / 1000;
    const p = S.scroll;
    pointer.sx = lerp(pointer.sx, pointer.x, 0.05);
    pointer.sy = lerp(pointer.sy, pointer.y, 0.05);

    // camera: dezoom d'ingresso + volo nel varco
    const ep = easeIn(p);
    if (bg) {
      // si parte dentro la porta di luce della foto e si torna indietro; allo scroll si rientra
      const z0 = lerp(door.z + 1.1, baseZ, S.intro);
      const z = lerp(z0, door.z + 0.55, ep);
      const k = 1 - Math.max(S.intro * (1 - ep), 0);
      const eyeY = wordGroup.position.y * 0.55;
      const cx = lerp(0, door.x, k) + pointer.sx * 0.3 * (1 - p);
      const cy = lerp(eyeY, door.y, k) - pointer.sy * 0.15 * (1 - p);
      camera.position.set(cx, cy, z);
      camera.lookAt(cx, cy, BG_Z);
    } else {
      const introZ = lerp(-2.6, baseZ, S.intro);
      const flyZ = lerp(introZ, -3.05, ep);
      camera.position.set(
        pointer.sx * 0.35 * (1 - p),
        lerp(lerp(-0.7, 0.25, S.intro), -0.05, p) - pointer.sy * 0.18 * (1 - p),
        flyZ,
      );
      camera.lookAt(0, lerp(-0.1, -0.08, p), -4);
    }

    // lettere
    letters.forEach((m) => {
      const { home, u, i } = m.userData;
      const e = m.userData.enter;
      const float = Math.sin(t * 0.8 + i * 0.6) * 0.03;
      const spread = easeIn(Math.min(1, p * 1.4));
      m.position.set(
        home.x + u * spread * 5.5,
        lerp(home.y - 2.5, home.y, e) + float + spread * (2.2 + Math.abs(u) * 1.5),
        lerp(home.z - 9, home.z, e) + spread * 2.5,
      );
      m.rotation.set(
        lerp(-1.4, 0, e) + pointer.sy * 0.08 - spread * 0.6,
        pointer.sx * 0.22 + u * spread * 1.2,
        u * spread * 0.4,
      );
    });

    // varco e luce
    const pulse = S.pulse;
    portalMat.color.setRGB(2.4 + pulse * 1.2, 2.4 + pulse * 1.2, 2.7 + pulse * 1.3);
    if (portalMat.map) portalMat.color.setScalar(1.2 + pulse * 0.4);
    glow.material.opacity = 0.6 + pulse * 0.3 + Math.sin(t * 1.3) * 0.05;
    spill.material.opacity = 0.32 + pulse * 0.25;
    if (bg) bg.material.uniforms.uPulse.value = pulse;
    bloom.strength = 0.45 + pulse * 0.35 + p * 1.4;
    bloom.radius = 0.5 + p * 0.35;
    renderer.toneMappingExposure = 0.95 + p * 0.9;

    // polvere che sale nel fascio
    const arr = dGeo.attributes.position.array;
    for (let i = 0; i < DUST; i++) {
      arr[i * 3 + 1] += 0.0025 + dSeed[i] * 0.003;
      arr[i * 3] += Math.sin(t * 0.5 + dSeed[i] * 20) * 0.0012;
      if (arr[i * 3 + 1] > 2.4) arr[i * 3 + 1] = -2.3;
    }
    dGeo.attributes.position.needsUpdate = true;

    // scintille
    sparks.forEach((s) => {
      const d = s.userData;
      const tw = Math.pow(Math.max(0, Math.sin(t * d.sp + d.ph)), 6);
      const k = (tw * d.base + S.sparkle * (0.7 + (d.k % 2) * 0.3)) * S.intro * (1 - p);
      s.scale.setScalar(k * 0.55);
      s.material.rotation = t * 0.2 + d.ph;
    });

    S.pulse *= 0.9;
    S.sparkle *= 0.93;
    composer.render();
  }

  tick();
  window.__heroReady = true;
  window.dispatchEvent(new Event('hero:ready'));
}

init().catch((e) => { console.error(e); fail(); });
