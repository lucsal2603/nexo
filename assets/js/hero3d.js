/* ==========================================================================
   Hero 3D: wordmark cromato ad arco con scintille e polvere, bloom in
   post-produzione. Il canvas sta sopra la foto delle scale (che è
   un'immagine della pagina) con mix-blend-mode: screen, come in Ascension:
   il fondo nero sparisce e restano il cromo e i bagliori.
   - all'ingresso: la camera parte vicina e si allontana ("dezoom")
     mentre le lettere arrivano dal fondo una dopo l'altra;
   - allo scroll: le lettere si aprono e salgono via;
   - segue il puntatore.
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

  const DPR = Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.75);
  renderer.setPixelRatio(DPR);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0, 0, 0); // nero puro: con la fusione screen diventa trasparente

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

  const radial = (inner, outer, stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, inner, 128, 128, outer);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };

  // ---------- Polvere attorno al wordmark ----------
  const DUST = isMobile ? 120 : 220;
  const dGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(DUST * 3);
  const dSeed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * W * 2;
    dPos[i * 3 + 1] = -2.3 + Math.random() * 4.6;
    dPos[i * 3 + 2] = -3 + Math.random() * 4;
    dSeed[i] = Math.random();
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dotTex = radial(0, 128, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.3)'], [1, 'rgba(0,0,0,0)']]);
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ map: dotTex, size: 0.028, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, color: '#dfe0ff' }));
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
  const fly = { x: 5.5, y: 2.2 };
  let lastW = window.innerWidth;
  const fit = () => {
    const a = window.innerWidth / window.innerHeight;
    camera.aspect = a; camera.updateProjectionMatrix();
    const halfT = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // come in Ascension: il wordmark occupa circa metà larghezza su desktop, quasi tutta su mobile
    const frac = a >= 1 ? 0.52 : 0.86;
    baseZ = (W * 1.06) / (frac * 2 * halfT * a);
    // poco sopra il centro dello schermo, con la parte bassa sopra l'inizio della foto
    // desktop: poco sopra il centro come in Ascension; telefono: esattamente al centro dello schermo
    wordGroup.position.y = a >= 1 ? halfT * baseZ * 0.1 : -0.21;
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    bloom.setSize(window.innerWidth * (isMobile ? 0.5 : 1), window.innerHeight * (isMobile ? 0.5 : 1));
    // di quanto devono allontanarsi le lettere per uscire davvero dallo schermo
    fly.x = Math.max(5.5, halfT * baseZ * a * 2.3);
    fly.y = Math.max(2.2, halfT * baseZ * 1.5);
  };
  fit();
  // sul telefono la barra degli indirizzi cambia solo l'altezza: si ignora, così non scatta
  window.addEventListener('resize', () => {
    if (isMobile && window.innerWidth === lastW) return;
    lastW = window.innerWidth; fit();
  });

  // ---------- Stato animato (guidato da GSAP) ----------
  const S = {
    intro: 0,   // 0 = camera dentro la luce, 1 = inquadratura finale
    scroll: 0,  // avanzamento dello scroll nell'hero
    pulse: 0,   // riserva per un'eventuale luce a impulsi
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
    // dezoom d'ingresso, poi allo scroll la camera avanza appena mentre le lettere volano via
    const z = lerp(lerp(baseZ * 0.3, baseZ, S.intro), baseZ * 0.8, ep);
    camera.position.set(pointer.sx * 0.35 * (1 - p), -pointer.sy * 0.18 * (1 - p), z);
    camera.lookAt(0, 0, -2);

    // lettere
    letters.forEach((m) => {
      const { home, u, i } = m.userData;
      const e = m.userData.enter;
      const float = Math.sin(t * 0.8 + i * 0.6) * 0.03;
      const spread = easeIn(Math.min(1, p * 1.4));
      m.position.set(
        home.x + u * spread * fly.x,
        lerp(home.y - 2.5, home.y, e) + float + spread * fly.y * (1 + Math.abs(u) * 0.7),
        lerp(home.z - 9, home.z, e) + spread * 2.5,
      );
      m.rotation.set(
        lerp(-1.4, 0, e) + pointer.sy * 0.08 - spread * 0.6,
        pointer.sx * 0.22 + u * spread * 1.2,
        u * spread * 0.4,
      );
    });

    const pulse = S.pulse;
    bloom.strength = 0.5 + pulse * 0.4 + p * 0.6;
    bloom.radius = 0.5 + p * 0.25;

    // polvere che sale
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
