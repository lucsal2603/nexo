# Notturno, sito EP

Sito statico, senza build: basta servire la cartella.

```bash
python3 -m http.server 8000
```

Poi aprire http://localhost:8000. (Va servito via http: aperto con doppio clic, il modulo 3D non parte.)

## Struttura
- `index.html`: contenuti e struttura
- `assets/css/style.css`: stile (token in `:root`)
- `assets/js/main.js`: regia delle animazioni (GSAP, ScrollTrigger, SplitText, Lenis)
- `assets/js/hero3d.js`: scena Three.js dell'hero (wordmark cromato, varco di luce, bloom)
- `assets/js/audio.js`: synth WebAudio e sequencer a 16 passi
- `assets/js/stage.js`: foto/video dei riquadri, o luci da palco generative se mancano
- `vendor/`: librerie copiate in locale (GSAP 3.13+, Lenis, Three.js)
- `assets/fonts/`: Archivo variabile (larghezza e peso) e la versione JSON per il 3D

Dati mancanti: vedi `DA-VERIFICARE.md`.
