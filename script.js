
(() => {

    // ELEMENTI PRINCIPALI
    const contenuto = document.getElementById("contenuto");
    const messaggio = document.getElementById("messaggio");

    // ==========================================================
    // LISTINO PREZZI  –  UNICO PUNTO DA MODIFICARE PER I PREZZI
    // ==========================================================
    // Eventi: il prezzo a posto si imposta dall'area admin (campo "Prezzo").
    // Attività a ore: ogni voce ha un elenco di durate [etichetta, prezzo in €].
    //   persone = quante persone copre il prezzo (1 = singolo, 6 = gruppo).
    // Servizi aggiuntivi (facoltativi): al momento NON definiti, quindi l'elenco è vuoto.
    //   Per aggiungerne uno basta una riga come:
    //   { id: "bibita", nome: "Bibita", prezzo: 2, perPersona: true }
    //   perPersona: true  -> il prezzo si moltiplica per il numero di persone
    //   perPersona: false -> il prezzo si applica una sola volta
    const PREZZI = {
        attivita: {
            pc_singolo: {
                nome: "Postazione PC individuale",
                persone: 1,
                durate: [["30 minuti", 5], ["1 ora", 10], ["2 ore", 15], ["3 ore", 20], ["4 ore", 25], ["5 ore", 30]]
            },
            pc_gruppo: {
                nome: "Postazioni PC gruppo da 6",
                persone: 6,
                durate: [["30 minuti", 30], ["1 ora", 55], ["2 ore", 85], ["3 ore", 110], ["4 ore", 135], ["5 ore", 160], ["6 ore", 185]]
            },
            console: {
                nome: "Console",
                persone: 1,
                durate: [["1 ora", 5]]
            },
            vr: {
                nome: "Realtà virtuale",
                persone: 1,
                durate: [["30 minuti", 8]]
            }
        },
        servizi: []
    };

    // ==========================================================
    // ATTIVITÀ DI INFINITY SPACE
    // ==========================================================
    // "nome" compare nella selezione; "descrizione" compare come nota
    // sotto la selezione, quando l'attività viene scelta.
    // "prezzo": al momento NON definito (null) -> il preventivo mostra "Da definire".
    // Per assegnare un prezzo basta scrivere un numero, ad esempio prezzo: 20.
    const ATTIVITA_INFINITY = [
        { nome: "Comunicazione full duplex e Discord", prezzo: null,
          descrizione: "Creazione server Discord per coordinamento staff, test audio/microfoni e guide d'uso." },
        { nome: "Archivio digitale e manuali operativi", prezzo: null,
          descrizione: "Cartelle condivise con guide su accensione, pulizia, ripristino tecnologie e schede QR." },
        { nome: "Presenze, badge e coordinamento FSL", prezzo: null,
          descrizione: "Prototipo badge QR per entrate/uscite, registro ore e bacheca avanzamento lavori." },
        { nome: "Inventario delle apparecchiature", prezzo: null,
          descrizione: "Catalogazione di visori VR, PC, simulatori e reti con schede digitali e codici QR." },
        { nome: "Mappatura e verifica della rete", prezzo: null,
          descrizione: "Schema topologia LAN/Wi-Fi, test prestazioni/backup e procedure di ripristino." },
        { nome: "Dashboard e architettura gestionale", prezzo: null,
          descrizione: "Progettazione interfaccia base, struttura dati e permessi della piattaforma Infinity Manager." },
        { nome: "Cassa interna e ordini", prezzo: null,
          descrizione: "Simulazione catalogo prodotti, carrelli, sconti, comande e conti separati." },
        { nome: "Planimetria interattiva dei tavoli", prezzo: null,
          descrizione: "Mappa cliccabile del locale con stato tavoli, ordini collegati e QR code." },
        { nome: "Magazzino, food cost e game cost", prezzo: null,
          descrizione: "Anagrafiche fornitori/scorte e calcolo costi di ricette, energia e manutenzione giochi." },
        { nome: "Calendario e prenotazioni", prezzo: null,
          descrizione: "Agenda per gestire fasce orarie e acconti di sale, feste, VR e PC senza sovrapposizioni." },
        { nome: "Preventivi e configuratore di pacchetti", prezzo: null,
          descrizione: "Strumento per calcolare costi di feste/eventi in base a servizi e generare PDF." },
        { nome: "CRM e relazioni con i clienti", prezzo: null,
          descrizione: "Database con schede clienti, storico prenotazioni, follow-up e recensioni." },
        { nome: "Catalogo e collaudo dei giochi Arena VR", prezzo: null,
          descrizione: "Ricerca, test di compatibilità e creazione schede tecniche/tutorial di giochi VR gratuiti." },
        { nome: "Gestione delle postazioni VR", prezzo: null,
          descrizione: "Dashboard per monitorare turni di gioco, timer, batterie, pulizia e guasti dei visori." },
        { nome: "Rete dedicata e test HeroZone", prezzo: null,
          descrizione: "Test di stabilità/latenza Wi-Fi e configurazione rete per sessioni multiplayer." },
        { nome: "Gestione e automazione dei PC gaming", prezzo: null,
          descrizione: "Script per avvio automatico app, sessioni temporizzate, sicurezza e ripristino." },
        { nome: "Simulatori e The Floor is Lava", prezzo: null,
          descrizione: "Schede di controllo per calibrazione, accensione, pulizia e manutenzione delle attrazioni." },
        { nome: "Assistenza tecnica e ticket", prezzo: null,
          descrizione: "Sistema interno di segnalazione e tracciamento guasti collegato ai QR code dell'inventario." },
        { nome: "Sito web e area prenotazioni", prezzo: null,
          descrizione: "Progettazione sito responsive con listini, cataloghi e prototipo prenotazione online." },
        { nome: "Generatore di locandine e materiale social", prezzo: null,
          descrizione: "Modelli grafici coordinati viola/nero per post, storie e Reel con prezzi e date." },
        { nome: "Gestione digitale degli eventi", prezzo: null,
          descrizione: "Flusso per collegare creazione evento, calendario, iscrizioni, grafica e report finali." },
        { nome: "Assistente IA e automazioni", prezzo: null,
          descrizione: "Ricerca intelligente nei manuali/listini e bozze automatiche per messaggi e preventivi." },
        { nome: "Statistiche e analisi", prezzo: null,
          descrizione: "Dashboard con grafici su ricavi, occupazione sale e fasce orarie più richieste." },
        { nome: "Community, associazioni e partner", prezzo: null,
          descrizione: "Calendario di tornei e laboratori mattutini, studio convenzioni con scuole e partner." }
    ];

    // Formatta un importo in euro (es. 5 € oppure 7,50 €)
    function eur(importo) {
        const n = Math.round(Number(importo) * 100) / 100;
        return n.toLocaleString("it-IT", {
            minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
            maximumFractionDigits: 2
        }) + " €";
    }

    // DATI INIZIALI
    function giorno(numero) {
        const data = new Date();
        data.setDate(data.getDate() + numero);
        return data.toISOString().slice(0, 10);
    }

    function creaDati() {
        return {
            eventi: [
                {
                    id: 1,
                    titolo: "Torneo 1v1",
                    data: giorno(3),
                    ora: "20:00",
                    prezzo: 5,
                    posti: 16,
                    descrizione: "Torneo di gaming.",
                    pubblicato: true,
                    iscritti: []
                },
                {
                    id: 2,
                    titolo: "Serata realtà virtuale",
                    data: giorno(6),
                    ora: "21:00",
                    prezzo: 8,
                    posti: 10,
                    descrizione: "Prova le esperienze VR.",
                    pubblicato: true,
                    iscritti: []
                }
            ]
        };
    }

    // CARICAMENTO DATI
    let dati;

    try {
        dati = JSON.parse(localStorage.getItem("infinityDati")) || creaDati();
    } catch (errore) {
        dati = creaDati();
    }

    // Email dell'amministratore: cambiala con quella reale.
    // ATTENZIONE: nel prototipo il controllo avviene nel browser e NON è sicuro.
    // Nella versione reale serve un login vero (backend con password o link via email).
    const ADMIN_EMAIL = "Infinityspacebari@gmail.com";

    let amministratore = false;
    let sezioneAdmin = "dashboard";
    let eventoScelto = null;

    // SALVATAGGIO
    function salvaDati() {
        localStorage.setItem("infinityDati", JSON.stringify(dati));
    }

    // FORMATTAZIONE
    function formattaData(data) {
        return new Date(data + "T12:00").toLocaleDateString("it-IT", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function sicuro(testo) {
        return String(testo ?? "").replace(/[&<>"']/g, carattere => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[carattere]);
    }

    function mostraMessaggio(testo) {
        messaggio.textContent = testo;
        messaggio.style.display = "block";

        setTimeout(() => {
            messaggio.style.display = "none";
        }, 2500);
    }

    // POSTI E STATO EVENTI
    function postiOccupati(evento) {
        return evento.iscritti.reduce((totale, iscritto) =>
            totale + iscritto.posti, 0);
    }

    function statoEvento(evento) {
        if (evento.data < giorno(0)) return "Concluso";
        if (evento.data === giorno(0)) return "In corso";
        return "Programmato";
    }

    function eventiDisponibili() {
        return dati.eventi
            .filter(evento =>
                evento.pubblicato &&
                statoEvento(evento) !== "Concluso"
            )
            .sort((a, b) => a.data.localeCompare(b.data));
    }

    // SCHEDA EVENTO
    function schedaEvento(evento) {
        const liberi = evento.posti - postiOccupati(evento);

        return `
            <div class="scheda evento">
                <h3>${sicuro(evento.titolo)}</h3>
                <p>${formattaData(evento.data)} - ${evento.ora}</p>
                <p>${sicuro(evento.descrizione)}</p>
                <p>Prezzo: ${evento.prezzo} €</p>
                <p>Posti disponibili: ${liberi}</p>

                ${liberi > 0 && statoEvento(evento) !== "Concluso"
                    ? `<button data-azione="prenota" data-id="${evento.id}">Prenota</button>`
                    : "Posti esauriti"
                }
            </div>
        `;
    }

    // ILLUSTRAZIONI (SVG, colori del brand)
    const icona = disegno => `
        <svg class="icona" viewBox="0 0 64 64" fill="none" stroke="url(#gv)" stroke-width="3"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${disegno}</svg>`;

    const ICONE = {
        pc: '<path d="M8 12h48v30H8z"/><path d="M24 54h16M32 42v12"/>',
        console: '<path d="M16 22h32a10 10 0 0 1 10 10l3 14a6 6 0 0 1-10 3l-5-8H18l-5 8a6 6 0 0 1-10-3l3-14a10 10 0 0 1 10-10z"/><path d="M20 30v8M16 34h8"/><circle cx="42" cy="32" r="1.5"/><circle cx="47" cy="36" r="1.5"/>',
        vr: '<rect x="6" y="20" width="52" height="26" rx="9"/><circle cx="22" cy="33" r="5"/><circle cx="42" cy="33" r="5"/><path d="M6 30H3M58 30h3"/>',
        trofeo: '<path d="M20 8h24v14a12 12 0 0 1-24 0z"/><path d="M20 12h-8v4a8 8 0 0 0 8 8M44 12h8v4a8 8 0 0 1-8 8M32 34v10M26 44h12v12H26z"/>',
        festa: '<rect x="10" y="28" width="44" height="26" rx="3"/><path d="M6 28h52M32 28v26M32 28c-8-14-18-6-10 0M32 28c8-14 18-6 10 0"/>',
        bar: '<path d="M12 22h32v16a14 14 0 0 1-14 14h-4a14 14 0 0 1-14-14z"/><path d="M44 26h6a6 6 0 0 1 0 12h-6M20 8c0 4 4 4 4 8M30 8c0 4 4 4 4 8"/>',
        gpu: '<rect x="4" y="18" width="52" height="26" rx="3"/><circle cx="20" cy="31" r="7"/><circle cx="40" cy="31" r="7"/><path d="M8 44v6M56 24h4"/>',
        cpu: '<rect x="16" y="16" width="32" height="32" rx="3"/><rect x="25" y="25" width="14" height="14"/><path d="M24 8v8M32 8v8M40 8v8M24 48v8M32 48v8M40 48v8M8 24h8M8 32h8M8 40h8M48 24h8M48 32h8M48 40h8"/>',
        monitor: '<path d="M6 14q26-8 52 0v26q-26 8-52 0z"/><path d="M24 54h16M32 44v10"/>'
    };

    const ARTE = {
        // Postazione gaming: monitor curvo, tastiera, mouse e case con luci
        postazione: `
            <svg viewBox="0 0 480 340" role="img" aria-label="Postazione gaming con monitor curvo e PC">
                <ellipse cx="240" cy="300" rx="210" ry="22" fill="#8b3dff" opacity=".25"/>
                <path d="M110 70 Q240 40 370 70 L370 200 Q240 225 110 200 Z" fill="url(#gs)" stroke="url(#gv)" stroke-width="3" filter="url(#glow)"/>
                <circle cx="240" cy="112" r="22" fill="url(#gv)" opacity=".9"/>
                <path d="M124 192 L180 128 L220 172 L272 118 L356 192Z" fill="#8b3dff" opacity=".35"/>
                <path d="M132 86 Q240 62 348 86" stroke="#c9a8ff" stroke-width="2" opacity=".5" fill="none"/>
                <rect x="230" y="208" width="20" height="40" fill="#1c1233"/>
                <rect x="196" y="244" width="88" height="8" rx="4" fill="#2a1a4d"/>
                <rect x="40" y="262" width="400" height="14" rx="5" fill="#1c1233" stroke="#33264f"/>
                <rect x="150" y="246" width="150" height="14" rx="4" fill="#120b22" stroke="#8b3dff"/>
                <path d="M162 253h126" stroke="#c9a8ff" stroke-dasharray="4 5" opacity=".7"/>
                <ellipse cx="330" cy="254" rx="9" ry="6" fill="#120b22" stroke="#8b3dff"/>
                <rect x="388" y="118" width="54" height="144" rx="7" fill="#0f0a1c" stroke="url(#gv)" stroke-width="2.5" filter="url(#glow)"/>
                <circle cx="415" cy="152" r="14" fill="none" stroke="#c9a8ff" stroke-width="2"/>
                <circle cx="415" cy="152" r="4" fill="#c9a8ff"/>
                <circle cx="415" cy="198" r="14" fill="none" stroke="#c9a8ff" stroke-width="2"/>
                <circle cx="415" cy="198" r="4" fill="#c9a8ff"/>
                <path d="M396 130v118" stroke="#a35cff" stroke-width="3" filter="url(#glow)"/>
            </svg>`,

        // Sala LAN: fila di postazioni con insegna al neon
        sala: (() => {
            let postazioni = "";
            for (let i = 0; i < 5; i++) {
                const x = 36 + i * 118;
                postazioni += `
                    <ellipse cx="${x + 46}" cy="232" rx="30" ry="9" fill="#8b3dff" opacity=".18"/>
                    <path d="M${x + 22} 238 q0-40 24-40 q24 0 24 40z" fill="#150d28" stroke="#33264f"/>
                    <rect x="${x}" y="112" width="92" height="58" rx="5" fill="url(#gs)" stroke="url(#gv)" stroke-width="2.5" filter="url(#glow)"/>
                    <path d="M${x + 10} 160 l22-26 14 14 18-22 20 34z" fill="#8b3dff" opacity=".35"/>
                    <rect x="${x + 40}" y="170" width="12" height="10" fill="#1c1233"/>`;
            }
            return `
            <svg viewBox="0 0 640 300" role="img" aria-label="Sala LAN con postazioni gaming in fila">
                <rect width="640" height="300" rx="18" fill="#08040f"/>
                <path d="M0 250 L640 250 L640 300 L0 300Z" fill="#0d0718"/>
                <path d="M30 250 L110 190 M610 250 L530 190 M320 250 L320 190" stroke="#33264f" opacity=".7"/>
                <rect x="30" y="22" width="580" height="4" rx="2" fill="#a35cff" filter="url(#glow)"/>
                <rect x="70" y="40" width="500" height="3" rx="2" fill="#6a22e0" filter="url(#glow)" opacity=".8"/>
                <text x="320" y="92" text-anchor="middle" font-size="34" font-weight="700" letter-spacing="10"
                      fill="url(#gv)" filter="url(#glow)" font-family="Oxanium, sans-serif">SALA LAN</text>
                ${postazioni}
                <rect x="20" y="176" width="600" height="14" rx="5" fill="#1c1233" stroke="#33264f"/>
                <rect x="20" y="188" width="600" height="3" fill="#a35cff" filter="url(#glow)" opacity=".8"/>
            </svg>`;
        })(),

        // Visore di realtà virtuale
        vr: `
            <svg viewBox="0 0 200 150" role="img" aria-label="Visore di realtà virtuale">
                <ellipse cx="100" cy="132" rx="70" ry="9" fill="#8b3dff" opacity=".25"/>
                <path d="M30 62 Q100 8 170 62" fill="none" stroke="url(#gv)" stroke-width="6" stroke-linecap="round"/>
                <rect x="24" y="50" width="152" height="70" rx="24" fill="url(#gs)" stroke="url(#gv)" stroke-width="3" filter="url(#glow)"/>
                <circle cx="70" cy="85" r="20" fill="#05030a" stroke="#c9a8ff" stroke-width="2"/>
                <circle cx="130" cy="85" r="20" fill="#05030a" stroke="#c9a8ff" stroke-width="2"/>
                <circle cx="70" cy="85" r="8" fill="#8b3dff"/>
                <circle cx="130" cy="85" r="8" fill="#8b3dff"/>
                <path d="M40 62h40" stroke="#c9a8ff" stroke-width="2" opacity=".5"/>
            </svg>`
    };

    // NAVIGAZIONE
    function cambiaPagina() {
        const pagina = location.hash.slice(1) || "home";

        const pagine = {
            home: paginaHome,
            lan: paginaLan,
            servizi: paginaServizi,
            prezzi: paginaPrezzi,
            eventi: paginaEventi,
            prenota: paginaPrenota,
            registrati: paginaRegistrazione,
            contatti: paginaContatti,
            admin: paginaAdmin
        };

        contenuto.innerHTML = (pagine[pagina] || paginaHome)();
        aggiornaPreventivo();
        aggiornaMenuAdmin();
    }

    // HOME
    function paginaHome() {
        const numeri = [
            ["RTX 5080", "Grafica di nuova generazione"],
            ["165 Hz", "Monitor curvi Full HD"],
            ["16 core", "Ryzen 9 9950X3D"],
            ["Wireless", "Piattaforme VR a 360°"]
        ];

        const esperienze = [
            ["pc", "Sala LAN", "Postazioni pro-gaming con hardware al massimo e periferiche da torneo."],
            ["vr", "Realtà virtuale", "Piattaforme omnidirezionali senza fili: cammina, corri e combatti nel gioco."],
            ["festa", "Feste ed eventi", "Compleanni, team building e tornei privati con sala dedicata."],
            ["bar", "Cyber Lounge", "Ristorazione espressa e bar per le tue sessioni di gioco."]
        ];

        return `
            <section class="hero">
                <div>
                    <span class="stato">System online • Bari Hub</span>
                    <h1>Infinity<br>Space Bari</h1>
                    <p>Un immersive hub dove vivere il tempo, non solo giocarlo.</p>
                    <div class="azioni">
                        <a class="pulsante" href="#prenota">Prenota ora</a>
                        <a class="pulsante secondario" href="#lan">Scopri la Sala LAN</a>
                    </div>
                </div>
                <div class="hero-art">${ARTE.postazione}</div>
            </section>

            <div class="griglia statistiche">
                ${numeri.map(n => `
                    <div class="scheda">
                        <div class="numeri">${n[0]}</div>
                        <p>${n[1]}</p>
                    </div>
                `).join("")}
            </div>

            <h2>L’esperienza</h2>

            <div class="griglia">
                ${esperienze.map(e => `
                    <div class="scheda">
                        ${icona(ICONE[e[0]])}
                        <h3>${e[1]}</h3>
                        <p>${e[2]}</p>
                    </div>
                `).join("")}
            </div>

            <h2>Sala LAN Extreme</h2>

            <div class="scheda banner">
                <div class="arte">${ARTE.sala}</div>
                <div>
                    <h3>Gioca al massimo delle prestazioni</h3>
                    <p>Postazioni con scheda grafica RTX 5080, processore Ryzen 9 9950X3D e monitor curvi a 165 Hz, da soli o in gruppo.</p>
                    <a class="pulsante" href="#lan">Vedi postazioni e prezzi</a>
                </div>
            </div>

            <h2>Prossimi eventi</h2>

            <div class="griglia">
                ${eventiDisponibili().map(schedaEvento).join("")}
            </div>

            <h2>Dove siamo</h2>

            <div class="scheda banner">
                <div>
                    <h3>Corso Italia 207, Bari</h3>
                    <p>A pochi passi dalla Stazione Centrale.</p>
                    <p>Lunedì 07:00 – 14:00<br>Martedì – Domenica 07:00 – 22:00</p>
                    <a class="pulsante secondario" href="#contatti">Contatti</a>
                </div>
                <div class="arte">${ARTE.vr}</div>
            </div>
        `;
    }

    // SALA LAN
    function paginaLan() {
        const specifiche = [
            ["gpu", "GeForce RTX 5080", "Ray tracing in tempo reale e DLSS 4.0 per giocare ai titoli esports e AAA senza compromessi."],
            ["cpu", "Ryzen 9 9950X3D", "16 core con 3D V-Cache: latenze minime e frame rate altissimi."],
            ["monitor", "Monitor curvo 165 Hz", "Schermi Full HD avvolgenti per fluidità e vantaggio nei giochi FPS e MOBA."]
        ];

        const singolo = PREZZI.attivita.pc_singolo.durate;
        const gruppo = PREZZI.attivita.pc_gruppo.durate;

        const tabella = (titolo, righe) => `
            <div>
                <h3>${titolo}</h3>
                <div class="tabella">
                    <table>
                        <tr><th>Durata</th><th>Prezzo</th></tr>
                        ${righe.map(r => `<tr><td>${r[0]}</td><td>${r[1]} €</td></tr>`).join("")}
                    </table>
                </div>
            </div>
        `;

        return `
            <section class="hero">
                <div>
                    <span class="stato">Pro gaming area</span>
                    <h1>Sala LAN<br>Extreme</h1>
                    <p>Non facciamo compromessi sulle prestazioni: postazioni con il massimo hardware disponibile per un framerate perfetto.</p>
                    <div class="azioni">
                        <a class="pulsante" href="#prenota">Prenota una postazione</a>
                    </div>
                </div>
                <div class="hero-art">${ARTE.postazione}</div>
            </section>

            <div class="scheda arte-larga">${ARTE.sala}</div>

            <h2>Hardware</h2>

            <div class="griglia">
                ${specifiche.map(s => `
                    <div class="scheda">
                        ${icona(ICONE[s[0]])}
                        <h3>${s[1]}</h3>
                        <p>${s[2]}</p>
                    </div>
                `).join("")}
            </div>

            <h2>Prezzi postazioni PC</h2>

            <div class="griglia due-colonne">
                ${tabella("Individuale", singolo)}
                ${tabella("Gruppo da 6", gruppo)}
            </div>

            <p class="nota">Prezzi presi dal sito ufficiale infinityspacebari.it: verifica che siano aggiornati prima della pubblicazione.</p>
        `;
    }

    // ATTIVITA'
    function paginaServizi() {
        const servizi = [
            ["Postazioni PC", "Postazioni gaming da prenotare a ore."],
            ["Console", "Area console per giocare insieme."],
            ["Realtà virtuale", "Esperienze immersive."],
            ["Tornei", "Competizioni con iscrizione."],
            ["Sala privata", "Spazio per feste e gruppi."]
        ];

        return `
            <h2>Le nostre attività</h2>

            <div class="griglia">
                ${servizi.map((servizio, i) => `
                    <div class="scheda">
                        ${icona(ICONE[["pc", "console", "vr", "trofeo", "festa"][i]])}
                        <h3>${servizio[0]}</h3>
                        <p>${servizio[1]}</p>
                    </div>
                `).join("")}
            </div>
        `;
    }

    // PREZZI
    function paginaPrezzi() {
        return `
            <h2>Listino prezzi</h2>

            <div class="scheda">
                <table>
                    <tr><th>Attività</th><th>Durata</th><th>Prezzo</th></tr>
                    <tr><td>Postazioni PC</td><td>1 ora</td><td>6 €</td></tr>
                    <tr><td>Console</td><td>1 ora</td><td>5 €</td></tr>
                    <tr><td>Realtà virtuale</td><td>30 minuti</td><td>8 €</td></tr>
                </table>
            </div>
        `;
    }

    // EVENTI
    function paginaEventi() {
        return `
            <h2>Tutti gli eventi</h2>

            <div class="griglia">
                ${dati.eventi
                    .filter(evento => evento.pubblicato)
                    .map(schedaEvento).join("")}
            </div>
        `;
    }

    // PRENOTAZIONI
    function paginaPrenota() {
        const eventi = eventiDisponibili().filter(evento =>
            evento.posti > postiOccupati(evento)
        );

        // Modalità preselezionata: l'evento scelto con il pulsante "Prenota"
        const preselezionata = eventi.some(e => e.id === eventoScelto)
            ? `evento:${eventoScelto}`
            : "";

        const opzione = (valore, testo) => `
            <option value="${valore}" ${valore === preselezionata ? "selected" : ""}>${sicuro(testo)}</option>
        `;

        return `
            <h2>Prenota un posto</h2>

            <div class="scheda">
                <form id="formPrenota">

                    <label for="modalitaPrenota">Modalità</label>
                    <select id="modalitaPrenota" name="modalita">
                        ${eventi.length ? `
                            <optgroup label="Eventi">
                                ${eventi.map(e => opzione("evento:" + e.id, e.titolo)).join("")}
                            </optgroup>
                        ` : ""}
                        <optgroup label="Postazioni a ore">
                            ${Object.entries(PREZZI.attivita)
                                .map(([chiave, a]) => opzione("att:" + chiave, a.nome)).join("")}
                        </optgroup>
                        <optgroup label="Attività Infinity Space">
                            ${ATTIVITA_INFINITY
                                .map((a, n) => opzione("prog:" + n, a.nome)).join("")}
                        </optgroup>
                    </select>

                    <!-- nota che spiega l'attività scelta -->
                    <div class="nota-attivita" id="notaAttivita" aria-live="polite" hidden></div>

                    <div data-campo="durata" hidden>
                        <label for="durataPrenota">Durata</label>
                        <select id="durataPrenota" name="durata"></select>
                    </div>

                    <div data-campo="posti">
                        <label for="postiPrenota">Numero di posti</label>
                        <input id="postiPrenota" name="posti" type="number" min="1" max="10" value="1" required>
                    </div>

                    ${PREZZI.servizi.length ? `
                        <fieldset class="servizi">
                            <legend>Servizi aggiuntivi</legend>
                            ${PREZZI.servizi.map(servizio => `
                                <label class="opzione">
                                    <input type="checkbox" name="servizi" value="${sicuro(servizio.id)}">
                                    <span>${sicuro(servizio.nome)}</span>
                                    <span class="prezzo-opzione">+${eur(servizio.prezzo)}${servizio.perPersona ? " a persona" : ""}</span>
                                </label>
                            `).join("")}
                        </fieldset>
                    ` : ""}

                    <h3 class="titolo-dati">I tuoi dati</h3>

                    <div class="coppia">
                        <div>
                            <label for="nomePrenota">Nome</label>
                            <input id="nomePrenota" name="nome" autocomplete="given-name" required>
                        </div>
                        <div>
                            <label for="cognomePrenota">Cognome</label>
                            <input id="cognomePrenota" name="cognome" autocomplete="family-name" required>
                        </div>
                    </div>

                    <label for="emailPrenota">Email</label>
                    <input id="emailPrenota" name="email" type="email" autocomplete="email" required>

                    <label for="nicknamePrenota">Nickname / Username</label>
                    <input id="nicknamePrenota" name="nickname" autocomplete="username"
                           minlength="3" maxlength="20" pattern="[A-Za-z0-9._\\-]+"
                           title="Da 3 a 20 caratteri: lettere, numeri, punto, trattino e underscore" required>

                    <div class="coppia">
                        <div>
                            <label for="passwordPrenota">Password</label>
                            <input id="passwordPrenota" name="password" type="password"
                                   autocomplete="new-password" minlength="8" required>
                        </div>
                        <div>
                            <label for="confermaPrenota">Conferma password</label>
                            <input id="confermaPrenota" name="conferma" type="password"
                                   autocomplete="new-password" minlength="8" required>
                        </div>
                    </div>
                    <p class="errore" id="erroreConferma" role="alert"></p>

                    <label for="nascitaPrenota">Data di nascita</label>
                    <input id="nascitaPrenota" name="nascita" type="date" autocomplete="bday"
                           min="1900-01-01" max="${giorno(0)}" required>

                    <p>
                        <input type="checkbox" required>
                        Accetto il trattamento dei dati.
                    </p>

                    <div class="riepilogo" id="riepilogo">
                        <h3>Il tuo preventivo</h3>
                        <ul id="riepilogoVoci"></ul>
                        <p class="riepilogo-nota" id="riepilogoNota" role="alert"></p>
                        <div class="riepilogo-totale" aria-live="polite">
                            <span>Totale</span>
                            <strong id="riepilogoTotale">—</strong>
                        </div>
                    </div>

                    <button>Conferma prenotazione</button>
                </form>
            </div>
        `;
    }

    // PREVENTIVO: calcola voci e totale dalle scelte fatte nel modulo
    function calcolaPreventivo(fd) {
        const [tipo, chiave] = String(fd.get("modalita") || "").split(":");
        const voci = [];
        let persone = 1;
        let errore = "";
        let titolo = "";
        let durata = "";
        let daDefinire = false;

        if (tipo === "evento") {
            const evento = dati.eventi.find(e => e.id === Number(chiave));
            if (!evento) return { errore: "Scegli una modalità.", voci, totale: null };

            persone = Number(fd.get("posti"));
            titolo = evento.titolo;

            if (!Number.isInteger(persone) || persone < 1 || persone > 10) {
                errore = "Inserisci da 1 a 10 posti.";
            } else if (persone > evento.posti - postiOccupati(evento)) {
                errore = `Posti disponibili: ${evento.posti - postiOccupati(evento)}.`;
            } else {
                voci.push({
                    nome: evento.titolo,
                    dettaglio: `${persone} × ${eur(evento.prezzo)}`,
                    importo: evento.prezzo * persone
                });
            }
        } else if (tipo === "att" && PREZZI.attivita[chiave]) {
            const attivita = PREZZI.attivita[chiave];
            const scelta = attivita.durate[Number(fd.get("durata"))];

            persone = attivita.persone;
            titolo = attivita.nome;

            if (!scelta) {
                errore = "Scegli la durata.";
            } else {
                durata = scelta[0];
                voci.push({ nome: attivita.nome, dettaglio: scelta[0], importo: scelta[1] });
            }
        } else if (tipo === "prog" && ATTIVITA_INFINITY[Number(chiave)]) {
            // Attività Infinity Space: il prezzo si imposta in ATTIVITA_INFINITY
            const attivita = ATTIVITA_INFINITY[Number(chiave)];
            titolo = attivita.nome;

            if (typeof attivita.prezzo === "number") {
                voci.push({ nome: attivita.nome, dettaglio: "", importo: attivita.prezzo });
            } else {
                daDefinire = true;
                voci.push({ nome: attivita.nome, dettaglio: "prezzo da definire", importo: null });
            }
        } else {
            return { errore: "Scegli una modalità.", voci, totale: null };
        }

        if (errore) return { errore, voci, totale: null, tipo, chiave, titolo, persone };

        // Servizi aggiuntivi: contano solo quelli ancora selezionati
        const scelti = fd.getAll("servizi");
        const servizi = PREZZI.servizi.filter(s => scelti.includes(s.id));

        servizi.forEach(servizio => {
            const quantita = servizio.perPersona ? persone : 1;
            voci.push({
                nome: servizio.nome,
                dettaglio: quantita > 1 ? `${quantita} × ${eur(servizio.prezzo)}` : "",
                importo: servizio.prezzo * quantita
            });
        });

        const totale = daDefinire
            ? null
            : Math.round(voci.reduce((somma, v) => somma + v.importo, 0) * 100) / 100;

        return { errore: "", voci, totale, daDefinire, tipo, chiave, titolo, persone, durata, servizi };
    }

    // PREVENTIVO: aggiorna campi visibili e riepilogo a schermo
    function aggiornaPreventivo() {
        const form = document.getElementById("formPrenota");
        if (!form) return;

        const [tipo, chiave] = form.elements.modalita.value.split(":");
        const selDurata = form.elements.durata;
        const campoDurata = form.querySelector('[data-campo="durata"]');
        const campoPosti = form.querySelector('[data-campo="posti"]');
        const nota = document.getElementById("notaAttivita");

        // La durata si mostra solo per le postazioni a ore
        if (tipo === "att" && PREZZI.attivita[chiave] && selDurata.dataset.attivita !== chiave) {
            const precedente = selDurata.selectedOptions[0]?.textContent;
            selDurata.innerHTML = PREZZI.attivita[chiave].durate.map((d, i) => `
                <option value="${i}">${sicuro(d[0])}</option>
            `).join("");
            const uguale = [...selDurata.options].find(o => o.textContent.trim() === (precedente || "").trim());
            if (uguale) selDurata.value = uguale.value;
            selDurata.dataset.attivita = chiave;
        }

        campoDurata.hidden = tipo !== "att";
        selDurata.disabled = tipo !== "att";

        // I posti si scelgono solo per gli eventi
        campoPosti.hidden = tipo !== "evento";
        form.elements.posti.disabled = tipo !== "evento";

        // Nota esplicativa sotto la selezione (solo per le attività Infinity Space)
        const attivitaScelta = tipo === "prog" ? ATTIVITA_INFINITY[Number(chiave)] : null;
        nota.hidden = !attivitaScelta;
        if (attivitaScelta) {
            nota.innerHTML = `<b>Di cosa si tratta</b><span>${sicuro(attivitaScelta.descrizione)}</span>`;
        }

        // Le due password devono coincidere
        const diverse = form.elements.conferma.value !== "" &&
            form.elements.conferma.value !== form.elements.password.value;
        form.elements.conferma.setCustomValidity(diverse ? "Le password non coincidono." : "");
        document.getElementById("erroreConferma").textContent = diverse ? "Le password non coincidono." : "";

        const prev = calcolaPreventivo(new FormData(form));

        const elVoci = document.getElementById("riepilogoVoci");
        const elNota = document.getElementById("riepilogoNota");
        const elTotale = document.getElementById("riepilogoTotale");

        elVoci.innerHTML = prev.voci.map((v, i) => `
            <li class="${i > 0 ? "extra" : ""}">
                <span>${sicuro(v.nome)}${v.dettaglio ? ` <small>${sicuro(v.dettaglio)}</small>` : ""}</span>
                <b>${v.importo === null ? "—" : (i > 0 ? "+" : "") + eur(v.importo)}</b>
            </li>
        `).join("");

        elNota.textContent = prev.errore;

        const testo = prev.daDefinire ? "Da definire" : prev.totale === null ? "—" : eur(prev.totale);
        const cambiato = elTotale.dataset.pronto && elTotale.textContent !== testo;

        elTotale.textContent = testo;
        elTotale.dataset.pronto = "1";

        // Evidenzia il totale quando cambia
        if (cambiato) {
            elTotale.classList.remove("cambiato");
            void elTotale.offsetWidth;
            elTotale.classList.add("cambiato");
        }
    }

    // REGISTRAZIONE
    const CHIAVE_UTENTI = "infinityUtenti";
    const CITTA = ["Bari", "Roma", "Milano", "Napoli", "Torino"];

    function paginaRegistrazione() {
        return `
            <h2>Registrati</h2>

            <div class="scheda">
                <form id="formRegistrazione">

                    <label for="regNome">Nome</label>
                    <input id="regNome" name="nome" type="text" autocomplete="given-name" required>

                    <label for="regCognome">Cognome</label>
                    <input id="regCognome" name="cognome" type="text" autocomplete="family-name" required>

                    <label for="regEmail">Email</label>
                    <input id="regEmail" name="email" type="email" autocomplete="email" required>

                    <label for="regNickname">Nickname</label>
                    <input id="regNickname" name="nickname" type="text" autocomplete="username"
                           minlength="3" maxlength="20" pattern="[A-Za-z0-9_.\\-]+"
                           title="Da 3 a 20 caratteri: lettere, numeri, punto, trattino e underscore." required>

                    <label for="regPassword">Password</label>
                    <input id="regPassword" name="password" type="password" autocomplete="new-password"
                           minlength="8" required>

                    <label for="regConferma">Conferma password</label>
                    <input id="regConferma" name="conferma" type="password" autocomplete="new-password"
                           minlength="8" required>

                    <label for="regNascita">Data di nascita</label>
                    <input id="regNascita" name="nascita" type="date" min="1900-01-01" max="${giorno(0)}">

                    <fieldset class="gruppo">
                        <legend>Genere</legend>
                        <div class="riga-opzioni">
                            <label class="opzione"><input type="radio" name="genere" value="Maschio"> Maschio</label>
                            <label class="opzione"><input type="radio" name="genere" value="Femmina"> Femmina</label>
                            <label class="opzione"><input type="radio" name="genere" value="Altro"> Altro</label>
                        </div>
                    </fieldset>

                    <label for="regCitta">Città di residenza</label>
                    <select id="regCitta" name="citta" required>
                        <option value="" disabled selected>-- Seleziona una città --</option>
                        ${CITTA.map(c => `<option value="${c}">${c}</option>`).join("")}
                    </select>

                    <p>
                        <input type="checkbox" name="termini" id="regTermini" required>
                        <label for="regTermini" class="inline">Accetto i termini e condizioni e la privacy policy.</label>
                    </p>

                    <p id="erroreRegistrazione" class="errore" role="alert"></p>

                    <button>Crea account</button>
                    <p class="nota">Prototipo: i dati restano solo in questo browser. La password non viene salvata in chiaro.</p>
                </form>
            </div>
        `;
    }

    function leggiUtenti() {
        try {
            const lista = JSON.parse(localStorage.getItem(CHIAVE_UTENTI));
            return Array.isArray(lista) ? lista : [];
        } catch (errore) {
            return [];
        }
    }

    function inBase64(byte) {
        return btoa(String.fromCharCode(...byte));
    }

    // Password -> hash con sale (PBKDF2): in memoria non resta mai il testo in chiaro
    async function hashPassword(password, sale) {
        const chiave = await crypto.subtle.importKey(
            "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]
        );
        const bit = await crypto.subtle.deriveBits(
            { name: "PBKDF2", salt: sale, iterations: 200000, hash: "SHA-256" }, chiave, 256
        );
        return inBase64(new Uint8Array(bit));
    }

    // Controlla che le due password coincidano (messaggio nativo del browser)
    function controllaConferma() {
        const form = document.getElementById("formRegistrazione");
        if (!form) return;
        const { password, conferma } = form.elements;
        conferma.setCustomValidity(
            conferma.value && conferma.value !== password.value ? "Le password non coincidono." : ""
        );
    }

    async function salvaRegistrazione(form) {
        const errore = document.getElementById("erroreRegistrazione");
        const fd = new FormData(form);
        errore.textContent = "";

        const nome = fd.get("nome").trim();
        const cognome = fd.get("cognome").trim();
        const email = fd.get("email").trim().toLowerCase();
        const nickname = fd.get("nickname").trim();
        const password = fd.get("password");

        if (!nome || !cognome) {
            errore.textContent = "Inserisci nome e cognome.";
            return;
        }

        if (password !== fd.get("conferma")) {
            errore.textContent = "Le password non coincidono.";
            return;
        }

        const utenti = leggiUtenti();

        if (utenti.some(u => u.email === email)) {
            errore.textContent = "Esiste già un account con questa email.";
            return;
        }

        if (utenti.some(u => u.nickname.toLowerCase() === nickname.toLowerCase())) {
            errore.textContent = "Questo nickname è già in uso.";
            return;
        }

        if (!window.crypto || !crypto.subtle) {
            errore.textContent = "Per proteggere la password apri il sito da un indirizzo sicuro (https).";
            return;
        }

        try {
            const sale = crypto.getRandomValues(new Uint8Array(16));

            utenti.push({
                id: Date.now(),
                nome,
                cognome,
                email,
                nickname,
                nascita: fd.get("nascita") || "",
                genere: fd.get("genere") || "",
                citta: fd.get("citta"),
                sale: inBase64(sale),
                passwordHash: await hashPassword(password, sale),
                creato: new Date().toISOString()
            });

            localStorage.setItem(CHIAVE_UTENTI, JSON.stringify(utenti));
        } catch (eccezione) {
            errore.textContent = "Non è stato possibile salvare la registrazione.";
            return;
        }

        mostraMessaggio("Registrazione completata!");
        location.hash = "#home";
    }

    // CONTATTI
    function paginaContatti() {
        return `
            <h2>Contatti e orari</h2>

            <div class="griglia">
                <div class="scheda">
                    <h3>Contatti</h3>
                    <p>Indirizzo: Corso Italia 207, Bari (BA)</p>
                    <p>Telefono: da inserire</p>
                    <p>Email: da inserire</p>
                </div>

                <div class="scheda">
                    <h3>Orari</h3>
                    <p>Lunedì: 07:00 - 14:00</p>
                    <p>Martedì - Domenica: 07:00 - 22:00</p>
                </div>

                <div class="scheda">
                    <h3>Seguici su Instagram</h3>
                    <p>Novità, eventi e tornei di Infinity Space.</p>
                    <a class="pulsante" href="https://www.instagram.com/infinityspace.bari/" target="_blank" rel="noopener noreferrer">@infinityspace.bari</a>
                </div>
            </div>
        `;
    }
// SALVA PRENOTAZIONE
    function salvaPrenotazione(form) {
        const nome = String(form.get("nome") || "").trim();
        const cognome = String(form.get("cognome") || "").trim();
        const email = String(form.get("email") || "").trim();
        const nickname = String(form.get("nickname") || "").trim();
        const password = String(form.get("password") || "");
        const conferma = String(form.get("conferma") || "");
        const nascita = String(form.get("nascita") || "");
        const preventivo = calcolaPreventivo(form);

        // Controlli sui dati personali
        if (!nome || !cognome || !email || !nickname || !nascita) {
            mostraMessaggio("Compila tutti i campi.");
            return;
        }
        if (!/^[A-Za-z0-9._-]{3,20}$/.test(nickname)) {
            mostraMessaggio("Nickname: da 3 a 20 caratteri (lettere, numeri, . _ -).");
            return;
        }
        if (password.length < 8) {
            mostraMessaggio("La password deve avere almeno 8 caratteri.");
            return;
        }
        if (password !== conferma) {
            mostraMessaggio("Le password non coincidono.");
            return;
        }
        if (nascita < "1900-01-01" || nascita > giorno(0)) {
            mostraMessaggio("Data di nascita non valida.");
            return;
        }
        if (preventivo.errore) {
            mostraMessaggio(preventivo.errore);
            return;
        }

        // NOTA: la password viene controllata ma NON salvata. Questo prototipo non ha
        // un backend: memorizzarla nel browser (localStorage) non sarebbe sicuro.
        const servizi = preventivo.servizi.map(s => s.nome);
        const anagrafica = { nickname, nascita };

        // Prenotazione di un evento
        if (preventivo.tipo === "evento") {
            const evento = dati.eventi.find(e => e.id === Number(preventivo.chiave));
            const posti = preventivo.persone;

            if (!evento ||
                statoEvento(evento) === "Concluso" ||
                !evento.pubblicato ||
                posti > evento.posti - postiOccupati(evento)) {
                mostraMessaggio("Posti non disponibili.");
                cambiaPagina();
                return;
            }

            evento.iscritti.push({
                id: Date.now(),
                nome: `${nome} ${cognome}`,
                email,
                posti,
                presente: false,
                ...anagrafica,
                servizi,
                totale: preventivo.totale
            });
        }

        // Prenotazione di una postazione a ore
        if (preventivo.tipo === "att") {
            dati.postazioni = dati.postazioni || [];

            dati.postazioni.push({
                id: Date.now(),
                attivita: preventivo.titolo,
                durata: preventivo.durata,
                persone: preventivo.persone,
                nome: `${nome} ${cognome}`,
                email,
                ...anagrafica,
                servizi,
                totale: preventivo.totale
            });
        }

        // Iscrizione a un'attività Infinity Space
        if (preventivo.tipo === "prog") {
            dati.attivitaInfinity = dati.attivitaInfinity || [];

            dati.attivitaInfinity.push({
                id: Date.now(),
                attivita: preventivo.titolo,
                nome: `${nome} ${cognome}`,
                email,
                ...anagrafica,
                servizi,
                totale: preventivo.totale
            });
        }

        salvaDati();
        mostraMessaggio("Prenotazione registrata!");
        cambiaPagina();
    }

    // AREA ADMIN
    function paginaAdmin() {
        if (!amministratore) {
            return `
                <h2>Area riservata</h2>

                <div class="scheda">
                    <p>Questa area è riservata agli amministratori di Infinity Space.</p>
                    <button type="button" data-apri-accesso>Accedi con l’email</button>
                </div>
            `;
        }

        return `
            <h2>Area amministratore</h2>

            <div class="schede-menu">
                <button data-sezione="dashboard">Dashboard</button>
                <button data-sezione="eventi">Eventi</button>
                <button data-sezione="iscritti">Iscritti</button>
                <button data-sezione="locandine">Locandine</button>
                <button data-sezione="report">Report</button>
                <button data-azione="esci">Esci</button>
            </div>

            ${mostraSezioneAdmin()}
        `;
    }

    function mostraSezioneAdmin() {
        if (sezioneAdmin === "dashboard") return dashboard();
        if (sezioneAdmin === "eventi") return gestioneEventi();
        if (sezioneAdmin === "iscritti") return gestioneIscritti();
        if (sezioneAdmin === "locandine") return generatoreLocandine();
        if (sezioneAdmin === "report") return report();

        return dashboard();
    }

    // DASHBOARD
    function dashboard() {
        const iscritti = dati.eventi.reduce((totale, evento) =>
            totale + postiOccupati(evento), 0);

        return `
            <div class="griglia">
                <div class="scheda">
                    <div class="numeri">${dati.eventi.length}</div>
                    Eventi totali
                </div>

                <div class="scheda">
                    <div class="numeri">${iscritti}</div>
                    Posti prenotati
                </div>

                <div class="scheda">
                    <div class="numeri">
                        ${dati.eventi.filter(e => e.pubblicato).length}
                    </div>
                    Eventi pubblicati
                </div>
            </div>
        `;
    }

    // GESTIONE EVENTI
    function gestioneEventi() {
        return `
            <h3>Nuovo evento</h3>

            <div class="scheda">
                <form id="formEvento">

                    <label>Nome evento</label>
                    <input name="titolo" required>

                    <label>Data</label>
                    <input name="data" type="date" required>

                    <label>Orario</label>
                    <input name="ora" type="time" required>

                    <label>Prezzo</label>
                    <input name="prezzo" type="number" min="0" value="5">

                    <label>Numero di posti</label>
                    <input name="posti" type="number" min="1" value="20">

                    <label>Descrizione</label>
                    <textarea name="descrizione"></textarea>

                    <button>Salva evento</button>
                </form>
            </div>

            <h3>Eventi esistenti</h3>

            <div class="griglia">
                ${dati.eventi.map(evento => `
                    <div class="scheda">
                        <h3>${sicuro(evento.titolo)}</h3>
                        <p>${formattaData(evento.data)}</p>
                        <p>${postiOccupati(evento)} / ${evento.posti} posti</p>

                        <button data-azione="pubblica" data-id="${evento.id}">
                            ${evento.pubblicato ? "Nascondi" : "Pubblica"}
                        </button>

                        <button data-azione="elimina" data-id="${evento.id}">
                            Elimina
                        </button>
                    </div>
                `).join("")}
            </div>
        `;
    }

    // SALVA EVENTO
    function salvaEvento(form) {
        const titolo = form.get("titolo").trim();
        const data = form.get("data");
        const ora = form.get("ora");
        const prezzo = Number(form.get("prezzo"));
        const posti = Number(form.get("posti"));

        if (!titolo || !data || !ora ||
            !Number.isFinite(prezzo) || prezzo < 0 ||
            !Number.isInteger(posti) || posti < 1 ||
            data < giorno(0)) {
            mostraMessaggio("Controlla i dati dell'evento.");
            return;
        }

        dati.eventi.push({
            id: Date.now(),
            titolo,
            data,
            ora,
            prezzo,
            posti,
            descrizione: form.get("descrizione"),
            pubblicato: true,
            iscritti: []
        });

        salvaDati();
        mostraMessaggio("Evento salvato!");
        cambiaPagina();
    }
    
    // ISCRITTI
    function gestioneIscritti() {
        return `
            <h3>Elenco iscritti</h3>

            ${dati.eventi.map(evento => `
                <div class="scheda">
                    <h3>${sicuro(evento.titolo)}</h3>

                    <table>
                        <tr>
                            <th>Nome</th>
                            <th>Email</th>
                            <th>Posti</th>
                            <th>Presente</th>
                        </tr>

                        ${evento.iscritti.map(iscritto => `
                            <tr>
                                <td>${sicuro(iscritto.nome)}</td>
                                <td>${sicuro(iscritto.email)}</td>
                                <td>${iscritto.posti}</td>
                                <td>
                                    <input type="checkbox"
                                        data-azione="presenza"
                                        data-evento="${evento.id}"
                                        data-id="${iscritto.id}"
                                        ${iscritto.presente ? "checked" : ""}>
                                </td>
                            </tr>
                        `).join("")}
                    </table>
                </div>
            `).join("")}
        `;
    }

    // REPORT
    function report() {
        const eventi = dati.eventi.filter(evento =>
            statoEvento(evento) === "Concluso"
        );

        let totalePosti = 0;
        let totalePresenti = 0;
        let incasso = 0;

        eventi.forEach(evento => {
            totalePosti += postiOccupati(evento);

            evento.iscritti.forEach(iscritto => {
                if (iscritto.presente) {
                    totalePresenti += iscritto.posti;
                }
            });

            incasso += postiOccupati(evento) * evento.prezzo;
        });

        return `
            <h3>Report eventi conclusi</h3>

            <div class="griglia">
                <div class="scheda">
                    <div class="numeri">${eventi.length}</div>
                    Eventi conclusi
                </div>

                <div class="scheda">
                    <div class="numeri">${totalePosti}</div>
                    Posti prenotati
                </div>

                <div class="scheda">
                    <div class="numeri">${totalePresenti}</div>
                    Presenti
                </div>

                <div class="scheda">
                    <div class="numeri">${incasso} €</div>
                    Incasso previsto
                </div>
            </div>
        `;
    }

    // GENERATORE LOCANDINE
    function generatoreLocandine() {
        return `
            <h3>Generatore locandine</h3>

            <div class="scheda">
                <label>Titolo</label>
                <input id="titoloLocandina" value="Infinity Space">

                <label>Data</label>
                <input id="dataLocandina" type="date" value="${giorno(7)}">

                <label>Prezzo</label>
                <input id="prezzoLocandina" value="5 €">

                <label>Descrizione</label>
                <input id="descrizioneLocandina" value="Partecipa al nostro evento!">

                <label>Formato</label>
                <select id="formatoLocandina">
                    <option value="4:5">Post Instagram 4:5</option>
                    <option value="9:16">Storia 9:16</option>
                </select>

                <p>
                    <button data-azione="genera">Genera locandina</button>
                </p>

                <canvas id="locandina"></canvas>

                <p>
                    <button data-azione="scarica">Scarica PNG</button>
                </p>
            </div>
        `;
    }

    // DISEGNA LOCANDINA
    function disegnaLocandina() {
        const canvas = document.getElementById("locandina");

        if (!canvas) return;

        const formato = document.getElementById("formatoLocandina").value;

        canvas.width = 600;
        canvas.height = formato === "4:5" ? 750 : 1066;

        const contesto = canvas.getContext("2d");

        contesto.fillStyle = "#050308";
        contesto.fillRect(0, 0, canvas.width, canvas.height);

        contesto.fillStyle = "#8b3dff";
        contesto.fillRect(0, 0, canvas.width, 25);

        contesto.fillStyle = "#b98cff";
        contesto.font = "bold 30px Arial";
        contesto.fillText("INFINITY SPACE BARI", 35, 90);

        contesto.fillStyle = "#ffffff";
        contesto.font = "bold 42px Arial";
        contesto.fillText(
            document.getElementById("titoloLocandina").value.slice(0, 22),
            35, 240
        );

        contesto.font = "25px Arial";
        contesto.fillText(
            document.getElementById("dataLocandina").value,
            35, 330
        );

        contesto.fillStyle = "#b98cff";
        contesto.font = "bold 38px Arial";
        contesto.fillText(
            document.getElementById("prezzoLocandina").value.slice(0, 20),
            35, 420
        );

        contesto.fillStyle = "#ffffff";
        contesto.font = "22px Arial";
        contesto.fillText(
            document.getElementById("descrizioneLocandina").value.slice(0, 40),
            35, 510
        );

        contesto.fillStyle = "#b98cff";
        contesto.font = "20px Arial";
        contesto.fillText("PRENOTA ORA!", 35, canvas.height - 60);
    }

    // SCARICA LOCANDINA
    function scaricaLocandina() {
        const canvas = document.getElementById("locandina");

        if (!canvas) return;

        const link = document.createElement("a");
        link.download = "locandina.png";
        link.href = canvas.toDataURL("image/png");
        link.click();
    }

    // GESTIONE FORM
    contenuto.addEventListener("submit", evento => {
        evento.preventDefault();

        const form = evento.target;
        const datiForm = new FormData(form);

        if (form.id === "formPrenota") {
            salvaPrenotazione(datiForm);
        }

        if (form.id === "formRegistrazione") {
            salvaRegistrazione(form);
        }

        if (form.id === "formEvento") {
            salvaEvento(datiForm);
        }

    });

    // PREZZO IN TEMPO REALE (modalità, durata, posti, servizi)
    ["input", "change"].forEach(tipoEvento => {
        contenuto.addEventListener(tipoEvento, evento => {
            if (evento.target.closest("#formPrenota")) aggiornaPreventivo();
            if (evento.target.closest("#formRegistrazione")) controllaConferma();
        });
    });

    // GESTIONE PULSANTI
    contenuto.addEventListener("click", evento => {
        const pulsante = evento.target.closest(
            "[data-azione], [data-sezione]"
        );

        if (!pulsante) return;

        const azione = pulsante.dataset.azione;
        const sezione = pulsante.dataset.sezione;
        const id = Number(pulsante.dataset.id);

        if (sezione) {
            sezioneAdmin = sezione;
            cambiaPagina();
            return;
        }

        if (azione === "prenota") {
            eventoScelto = id;
            location.hash = "#prenota";
        }

        if (azione === "esci") {
            esciAdmin();
        }

        if (azione === "pubblica") {
            const evento = dati.eventi.find(e => e.id === id);

            evento.pubblicato = !evento.pubblicato;

            salvaDati();
            cambiaPagina();
        }

        if (azione === "elimina") {
            if (confirm("Vuoi eliminare questo evento?")) {
                dati.eventi = dati.eventi.filter(e => e.id !== id);

                salvaDati();
                cambiaPagina();
            }
        }

        if (azione === "genera") {
            disegnaLocandina();
        }

        if (azione === "scarica") {
            scaricaLocandina();
        }
    });

    // GESTIONE PRESENZE
    contenuto.addEventListener("change", evento => {
        const elemento = evento.target;

        if (elemento.dataset.azione !== "presenza") return;

        const idEvento = Number(elemento.dataset.evento);
        const idIscritto = Number(elemento.dataset.id);

        const eventoScelto = dati.eventi.find(e => e.id === idEvento);

        if (!eventoScelto) return;

        const iscritto = eventoScelto.iscritti.find(
            persona => persona.id === idIscritto
        );

        if (!iscritto) return;

        iscritto.presente = elemento.checked;

        salvaDati();
    });

    // MENU HAMBURGER
    const nav = document.querySelector("nav");
    const hamburger = document.getElementById("hamburger");
    const menu = document.getElementById("menu");

    function impostaMenu(aperto) {
        nav.classList.toggle("aperto", aperto);
        hamburger.setAttribute("aria-expanded", aperto);
        hamburger.setAttribute("aria-label", aperto ? "Chiudi il menu" : "Apri il menu");
    }

    hamburger.addEventListener("click", () => {
        impostaMenu(!nav.classList.contains("aperto"));
    });

    // Chiude il menu dopo aver scelto una voce
    menu.addEventListener("click", evento => {
        if (evento.target.closest("a")) impostaMenu(false);
    });

    // Chiude il menu toccando fuori o premendo Esc
    document.addEventListener("click", evento => {
        if (!nav.contains(evento.target)) impostaMenu(false);
    });

    document.addEventListener("keydown", evento => {
        if (evento.key === "Escape" && nav.classList.contains("aperto")) {
            impostaMenu(false);
            hamburger.focus();
        }
    });

    // Evidenzia la pagina attiva
    function evidenziaVoce() {
        const corrente = location.hash || "#home";
        menu.querySelectorAll("a").forEach(link => {
            link.classList.toggle("attivo", link.getAttribute("href") === corrente);
        });
    }

    window.addEventListener("hashchange", evidenziaVoce);
    evidenziaVoce();

    // ===== ACCESSO AMMINISTRATORE (con email) =====
    const linkAdmin = document.getElementById("linkAdmin");
    const btnAccedi = document.getElementById("btnAccedi");
    const dialogo = document.getElementById("dialogAccesso");
    const formAccesso = document.getElementById("formAccesso");
    const erroreAccesso = document.getElementById("erroreAccesso");

    function aggiornaMenuAdmin() {
        linkAdmin.hidden = !amministratore;
        btnAccedi.textContent = amministratore ? "Esci" : "Accedi";
    }

    function esciAdmin() {
        amministratore = false;
        location.hash = "#home";
        cambiaPagina();
        mostraMessaggio("Disconnesso.");
    }

    function apriAccesso() {
        impostaMenu(false);
        erroreAccesso.textContent = "";
        formAccesso.reset();
        dialogo.showModal();
        document.getElementById("emailAccesso").focus();
    }

    btnAccedi.addEventListener("click", () => {
        if (amministratore) {
            impostaMenu(false);
            esciAdmin();
        } else {
            apriAccesso();
        }
    });

    document.addEventListener("click", evento => {
        if (evento.target.closest("[data-apri-accesso]")) apriAccesso();
    });

    document.getElementById("annullaAccesso").addEventListener("click", () => dialogo.close());
    document.getElementById("linkRegistrati").addEventListener("click", () => dialogo.close());

    formAccesso.addEventListener("submit", evento => {
        evento.preventDefault();

        const email = formAccesso.elements.email.value.trim().toLowerCase();

        if (email === ADMIN_EMAIL.toLowerCase()) {
            amministratore = true;
            dialogo.close();
            location.hash = "#admin";
            cambiaPagina();
            mostraMessaggio("Accesso effettuato!");
        } else {
            erroreAccesso.textContent = "Questa email non è abilitata all’area riservata.";
        }
    });

    // Il logo riporta sempre alla home (anche se sei già lì)
    document.getElementById("logoHome").addEventListener("click", () => {
        impostaMenu(false);
        if (!location.hash || location.hash === "#home") scrollTo({ top: 0, behavior: "smooth" });
    });

    // ===== INTRO DI APERTURA =====
    (function intro() {
        const box = document.getElementById("intro");
        if (!box) return;

        let vista = false;
        try { vista = sessionStorage.getItem("introVista") === "1"; } catch (e) {}

        const ridotto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (vista || ridotto) {
            box.remove();
            return;
        }

        document.body.classList.add("intro-attiva");

        // titolo lettera per lettera
        const titolo = document.getElementById("introTitolo");
        titolo.innerHTML = [...titolo.textContent].map((lettera, i) =>
            `<span style="--i:${i}">${lettera === " " ? "&nbsp;" : lettera}</span>`
        ).join("");

        // tunnel di stelle (effetto "salto nell'iperspazio")
        const canvas = document.getElementById("introCanvas");
        const ctx = canvas.getContext("2d");
        const stelle = Array.from({ length: 260 }, () => nuovaStella(true));
        let larghezza, altezza, inizio = performance.now(), finito = false;

        function nuovaStella(casuale) {
            return {
                x: (Math.random() - 0.5) * 2,
                y: (Math.random() - 0.5) * 2,
                z: casuale ? Math.random() : 1
            };
        }

        function misura() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            larghezza = canvas.width = innerWidth * dpr;
            altezza = canvas.height = innerHeight * dpr;
        }

        misura();
        addEventListener("resize", misura);

        function disegna(ora) {
            if (finito) return;

            const t = ora - inizio;
            const velocita = 0.003 + Math.pow(Math.min(t / 3400, 1), 3) * 0.075;
            const cx = larghezza / 2, cy = altezza / 2, scala = Math.max(larghezza, altezza) * 0.6;

            ctx.fillStyle = "rgba(5, 3, 10, 0.28)";
            ctx.fillRect(0, 0, larghezza, altezza);

            for (const s of stelle) {
                const zPrima = s.z;
                s.z -= velocita;

                if (s.z <= 0.02) Object.assign(s, nuovaStella(false));

                const x1 = cx + (s.x / zPrima) * scala * 0.25;
                const y1 = cy + (s.y / zPrima) * scala * 0.25;
                const x2 = cx + (s.x / s.z) * scala * 0.25;
                const y2 = cy + (s.y / s.z) * scala * 0.25;

                ctx.strokeStyle = s.z < 0.4 ? "#ffffff" : "#a35cff";
                ctx.globalAlpha = Math.min(1, 1.2 - s.z);
                ctx.lineWidth = (1.6 - s.z) * (larghezza > 900 ? 2 : 1.4);
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            }

            ctx.globalAlpha = 1;
            requestAnimationFrame(disegna);
        }

        requestAnimationFrame(disegna);

        function chiudi() {
            if (finito) return;
            finito = true;
            try { sessionStorage.setItem("introVista", "1"); } catch (e) {}
            box.classList.add("esce");
            setTimeout(() => {
                box.remove();
                document.body.classList.remove("intro-attiva");
                removeEventListener("resize", misura);
            }, 900);
        }

        document.getElementById("introSalta").addEventListener("click", chiudi);
        document.addEventListener("keydown", evento => {
            if (evento.key === "Escape") chiudi();
        });
        setTimeout(chiudi, 5200);
    })();

    // AVVIO DEL PROGRAMMA
    window.addEventListener("hashchange", cambiaPagina);

    cambiaPagina();

})();
