/* ==========================================================
   SFONDO ANIMATO – "Frontiera Stellare" per Infinity Space
   Pixel art simulata su Canvas 2D: nebulose, stelle in parallasse,
   pianeta con anello e luna, antico portale, navi, stelle cadenti.
   Nessun video né file esterni: tutto è generato dal codice.
   ========================================================== */
(() => {
    "use strict";

    const canvas = document.getElementById("sfondoCanvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    const ridotto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---------- Palette (scura, con blu, viola, arancione e verde fosforescente) ----------
    const COL = {
        base: [5, 3, 10],
        violaScuro: [42, 18, 89],
        blu: [12, 30, 78],
        stellaBianca: "#e8e4ff",
        stellaBlu: "#8fb4ff",
        stellaViola: "#b98cff",
        stellaArancio: "#ff9a3c",
        verde: "#4dff88",
        arancio: "#ff8a2a",
        viola: "#a35cff"
    };

    // ---------- Parametri ----------
    const FPS = 30;                 // ritmo "retrò" e basso consumo
    let PX = 4;                     // dimensione di un pixel logico sullo schermo
    let W = 0, H = 0;               // dimensioni del buffer a bassa risoluzione
    let scrollY = 0;

    let nebulosa, pianeta, stelle, polvere, navi, cadenti, tempo;
    let prossimaNave, prossimaCadente;

    // ---------- Utilità ----------
    function mulberry32(seme) {
        return function () {
            seme |= 0; seme = (seme + 0x6D2B79F5) | 0;
            let t = Math.imul(seme ^ (seme >>> 15), 1 | seme);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function hash(x, y, seme) {
        let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seme, 1442695041);
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    }

    function rumore(x, y, seme) {
        const xi = Math.floor(x), yi = Math.floor(y);
        const xf = x - xi, yf = y - yi;
        const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
        const a = hash(xi, yi, seme), b = hash(xi + 1, yi, seme);
        const c = hash(xi, yi + 1, seme), d = hash(xi + 1, yi + 1, seme);
        return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }

    function fbm(x, y, seme) {
        let somma = 0, ampiezza = 0.5, frequenza = 1;
        for (let i = 0; i < 4; i++) {
            somma += rumore(x * frequenza, y * frequenza, seme + i) * ampiezza;
            ampiezza *= 0.5;
            frequenza *= 2;
        }
        return somma;
    }

    // Matrice di Bayer 4x4: dà l'effetto "dithering" tipico della pixel art
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);

    function pixel(colore, x, y, w = 1, h = 1) {
        ctx.fillStyle = colore;
        ctx.fillRect(Math.round(x), Math.round(y), w, h);
    }

    // ---------- Nebulosa (generata una sola volta per dimensione) ----------
    function creaNebulosa() {
        const off = document.createElement("canvas");
        off.width = W; off.height = H;
        const c = off.getContext("2d");
        const img = c.createImageData(W, H);
        const LIVELLI = 4;

        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const viola = fbm(x / 80, y / 80, 11);
                const blu = fbm(x / 110 + 40, y / 110, 23);
                const calda = fbm(x / 60 + 90, y / 60, 37);

                const dither = BAYER[(y & 3) * 4 + (x & 3)] * 0.9;
                const qV = Math.max(0, Math.floor(Math.max(0, viola - 0.46) * 5 * LIVELLI + dither + 0.5)) / LIVELLI;
                const qB = Math.max(0, Math.floor(Math.max(0, blu - 0.5) * 5 * LIVELLI + dither + 0.5)) / LIVELLI;
                // un lieve riflesso arancione, solo nei punti più densi
                const qA = calda > 0.68 ? Math.max(0, Math.floor((calda - 0.68) * 6 * LIVELLI + dither + 0.5)) / LIVELLI * 0.5 : 0;

                // leggero gradiente verticale
                const g = y / H;
                let r = COL.base[0] + g * 3;
                let gr = COL.base[1] + g * 2;
                let b = COL.base[2] + g * 14;

                r += (COL.violaScuro[0] - COL.base[0]) * Math.min(qV, 1) + (COL.blu[0] - COL.base[0]) * Math.min(qB, 1) + 40 * qA;
                gr += (COL.violaScuro[1] - COL.base[1]) * Math.min(qV, 1) + (COL.blu[1] - COL.base[1]) * Math.min(qB, 1) + 14 * qA;
                b += (COL.violaScuro[2] - COL.base[2]) * Math.min(qV, 1) + (COL.blu[2] - COL.base[2]) * Math.min(qB, 1) + 2 * qA;

                const i = (y * W + x) * 4;
                img.data[i] = Math.min(255, r);
                img.data[i + 1] = Math.min(255, gr);
                img.data[i + 2] = Math.min(255, b);
                img.data[i + 3] = 255;
            }
        }
        c.putImageData(img, 0, 0);
        return off;
    }

    // ---------- Pianeta con anello (sprite pre-renderizzato) ----------
    function creaPianeta() {
        const r = Math.round(Math.max(20, Math.min(54, Math.min(W, H) * 0.15)));
        const rx = r * 1.85, ry = r * 0.5, ang = -0.32;
        const lato = Math.ceil(rx * 2 + 6);
        const off = document.createElement("canvas");
        off.width = lato; off.height = lato;
        const c = off.getContext("2d");
        const cx = lato / 2, cy = lato / 2;
        const cosA = Math.cos(ang), sinA = Math.sin(ang);

        // fasce del pianeta (viola/arancione, ispirate a un gigante gassoso)
        const fasce = ["#2a1259", "#3b1a7e", "#5b2bb5", "#8b3dff", "#b983ff"];
        const calde = ["#4a1d12", "#7a2d10", "#b8471a", "#ff8a2a", "#ffc27a"];

        const inAnello = (x, y) => {
            const u = x * cosA + y * sinA;
            const v = -x * sinA + y * cosA;
            const e = (u / rx) * (u / rx) + (v / ry) * (v / ry);
            return { dentro: e >= 0.52 && e <= 1, davanti: v > 0, e };
        };

        const disegnaAnello = (davanti) => {
            for (let y = -ry * 2 - 6; y <= ry * 2 + 6; y++) {
                for (let x = -rx - 2; x <= rx + 2; x++) {
                    const a = inAnello(x, y);
                    if (!a.dentro || a.davanti !== davanti) continue;
                    const banda = Math.floor(a.e * 9) % 3;
                    c.fillStyle = ["#6b4fa8", "#3d2a73", "#9a7bd6"][banda];
                    c.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
                }
            }
        };

        disegnaAnello(false); // metà dell'anello dietro al pianeta

        for (let y = -r; y <= r; y++) {
            for (let x = -r; x <= r; x++) {
                if (x * x + y * y > r * r) continue;
                const nx = x / r, ny = y / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
                // luce da in alto a sinistra
                let luce = nx * -0.55 + ny * -0.55 + nz * 0.62;
                const banda = Math.sin(ny * 9 + fbm(x / 14, y / 14, 5) * 4) * 0.12;
                luce = Math.max(0, Math.min(0.999, luce + banda + BAYER[(y & 3) * 4 + (x & 3) + 0 & 15] * 0.1));
                const livello = Math.floor(luce * 5);
                const calda = Math.sin(ny * 6 + 1.3 + fbm(x / 20, y / 20, 9) * 3) > 0.35;
                c.fillStyle = (calda ? calde : fasce)[livello];
                c.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
            }
        }

        disegnaAnello(true); // metà davanti
        return { img: off, r, rx, ry, lato };
    }

    // ---------- Stelle (3 livelli di profondità) ----------
    function creaStelle() {
        const rnd = mulberry32(7);
        const quante = Math.round(W * H / 190);
        const lista = [];
        for (let i = 0; i < quante; i++) {
            const p = rnd();
            const livello = p < 0.6 ? 0 : p < 0.9 ? 1 : 2;
            const c = rnd();
            lista.push({
                x: rnd() * W,
                y: rnd() * H,
                livello,
                vel: [1.2, 3, 6][livello],              // pixel al secondo (scorrimento verso sinistra)
                fase: rnd() * 6.28,
                ritmo: 1 + rnd() * 2.5,
                colore: c < 0.55 ? COL.stellaBianca : c < 0.8 ? COL.stellaBlu : c < 0.93 ? COL.stellaViola : COL.stellaArancio
            });
        }
        return lista;
    }

    function creaPolvere() {
        const rnd = mulberry32(21);
        return Array.from({ length: Math.round(W * H / 2600) }, () => ({
            x: rnd() * W, y: rnd() * H,
            vx: -2 - rnd() * 4, vy: (rnd() - 0.5) * 2,
            fase: rnd() * 6.28
        }));
    }

    // ---------- Navi (sprite semplice) ----------
    const NAVE = [
        "..bb....",
        ".baab...",
        "baaaacc.",
        ".baab...",
        "..bb...."
    ];
    const COLORI_NAVE = { a: "#9fb3ff", b: "#4a3a8a", c: "#4dff88" };

    function nuovaNave() {
        const verso = Math.random() < 0.5 ? 1 : -1;
        const veloce = Math.random() < 0.3;
        navi.push({
            x: verso === 1 ? -12 : W + 12,
            y: H * (0.12 + Math.random() * 0.7),
            verso,
            vel: (veloce ? 34 : 18) + Math.random() * 8,
            ondulazione: Math.random() * 6.28,
            scia: []
        });
    }

    function nuovaCadente() {
        const verso = Math.random() < 0.5 ? 1 : -1;
        cadenti.push({
            x: verso === 1 ? Math.random() * W * 0.6 : W * 0.4 + Math.random() * W * 0.6,
            y: Math.random() * H * 0.4,
            vx: verso * (90 + Math.random() * 60),
            vy: 40 + Math.random() * 30,
            vita: 0
        });
    }

    // ---------- Disegno degli elementi ----------
    function disegnaStelle(livelli) {
        const offY = scrollY / PX;
        for (const s of stelle) {
            if (!livelli.includes(s.livello)) continue;
            const parallasse = [0.02, 0.05, 0.1][s.livello];
            const x = ((s.x - tempo * s.vel) % W + W) % W;
            const y = (((s.y - offY * parallasse) % H) + H) % H;
            const luce = 0.55 + 0.45 * Math.sin(tempo * s.ritmo + s.fase);
            ctx.globalAlpha = s.livello === 0 ? 0.35 + luce * 0.3 : 0.4 + luce * 0.6;
            pixel(s.colore, x, y);
            if (s.livello === 2 && luce > 0.8) {
                // stella grande: croce luminosa
                ctx.globalAlpha = 0.45;
                pixel(s.colore, x - 1, y); pixel(s.colore, x + 1, y);
                pixel(s.colore, x, y - 1); pixel(s.colore, x, y + 1);
            }
        }
        ctx.globalAlpha = 1;
    }

    function disegnaPianeta() {
        const portrait = H > W;
        const cx = W * (portrait ? 0.8 : 0.93) + Math.sin(tempo * 0.05) * 2;
        const cy = H * (portrait ? 0.14 : 0.17) - scrollY / PX * 0.03 + Math.cos(tempo * 0.07) * 1.5;
        const p = pianeta;
        ctx.drawImage(p.img, Math.round(cx - p.lato / 2), Math.round(cy - p.lato / 2));

        // piccola luna in orbita (passa davanti e dietro)
        const a = tempo * 0.35;
        const mx = cx + Math.cos(a) * p.rx * 1.15;
        const my = cy + Math.sin(a) * p.ry * 1.6 - 4;
        const davanti = Math.sin(a) > 0;
        if (davanti || Math.hypot(mx - cx, my - cy) > p.r) {
            pixel("#c9c3e8", mx, my, 3, 3);
            pixel("#5d5588", mx + 2, my + 1, 1, 2);
            pixel("#ffffff", mx, my, 1, 1);
        }
    }

    // Antico portale: anello rotante con punti arancioni e viola, vortice interno
    function disegnaPortale() {
        const portrait = H > W;
        const cx = W * (portrait ? 0.22 : 0.06);
        const cy = H * (portrait ? 0.86 : 0.84) - scrollY / PX * 0.06;
        const R = Math.max(14, Math.min(W, H) * 0.075);

        // alone
        ctx.globalAlpha = 0.10 + 0.04 * Math.sin(tempo * 1.4);
        for (let i = 3; i >= 1; i--) cerchioPieno(cx, cy, R + i * 3, COL.viola);
        ctx.globalAlpha = 1;

        // segmenti dell'anello
        const N = 36;
        for (let i = 0; i < N; i++) {
            const a = (i / N) * 6.2832 + tempo * 0.25;
            const acceso = (Math.sin(a * 3 - tempo * 2) > 0.2);
            const col = i % 2 === 0 ? COL.arancio : COL.viola;
            ctx.globalAlpha = acceso ? 1 : 0.4;
            pixel(col, cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.92, 2, 2);
            ctx.globalAlpha = 0.5;
            pixel("#2a1259", cx + Math.cos(a) * (R - 3), cy + Math.sin(a) * (R - 3) * 0.92);
        }
        ctx.globalAlpha = 1;

        // vortice interno
        for (let i = 0; i < 46; i++) {
            const t = i / 46;
            const a = t * 12 - tempo * 1.6;
            const rr = t * (R - 4);
            ctx.globalAlpha = 0.35 + 0.65 * (1 - t);
            pixel(i % 5 === 0 ? COL.verde : COL.viola, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.92);
        }
        ctx.globalAlpha = 1;

        // impulso radar verde ("segnale")
        const ciclo = (tempo % 7) / 7;
        if (ciclo < 0.6) {
            ctx.globalAlpha = 0.6 * (1 - ciclo / 0.6);
            cerchioContorno(cx, cy, R + 4 + ciclo / 0.6 * R * 1.6, COL.verde);
            ctx.globalAlpha = 1;
        }
    }

    function cerchioContorno(cx, cy, r, colore) {
        const passi = Math.max(24, Math.round(r * 5));
        for (let i = 0; i < passi; i++) {
            const a = (i / passi) * 6.2832;
            pixel(colore, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.92);
        }
    }

    function cerchioPieno(cx, cy, r, colore) {
        ctx.fillStyle = colore;
        for (let y = -r; y <= r; y++) {
            const w = Math.floor(Math.sqrt(r * r - y * y));
            ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1);
        }
    }

    function disegnaPolvere() {
        for (const p of polvere) {
            const x = ((p.x + p.vx * tempo) % W + W) % W;
            const y = ((p.y + p.vy * tempo + Math.sin(tempo * 0.4 + p.fase) * 3) % H + H) % H;
            ctx.globalAlpha = 0.12 + 0.1 * Math.sin(tempo + p.fase);
            pixel("#c9a8ff", x, y);
        }
        ctx.globalAlpha = 1;
    }

    function disegnaNavi(dt) {
        for (let k = navi.length - 1; k >= 0; k--) {
            const n = navi[k];
            n.x += n.verso * n.vel * dt;
            const y = n.y + Math.sin(tempo * 1.2 + n.ondulazione) * 2;

            // scia del motore (particelle arancioni che sfumano)
            n.scia.push({ x: n.x - n.verso * 4, y: y + 2, vita: 0 });
            for (let i = n.scia.length - 1; i >= 0; i--) {
                const s = n.scia[i];
                s.vita += dt;
                if (s.vita > 0.7) { n.scia.splice(i, 1); continue; }
                ctx.globalAlpha = 0.8 * (1 - s.vita / 0.7);
                pixel(s.vita < 0.25 ? "#ffd27a" : COL.arancio, s.x - n.verso * s.vita * 8, s.y);
            }
            ctx.globalAlpha = 1;

            // sprite (specchiato se va verso sinistra)
            for (let r = 0; r < NAVE.length; r++) {
                for (let c = 0; c < NAVE[r].length; c++) {
                    const ch = NAVE[r][c];
                    if (ch === ".") continue;
                    const px = n.verso === 1 ? n.x + c : n.x + (NAVE[r].length - 1 - c);
                    pixel(COLORI_NAVE[ch], px, y + r);
                }
            }
            // luce di posizione lampeggiante
            if (Math.floor(tempo * 2) % 2 === 0) pixel(COL.verde, n.x + (n.verso === 1 ? 3 : 4), y - 1);

            if (n.x < -20 || n.x > W + 20) navi.splice(k, 1);
        }
    }

    function disegnaCadenti(dt) {
        for (let k = cadenti.length - 1; k >= 0; k--) {
            const s = cadenti[k];
            s.vita += dt;
            s.x += s.vx * dt; s.y += s.vy * dt;
            for (let i = 0; i < 8; i++) {
                ctx.globalAlpha = (1 - i / 8) * Math.max(0, 1 - s.vita / 1.1);
                pixel(i === 0 ? "#ffffff" : COL.stellaBlu, s.x - s.vx * 0.012 * i, s.y - s.vy * 0.012 * i);
            }
            ctx.globalAlpha = 1;
            if (s.vita > 1.1) cadenti.splice(k, 1);
        }
    }

    // ---------- Ciclo di animazione ----------
    function disegna(dt) {
        ctx.drawImage(nebulosa, 0, 0);
        disegnaStelle([0]);
        disegnaPianeta();
        disegnaPortale();
        disegnaStelle([1, 2]);
        disegnaPolvere();
        disegnaCadenti(dt);
        disegnaNavi(dt);
    }

    let ultimo = 0, accumulo = 0;

    function ciclo(ora) {
        requestAnimationFrame(ciclo);
        const dt = Math.min((ora - ultimo) / 1000, 0.25);
        ultimo = ora;
        accumulo += dt;
        if (accumulo < 1 / FPS) return;
        const passo = accumulo;
        accumulo = 0;

        tempo += passo;
        prossimaNave -= passo;
        prossimaCadente -= passo;

        if (prossimaNave <= 0) { nuovaNave(); prossimaNave = 10 + Math.random() * 10; }
        if (prossimaCadente <= 0) { nuovaCadente(); prossimaCadente = 5 + Math.random() * 9; }

        disegna(passo);
    }

    // ---------- Dimensioni e avvio ----------
    function imposta() {
        PX = window.innerWidth < 700 ? 3 : 4;
        W = Math.ceil(window.innerWidth / PX);
        H = Math.ceil(window.innerHeight / PX);
        canvas.width = W;
        canvas.height = H;
        ctx.imageSmoothingEnabled = false;

        nebulosa = creaNebulosa();
        pianeta = creaPianeta();
        stelle = creaStelle();
        polvere = creaPolvere();
        navi = navi && navi.length ? navi.filter(n => n.y < H) : [];
        cadenti = [];
        if (ridotto) disegna(0);
    }

    tempo = 0;
    navi = [];
    cadenti = [];
    prossimaNave = 3;
    prossimaCadente = 4;
    imposta();

    let attesa;
    window.addEventListener("resize", () => {
        clearTimeout(attesa);
        attesa = setTimeout(imposta, 150);
    });
    window.addEventListener("scroll", () => { scrollY = window.scrollY; }, { passive: true });

    if (ridotto) {
        // Con "riduci animazioni" attivo resta un fotogramma statico
        tempo = 20;
        disegna(0);
    } else {
        requestAnimationFrame(t => { ultimo = t; ciclo(t); });
    }
})();
