# NEXO Events & Media, sito

Sito statico, senza build: basta servire la cartella.

```bash
python3 -m http.server 8000
```

Poi aprire http://localhost:8000 (va servito via http: aperto con doppio clic, il modulo 3D non parte).

## Struttura
- `index.html`: contenuti (Private, Business, DNA, Console, Academy, Contatti)
- `assets/css/style.css`: stile; i colori del brand sono in `:root` (blu del logo `#0265fc`)
- `assets/js/logo.js`: logo NEXO in SVG e animazione d'apertura
- `assets/js/main.js`: regia delle animazioni (GSAP, ScrollTrigger, SplitText, Lenis)
- `assets/js/hero3d.js`: wordmark cromato 3D dell'hero (sta sopra la foto delle scale con fusione screen, come in Ascension)
- `assets/js/audio.js`: synth WebAudio e console a 16 passi
- `assets/js/stage.js`: foto dei riquadri (o luci da palco generative se manca la foto)
- `assets/img/`: foto ridimensionate per il web
- `vendor/`: librerie in locale (GSAP 3.13+, Lenis, Three.js)

Dati mancanti e cose da confermare: vedi `DA-VERIFICARE.md`.
