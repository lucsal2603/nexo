# NEXO Events & Media

Sito statico, nessuna build.

```bash
python3 -m http.server 8000
```

Va aperto via http (non come file), altrimenti il modulo ES di Three.js non si carica.

- `index.html` – contenuti
- `assets/css/style.css` – stile, colori in `:root`
- `assets/js/main.js` – animazioni (GSAP, ScrollTrigger, SplitText, Lenis)
- `assets/js/logo.js` – logo SVG e animazione del loader
- `assets/js/hero3d.js` – wordmark 3D dell'hero (Three.js)
- `vendor/` – librerie in locale (GSAP 3.15, Lenis, Three.js)

Cose ancora da confermare col cliente: `DA-VERIFICARE.md`.
