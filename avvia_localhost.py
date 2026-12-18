#!/usr/bin/env python3
"""
Server + database per il sito Infinity Space Bari.

Uso
    python avvia_localhost.py            avvia il sito su http://localhost:8000
    python avvia_localhost.py --admin    cambia email/password dell'amministratore

Cosa fa
  - serve i file del sito (index.html, style.css, script.js, ...)
  - crea il database SQLite "infinity.db" (nella stessa cartella) con
        utenti        dati degli utenti registrati
        sessioni      accessi attivi
        prenotazioni  prenotazioni collegate agli utenti
  - controlla email e password:  l'amministratore va nell'area admin,
    tutti gli altri utenti nella loro area utente
  - le prenotazioni si fanno solo dopo l'accesso: i dati arrivano dall'account

Non servono librerie da installare: solo Python 3.
Le password NON sono salvate in chiaro: nel database c'è solo l'hash (PBKDF2-SHA256 con sale).
Per fermare il server premi CTRL+C.
"""
import base64
import getpass
import hashlib
import hmac
import http.server
import json
import os
import re
import secrets
import sqlite3
import sys
import threading
import smtplib
import time
from email.message import EmailMessage
from datetime import timedelta
import webbrowser
from contextlib import closing
from datetime import date
from http.cookies import CookieError, SimpleCookie
from urllib.parse import urlparse

CARTELLA = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(CARTELLA, "infinity.db")
PORTA_INIZIALE = 8000

ITERAZIONI = 200_000                 # costo dell'hash delle password
DURATA_SESSIONE = 7 * 24 * 3600      # l'accesso resta valido 7 giorni
MAX_TENTATIVI = 5                    # password sbagliate consentite...
FINESTRA_TENTATIVI = 300             # ...ogni 5 minuti

# Amministratore creato al primo avvio (la password è quella che ti ho consegnato).
# Per cambiarla:  python avvia_localhost.py --admin
ADMIN_EMAIL_INIZIALE = "infinityspacebari@gmail.com"
ADMIN_SALE_INIZIALE = "LIqJOrO8oOGsE897xoUvCQ=="
ADMIN_HASH_INIZIALE = "iy6PPUaYH1WhNcw7RwJ0GPd/S7r3myBoD0l3a4B6eDg="

# Solo questi tipi di file vengono pubblicati: database e codice del server restano privati.
ESTENSIONI_PUBBLICHE = {
    ".html", ".css", ".js", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".ico",
    ".gif", ".woff", ".woff2", ".mp4", ".webm", ".txt", ".json", ".webmanifest",
}

SCHEMA = """
CREATE TABLE IF NOT EXISTS utenti (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    nome          TEXT NOT NULL,
    cognome       TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    nickname      TEXT NOT NULL UNIQUE COLLATE NOCASE,
    nascita       TEXT,
    genere        TEXT,
    citta         TEXT,
    ruolo         TEXT NOT NULL DEFAULT 'utente' CHECK (ruolo IN ('utente', 'admin')),
    sale          TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    creato        TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessioni (
    token_hash TEXT PRIMARY KEY,
    utente_id  INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
    scade      INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS prenotazioni (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
    tipo      TEXT NOT NULL,
    titolo    TEXT NOT NULL,
    durata    TEXT,
    persone   INTEGER,
    servizi   TEXT,
    totale    REAL,
    creato    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS classifica (
    nickname TEXT PRIMARY KEY COLLATE NOCASE,
    punti    INTEGER NOT NULL DEFAULT 0
);
"""

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
NICK_RE = re.compile(r"^[A-Za-z0-9._-]{3,20}$")


# ---------------------------------------------------------------- database
def db():
    c = sqlite3.connect(DB_PATH, timeout=10)
    c.row_factory = sqlite3.Row
    c.execute("PRAGMA foreign_keys = ON")
    return c


def hash_password(password, sale=None):
    sale = sale or os.urandom(16)
    h = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), sale, ITERAZIONI, 32)
    return base64.b64encode(sale).decode(), base64.b64encode(h).decode()


def verifica_password(password, sale_b64, hash_b64):
    _, h = hash_password(password, base64.b64decode(sale_b64))
    return hmac.compare_digest(h, hash_b64)


def inizializza_db():
    with closing(db()) as c, c:
        c.executescript(SCHEMA)
        for colonna in ("data TEXT", "promemoria INTEGER NOT NULL DEFAULT 0"):   # database già esistenti
            try:
                c.execute("ALTER TABLE prenotazioni ADD COLUMN " + colonna)
            except sqlite3.OperationalError:
                pass
        if not c.execute("SELECT 1 FROM utenti WHERE ruolo = 'admin'").fetchone():
            esistente = c.execute("SELECT id FROM utenti WHERE email = ?",
                                  (ADMIN_EMAIL_INIZIALE,)).fetchone()
            if esistente:
                c.execute("UPDATE utenti SET ruolo = 'admin' WHERE id = ?", (esistente["id"],))
            else:
                c.execute(
                    "INSERT INTO utenti (nome, cognome, email, nickname, ruolo, sale, password_hash) "
                    "VALUES ('Admin', 'Infinity Space', ?, 'admin', 'admin', ?, ?)",
                    (ADMIN_EMAIL_INIZIALE, ADMIN_SALE_INIZIALE, ADMIN_HASH_INIZIALE))


def imposta_admin():
    """Comando --admin: cambia email e password dell'amministratore."""
    inizializza_db()
    with closing(db()) as c:
        attuale = c.execute("SELECT * FROM utenti WHERE ruolo = 'admin' LIMIT 1").fetchone()
    email_attuale = attuale["email"] if attuale else ADMIN_EMAIL_INIZIALE
    email = input(f"Email admin [{email_attuale}]: ").strip().lower() or email_attuale
    if not EMAIL_RE.match(email):
        sys.exit("Email non valida.")
    password = getpass.getpass("Nuova password (almeno 12 caratteri): ")
    if len(password) < 12:
        sys.exit("Password troppo corta (minimo 12 caratteri).")
    if getpass.getpass("Ripeti la password: ") != password:
        sys.exit("Le password non coincidono.")
    sale, h = hash_password(password)
    with closing(db()) as c, c:
        if attuale:
            c.execute("UPDATE utenti SET email = ?, sale = ?, password_hash = ? WHERE id = ?",
                      (email, sale, h, attuale["id"]))
            c.execute("DELETE FROM sessioni WHERE utente_id = ?", (attuale["id"],))
        else:
            c.execute("INSERT INTO utenti (nome, cognome, email, nickname, ruolo, sale, password_hash) "
                      "VALUES ('Admin', 'Infinity Space', ?, 'admin', 'admin', ?, ?)", (email, sale, h))
    print("Amministratore aggiornato.")


# ---------------------------------------------------------------- utilità API
class ErroreApi(Exception):
    def __init__(self, stato, messaggio):
        super().__init__(messaggio)
        self.stato = stato
        self.messaggio = messaggio


TENTATIVI = {}
BLOCCO = threading.Lock()


def controlla_tentativi(chiave):
    ora = time.time()
    with BLOCCO:
        if len(TENTATIVI) > 5000:
            TENTATIVI.clear()
        recenti = [t for t in TENTATIVI.get(chiave, []) if ora - t < FINESTRA_TENTATIVI]
        TENTATIVI[chiave] = recenti
        if len(recenti) >= MAX_TENTATIVI:
            raise ErroreApi(429, "Troppi tentativi sbagliati. Riprova tra qualche minuto.")


def segna_fallimento(chiave):
    with BLOCCO:
        TENTATIVI.setdefault(chiave, []).append(time.time())


def azzera_tentativi(chiave):
    with BLOCCO:
        TENTATIVI.pop(chiave, None)


def campo_testo(d, nome, etichetta, massimo, obbligatorio=True):
    v = d.get(nome)
    v = v.strip() if isinstance(v, str) else ""
    if obbligatorio and not v:
        raise ErroreApi(400, f"Compila il campo «{etichetta}».")
    if len(v) > massimo:
        raise ErroreApi(400, f"«{etichetta}» è troppo lungo.")
    return v


def valida_utente(d, nascita_obbligatoria):
    u = {
        "nome": campo_testo(d, "nome", "Nome", 60),
        "cognome": campo_testo(d, "cognome", "Cognome", 60),
        "email": campo_testo(d, "email", "Email", 254).lower(),
        "nickname": campo_testo(d, "nickname", "Nickname", 20),
        "nascita": campo_testo(d, "nascita", "Data di nascita", 10, nascita_obbligatoria),
        "genere": campo_testo(d, "genere", "Genere", 20, False),
        "citta": campo_testo(d, "citta", "Città", 60, False),
    }
    if not EMAIL_RE.match(u["email"]):
        raise ErroreApi(400, "Email non valida.")
    if not NICK_RE.match(u["nickname"]):
        raise ErroreApi(400, "Nickname: da 3 a 20 caratteri (lettere, numeri, . _ -).")
    if u["genere"] not in ("", "Maschio", "Femmina", "Altro"):
        raise ErroreApi(400, "Genere non valido.")
    if u["nascita"]:
        try:
            nascita = date.fromisoformat(u["nascita"])
        except ValueError:
            raise ErroreApi(400, "Data di nascita non valida.")
        if not date(1900, 1, 1) <= nascita <= date.today():
            raise ErroreApi(400, "Data di nascita non valida.")
    return u


def valida_password(d):
    password = d.get("password")
    if not isinstance(password, str) or not 8 <= len(password) <= 200:
        raise ErroreApi(400, "La password deve avere almeno 8 caratteri.")
    conferma = d.get("conferma")
    if conferma is not None and conferma != password:
        raise ErroreApi(400, "Le password non coincidono.")
    return password


def pubblico(r):
    return {k: r[k] for k in ("id", "nome", "cognome", "email", "nickname",
                              "nascita", "genere", "citta", "ruolo", "creato")}


def sha256hex(testo):
    return hashlib.sha256(testo.encode()).hexdigest()


# ---------------------------------------------------------------- server
class Gestore(http.server.SimpleHTTPRequestHandler):
    server_version = "InfinitySpace"
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".png": "image/png",
        ".svg": "image/svg+xml",
        ".webmanifest": "application/manifest+json",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=CARTELLA, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, formato, *args):
        sys.stdout.write("  %s\n" % (formato % args))

    def list_directory(self, path):
        self.send_error(404)
        return None

    # ---- file del sito (solo quelli pubblici)
    def file_pubblico(self):
        percorso = urlparse(self.path).path
        nome = os.path.basename(percorso)
        if percorso in ("/", ""):
            return True
        if nome.startswith(".") or os.path.splitext(nome)[1].lower() not in ESTENSIONI_PUBBLICHE:
            return False
        return True

    def do_GET(self):
        if self.path.startswith("/api/"):
            return self.gestisci_api("GET")
        if not self.file_pubblico():
            return self.send_error(404)
        return super().do_GET()

    def do_HEAD(self):
        if self.path.startswith("/api/") or not self.file_pubblico():
            return self.send_error(404)
        return super().do_HEAD()

    def do_POST(self):
        if self.path.startswith("/api/"):
            return self.gestisci_api("POST")
        self.send_error(405)

    # ---- API
    def gestisci_api(self, metodo):
        try:
            nome = urlparse(self.path).path[len("/api/"):]
            rotte = {
                ("GET", "sessione"): self.api_sessione,
                ("POST", "registra"): self.api_registra,
                ("POST", "accedi"): self.api_accedi,
                ("POST", "esci"): self.api_esci,
                ("POST", "prenota"): self.api_prenota,
                ("GET", "utente/prenotazioni"): self.api_mie_prenotazioni,
                ("GET", "admin/utenti"): self.api_admin_utenti,
                ("GET", "classifica"): self.api_classifica,
                ("POST", "admin/classifica"): self.api_admin_classifica,
            }
            rotta = rotte.get((metodo, nome))
            if not rotta:
                raise ErroreApi(404, "Percorso non trovato.")
            corpo = {}
            if metodo == "POST":
                self.controlla_origine()
                corpo = self.leggi_json()
            stato, dati, cookie = rotta(corpo)
            self.rispondi(stato, dati, cookie)
        except ErroreApi as e:
            self.rispondi(e.stato, {"errore": e.messaggio})
        except Exception as e:                      # errore imprevisto: non mostrare i dettagli
            sys.stderr.write(f"  ERRORE: {e!r}\n")
            self.rispondi(500, {"errore": "Errore del server."})

    def rispondi(self, stato, dati, cookie=None):
        corpo = json.dumps(dati, ensure_ascii=False).encode("utf-8")
        self.send_response(stato)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.end_headers()
        self.wfile.write(corpo)

    def controlla_origine(self):
        origine = self.headers.get("Origin")
        if origine and urlparse(origine).netloc != self.headers.get("Host"):
            raise ErroreApi(403, "Origine non consentita.")

    def leggi_json(self):
        if not (self.headers.get("Content-Type") or "").startswith("application/json"):
            raise ErroreApi(415, "Formato non supportato.")
        try:
            lunghezza = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            raise ErroreApi(400, "Richiesta non valida.")
        if lunghezza > 65536:
            raise ErroreApi(413, "Richiesta troppo grande.")
        try:
            dati = json.loads(self.rfile.read(lunghezza) or b"{}")
        except ValueError:
            raise ErroreApi(400, "Richiesta non valida.")
        if not isinstance(dati, dict):
            raise ErroreApi(400, "Richiesta non valida.")
        return dati

    # ---- sessioni
    def utente_da_cookie(self, c):
        try:
            cookie = SimpleCookie(self.headers.get("Cookie") or "")
        except CookieError:
            return None
        morsello = cookie.get("sessione")
        if not morsello:
            return None
        return c.execute(
            "SELECT u.* FROM sessioni s JOIN utenti u ON u.id = s.utente_id "
            "WHERE s.token_hash = ? AND s.scade > ?",
            (sha256hex(morsello.value), int(time.time()))).fetchone()

    def crea_sessione(self, c, utente_id):
        token = secrets.token_urlsafe(32)
        c.execute("DELETE FROM sessioni WHERE scade < ?", (int(time.time()),))
        c.execute("INSERT INTO sessioni (token_hash, utente_id, scade) VALUES (?, ?, ?)",
                  (sha256hex(token), utente_id, int(time.time()) + DURATA_SESSIONE))
        return f"sessione={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age={DURATA_SESSIONE}"

    def richiedi_utente(self, c, solo_admin=False):
        u = self.utente_da_cookie(c)
        if not u:
            raise ErroreApi(401, "Devi accedere.")
        if solo_admin and u["ruolo"] != "admin":
            raise ErroreApi(403, "Area riservata agli amministratori.")
        return u

    # ---- rotte
    def api_sessione(self, _):
        with closing(db()) as c:
            u = self.utente_da_cookie(c)
        if not u:
            return 200, {"ruolo": None}, None
        return 200, {"ruolo": u["ruolo"], "utente": pubblico(u)}, None

    def api_registra(self, d):
        u = valida_utente(d, nascita_obbligatoria=False)
        password = valida_password(d)
        with closing(db()) as c, c:
            if c.execute("SELECT 1 FROM utenti WHERE email = ?", (u["email"],)).fetchone():
                raise ErroreApi(409, "Esiste già un account con questa email.")
            if c.execute("SELECT 1 FROM utenti WHERE nickname = ?", (u["nickname"],)).fetchone():
                raise ErroreApi(409, "Questo nickname è già in uso.")
            sale, h = hash_password(password)
            try:
                nuovo = c.execute(
                    "INSERT INTO utenti (nome, cognome, email, nickname, nascita, genere, citta, sale, password_hash) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (u["nome"], u["cognome"], u["email"], u["nickname"], u["nascita"] or None,
                     u["genere"], u["citta"], sale, h)).lastrowid
            except sqlite3.IntegrityError:
                raise ErroreApi(409, "Email o nickname già in uso.")
            cookie = self.crea_sessione(c, nuovo)
            riga = c.execute("SELECT * FROM utenti WHERE id = ?", (nuovo,)).fetchone()
        return 201, {"ruolo": riga["ruolo"], "utente": pubblico(riga)}, cookie

    def api_accedi(self, d):
        email = campo_testo(d, "email", "Email", 254).lower()
        password = d.get("password")
        if not isinstance(password, str) or not password or len(password) > 200:
            raise ErroreApi(400, "Inserisci la password.")
        chiave = (self.client_address[0], email)
        controlla_tentativi(chiave)
        with closing(db()) as c, c:
            riga = c.execute("SELECT * FROM utenti WHERE email = ?", (email,)).fetchone()
            if riga:
                ok = verifica_password(password, riga["sale"], riga["password_hash"])
                # spazi copiati per sbaglio prima/dopo la password: si prova anche senza
                if not ok and password != password.strip():
                    ok = verifica_password(password.strip(), riga["sale"], riga["password_hash"])
            else:                                   # stesso tempo di risposta anche se l'email non esiste
                hash_password(password)
                ok = False
            if not ok:
                segna_fallimento(chiave)
                print(f"  Accesso RIFIUTATO per {email}: email o password non corretti")
                raise ErroreApi(401, "Email o password non corretti.")
            azzera_tentativi(chiave)
            print(f"  Accesso riuscito: {email} ({riga['ruolo']})")
            cookie = self.crea_sessione(c, riga["id"])
        # admin -> area admin, tutti gli altri -> area utente (lo decide il "ruolo")
        return 200, {"ruolo": riga["ruolo"], "utente": pubblico(riga)}, cookie

    def api_esci(self, _):
        try:
            morsello = SimpleCookie(self.headers.get("Cookie") or "").get("sessione")
        except CookieError:
            morsello = None
        if morsello:
            with closing(db()) as c, c:
                c.execute("DELETE FROM sessioni WHERE token_hash = ?", (sha256hex(morsello.value),))
        return 200, {"ok": True}, "sessione=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"

    def api_prenota(self, d):
        # La prenotazione appartiene all'utente che ha fatto l'accesso (sessione):
        # nome, email e nickname non si inviano più, si leggono dal suo account.
        p = d.get("prenotazione")
        if not isinstance(p, dict):
            raise ErroreApi(400, "Dati della prenotazione mancanti.")
        tipo = campo_testo(p, "tipo", "Tipo", 20)
        if tipo not in ("evento", "att", "prog"):
            raise ErroreApi(400, "Tipo di prenotazione non valido.")
        titolo = campo_testo(p, "titolo", "Titolo", 120)
        durata = campo_testo(p, "durata", "Durata", 40, False)
        persone = p.get("persone")
        if not isinstance(persone, int) or isinstance(persone, bool) or not 1 <= persone <= 20:
            raise ErroreApi(400, "Numero di persone non valido.")
        servizi = p.get("servizi") or []
        if (not isinstance(servizi, list) or len(servizi) > 20 or
                not all(isinstance(s, str) and len(s) <= 80 for s in servizi)):
            raise ErroreApi(400, "Servizi non validi.")
        data_ev = campo_testo(p, "data", "Data", 10, False)
        if data_ev:
            try:
                date.fromisoformat(data_ev)
            except ValueError:
                raise ErroreApi(400, "Data non valida.")
        totale = p.get("totale")
        if totale is not None and (not isinstance(totale, (int, float)) or isinstance(totale, bool)
                                   or not 0 <= totale <= 100000):
            raise ErroreApi(400, "Totale non valido.")

        with closing(db()) as c, c:
            utente = self.richiedi_utente(c)          # 401 se non ha fatto l'accesso
            c.execute(
                "INSERT INTO prenotazioni (utente_id, tipo, titolo, durata, persone, servizi, totale, data) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (utente["id"], tipo, titolo, durata, persone,
                 json.dumps(servizi, ensure_ascii=False), totale, data_ev or None))
        return 201, {"ok": True}, None

    def api_mie_prenotazioni(self, _):
        with closing(db()) as c:
            u = self.richiedi_utente(c)
            righe = c.execute("SELECT * FROM prenotazioni WHERE utente_id = ? ORDER BY id DESC",
                              (u["id"],)).fetchall()
        return 200, {"prenotazioni": [self.prenotazione_json(r) for r in righe]}, None

    def api_admin_utenti(self, _):
        with closing(db()) as c:
            self.richiedi_utente(c, solo_admin=True)
            utenti = [pubblico(r) for r in c.execute("SELECT * FROM utenti ORDER BY id").fetchall()]
            righe = c.execute(
                "SELECT p.*, u.nome, u.cognome, u.email, u.nickname FROM prenotazioni p "
                "JOIN utenti u ON u.id = p.utente_id ORDER BY p.id DESC").fetchall()
        prenotazioni = []
        for r in righe:
            voce = self.prenotazione_json(r)
            voce.update({"nome": f"{r['nome']} {r['cognome']}", "email": r["email"], "nickname": r["nickname"]})
            prenotazioni.append(voce)
        return 200, {"utenti": utenti, "prenotazioni": prenotazioni}, None

    @staticmethod
    def classifica_righe(c):
        return [{"nickname": r["nickname"], "punti": r["punti"]} for r in
                c.execute("SELECT nickname, punti FROM classifica ORDER BY punti DESC, nickname LIMIT 50")]

    def api_classifica(self, _):
        with closing(db()) as c:
            return 200, {"classifica": self.classifica_righe(c)}, None

    def api_admin_classifica(self, d):
        nick = campo_testo(d, "nickname", "Nickname", 20)
        if not NICK_RE.match(nick):
            raise ErroreApi(400, "Nickname: da 3 a 20 caratteri (lettere, numeri, . _ -).")
        punti = d.get("punti")
        if not isinstance(punti, int) or isinstance(punti, bool) or not -1000 <= punti <= 1000:
            raise ErroreApi(400, "Punti non validi (da -1000 a 1000).")
        with closing(db()) as c, c:
            self.richiedi_utente(c, solo_admin=True)
            c.execute("INSERT INTO classifica (nickname, punti) VALUES (?, ?) "
                      "ON CONFLICT(nickname) DO UPDATE SET punti = punti + excluded.punti", (nick, punti))
            return 200, {"classifica": self.classifica_righe(c)}, None

    @staticmethod
    def prenotazione_json(r):
        return {"id": r["id"], "tipo": r["tipo"], "titolo": r["titolo"], "durata": r["durata"],
                "persone": r["persone"], "servizi": json.loads(r["servizi"] or "[]"),
                "totale": r["totale"], "creato": r["creato"]}


# ---------------------------------------------------------------- promemoria email
# Imposta le variabili d'ambiente SMTP_HOST, SMTP_PORT (587), SMTP_USER, SMTP_PASS, SMTP_FROM
# (es. un account Gmail con "password per le app"). Senza SMTP_HOST i promemoria restano spenti.
def invia_promemoria():
    host = os.environ.get("SMTP_HOST")
    if not host:
        print("  Promemoria email: spenti (manca SMTP_HOST)")
        return
    while True:
        try:
            domani = (date.today() + timedelta(days=1)).isoformat()
            with closing(db()) as c:
                righe = c.execute("SELECT p.id, p.titolo, p.persone, u.nome, u.email FROM prenotazioni p "
                                  "JOIN utenti u ON u.id = p.utente_id WHERE p.data = ? AND p.promemoria = 0",
                                  (domani,)).fetchall()
            for r in righe:
                m = EmailMessage()
                m["Subject"] = f"Promemoria: {r['titolo']} domani da Infinity Space"
                m["From"] = os.environ.get("SMTP_FROM") or os.environ.get("SMTP_USER", "")
                m["To"] = r["email"]
                m.set_content(f"Ciao {r['nome']},\ndomani hai {r['titolo']} ({r['persone']} persone) da Infinity Space, "
                              "Corso Italia 207, Bari.\nTi aspettiamo!")
                with smtplib.SMTP(host, int(os.environ.get("SMTP_PORT", "587")), timeout=20) as s:
                    s.starttls()
                    if os.environ.get("SMTP_USER"):
                        s.login(os.environ["SMTP_USER"], os.environ.get("SMTP_PASS", ""))
                    s.send_message(m)
                with closing(db()) as c, c:
                    c.execute("UPDATE prenotazioni SET promemoria = 1 WHERE id = ?", (r["id"],))
        except Exception as e:
            sys.stderr.write(f"  Promemoria: errore {e!r}\n")
        time.sleep(3600)


def avvia():
    inizializza_db()
    porta = PORTA_INIZIALE
    while True:
        try:
            server = http.server.ThreadingHTTPServer(("127.0.0.1", porta), Gestore)
            break
        except OSError:
            porta += 1
            if porta > PORTA_INIZIALE + 20:
                sys.exit("Nessuna porta libera trovata.")

    with closing(db()) as c:
        quanti = c.execute("SELECT COUNT(*) FROM utenti").fetchone()[0]

    indirizzo = f"http://localhost:{porta}"
    print("=" * 58)
    print("  INFINITY SPACE - sito e database attivi")
    print(f"  Apri nel browser:  {indirizzo}")
    print(f"  Database:          {DB_PATH}")
    print(f"  Utenti nel database: {quanti}")
    print("  Per fermare il server premi CTRL+C")
    print("=" * 58)

    threading.Thread(target=invia_promemoria, daemon=True).start()
    threading.Timer(0.8, lambda: webbrowser.open(indirizzo)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer fermato.")
    finally:
        server.server_close()


if __name__ == "__main__":
    if not os.path.exists(os.path.join(CARTELLA, "index.html")):
        sys.exit("Errore: index.html non trovato. Metti questo file nella cartella del sito.")
    if "--admin" in sys.argv:
        imposta_admin()
    else:
        avvia()
