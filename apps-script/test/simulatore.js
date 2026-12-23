/**
 * Finto ambiente Google Apps Script per provare il Ruolino senza Google.
 * Usa SOLO dati inventati: qui non deve entrare nessun nome vero.
 *
 *   node apps-script/test/simulatore.js [porta]     apre l'app su http://localhost:8800  (utente admin, password Admin12345)
 *   node --test apps-script/test/*.test.js        esegue le prove automatiche
 */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), zlib = require('zlib');
const SRC = path.join(__dirname, '..');
const PROPRIETARIO = 'proprietario@esempio.it';

const incatenabile = (o) => new Proxy(o, { get: (t, k, r) => (k in t ? t[k] : typeof k === 'string' ? () => r : undefined) });

class Foglio {
  constructor(nome) { this.nome = nome; this.d = []; this.letture = 0; }
  getName() { return this.nome; } setName(n) { this.nome = n; return this; }
  getMaxRows() { return 1000; }
  getLastRow() { let i = this.d.length; while (i && !(this.d[i - 1] || []).some((v) => v !== '' && v !== undefined)) i--; return i; }
  deleteRow(r) { this.d.splice(r - 1, 1); }
  setFrozenRows() {} setFrozenColumns() {} setColumnWidth() {} setColumnWidths() {}
  getRange(r, c, nr = 1, nc = 1) {
    if (nr < 1 || nc < 1) throw new Error('Intervallo non valido');
    const f = this;
    return incatenabile({
      getValues() { f.letture++; return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => ((f.d[r - 1 + i] || [])[c - 1 + j]) ?? '')); },
      setValues(v) {
        if (v.length !== nr || v.some((x) => x.length !== nc)) throw new Error('Dimensioni diverse dall\'intervallo');
        v.forEach((x, i) => { const y = (f.d[r - 1 + i] = f.d[r - 1 + i] || []); x.forEach((z, j) => { y[c - 1 + j] = String(z ?? '').replace(/^'/, ''); }); });
        return this;
      },
      clearContent() { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (f.d[r - 1 + i]) f.d[r - 1 + i][c - 1 + j] = ''; return this; }
    });
  }
}
class Cartella {
  constructor(id, nome) { this.id = id; this.nome = nome; this.fogli = [new Foglio('Foglio1')]; }
  getId() { return this.id; } getName() { return this.nome; } getSheets() { return this.fogli; }
  getSheetByName(n) { return this.fogli.find((f) => f.nome === n) || null; }
  insertSheet(n) { const f = new Foglio(n); this.fogli.push(f); return f; }
  deleteSheet(f) { this.fogli = this.fogli.filter((x) => x !== f); }
}

function crea() {
  const libri = { DB: new Cartella('DB', 'Prova - dati') }, props = {}, cache = new Map(), cartelle = {};
  let n = 0;
  const iter = (a) => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
  const condivisione = { getEditors: () => [], getViewers: () => [], setSharing() {} };
  const blob = (dati, mime, nome) => {
    const b = Buffer.isBuffer(dati) ? dati : Buffer.from(Array.isArray(dati) ? dati : String(dati));
    return { getBytes: () => Array.from(b), getDataAsString: () => b.toString('utf8'), getContentType: () => mime, getName: () => nome,
      setName(x) { nome = x; return this; }, getAs: (m) => blob('%PDF finto', m, nome) };
  };
  const file = (nome, b) => { const id = 'F' + ++n; return { ...condivisione, getId: () => id, getUrl: () => 'https://esempio.it/' + id, getName: () => nome, getBlob: () => b || blob('x', 'text/plain', nome),
    setTrashed() {}, moveTo() {}, makeCopy: (x) => file(x), getDateCreated: () => new Date(), getParents: () => iter([cartella('radice')]), getOwner: () => ({ getEmail: () => PROPRIETARIO }) }; };
  const cartella = (id) => cartelle[id] || (cartelle[id] = { ...condivisione, sotto: {}, getId: () => id, getName: () => id.split('/').pop(),
    createFolder(x) { return (this.sotto[x] = cartella(id + '/' + x)); }, getFoldersByName(x) { return iter(this.sotto[x] ? [this.sotto[x]] : []); },
    createFile: (b) => file(b.getName(), b), getFiles: () => iter([]) });
  const utente = { getEmail: () => ctx.__attivo };
  const ctx = {
    console, __attivo: PROPRIETARIO,
    SpreadsheetApp: { getActiveSpreadsheet: () => libri.DB, openById: (id) => libri[id], flush() {}, BorderStyle: { SOLID: 1 },
      create: (nome) => { const id = 'L' + ++n; return (libri[id] = new Cartella(id, nome)); }, getUi: () => { throw new Error('nessuna interfaccia'); } },
    DriveApp: { Access: { PRIVATE: 1 }, Permission: { NONE: 1 }, getFileById: () => file('foglio'), getFolderById: cartella, getRootFolder: () => cartella('radice') },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: (k) => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => {
      const put = (k, v) => { if (String(v).length > 100 * 1024) throw new Error('Argomento troppo grande'); cache.set(k, String(v)); };
      return { get: (k) => cache.get(k) ?? null, put, remove: (k) => cache.delete(k), removeAll: (l) => l.forEach((k) => cache.delete(k)),
        getAll: (l) => Object.fromEntries(l.filter((k) => cache.has(k)).map((k) => [k, cache.get(k)])), putAll: (o) => Object.entries(o).forEach(([k, v]) => put(k, v)) };
    } },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Session: { getActiveUser: () => utente, getEffectiveUser: () => ({ getEmail: () => PROPRIETARIO }), getScriptTimeZone: () => 'Europe/Rome' },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, getUuid: () => crypto.randomUUID(), newBlob: blob,
      computeDigest: (_, t) => Array.from(crypto.createHash('sha256').update(t).digest()), base64Encode: (b) => Buffer.from(b).toString('base64'), base64Decode: (t) => Array.from(Buffer.from(t, 'base64')),
      gzip: (b) => blob(zlib.gzipSync(Buffer.from(b.getBytes()))), ungzip: (b) => blob(zlib.gunzipSync(Buffer.from(b.getBytes()))),
      formatDate: (d, tz, f) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d).map((x) => [x.type, x.value]));
        return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute); } },
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => incatenabile({}), getService: () => ({ getUrl: () => '' }), getOAuthToken: () => 't' },
    HtmlService: {}, MimeType: {}, UrlFetchApp: {}
  };
  vm.createContext(ctx);
  // come su Google, i file si caricano uno dopo l'altro: un riferimento sbagliato tra file si vede subito
  fs.readdirSync(SRC).filter((f) => f.endsWith('.gs')).sort().forEach((f) => vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), ctx, { filename: f }));
  const esegui = (js) => vm.runInContext(js, ctx);
  // ogni richiesta parte da zero, come una vera esecuzione su Google
  const nuova = () => esegui('_cache = {}; _db = null; _intestazioni = {}; _archivi = {}; _UTENTE_SESSIONE = "";');
  const sim = {
    ctx, libri, esegui, nuova,
    chiama(azione, dati) { nuova(); ctx.__a = azione; ctx.__d = JSON.stringify(dati || {}); return JSON.parse(esegui('JSON.stringify(api(__a, JSON.parse(__d)))')); },
    tabella(nome) { nuova(); return JSON.parse(esegui(`JSON.stringify(leggi_('${nome}'))`)); }
  };
  nuova(); esegui('setup()');
  nuova(); esegui("salvaPasswordProprietario('admin', 'Admin12345')");
  return sim;
}

/** Militari e dati inventati, con date intorno a "oggi". */
function popola(sim, oggi) {
  const T = sim.chiama('login', { utente: 'admin', password: 'Admin12345' }).ok.token;
  const api = (a, d) => { const r = sim.chiama(a, { ...d, _token: T }); if (r.errore) throw new Error(a + ': ' + r.errore); return r.ok; };
  const piu = (g, k) => new Date(Date.parse(g) + k * 864e5).toISOString().slice(0, 10);
  const id = {};
  [['MAR. CA.', 'ALFA', 'Mario'], ['SERG. MAGG.', 'BRAVO', 'Luca'], ['GRD. A.', 'CHARLIE', 'Anna'], ['1° GRD', 'DELTA', 'Paolo'], ['1° GRD', 'ECO', 'Sara'], ['GRD. SC', 'FOXTROT', 'Ugo'],
    ['GRD. SC', 'GOLF', 'Elena'], ['GRD', 'HOTEL', 'Ivo'], ['GRD', 'INDIA', 'Rita'], ['SOL.', 'JULIET', 'Dino'], ['SOL.', 'KILO', 'Nora'], ['SOL.', 'LIMA', 'Aldo']]
    .forEach(([grado, cognome, nome], i) => { id[cognome] = api('militareSalva', { grado, cognome, nome, stato: i === 11 ? 'EXT' : 'EFF', incarico: 'Incarico ' + (i + 1) }); });
  Object.values(id).forEach((m) => api('spettanzaSalva', { militare_id: m, contatore: 'Licenza ordinaria', anno: Number(oggi.slice(0, 4)), quantita: 30 }));
  const per = (c, codice, a, b, localita) => api('periodo', { militari: [id[c]], codice, dal: piu(oggi, a), al: piu(oggi, b), localita, conferma: true });
  per('ALFA', 'LIC ORD', -3, 2); per('BRAVO', 'S.S.', -10, 20, 'Venezia'); per('CHARLIE', 'GUARDIA A', 1, 1); per('DELTA', 'Gdg', 1, 1); per('ECO', 'RMD', 0, 3);
  api('scadenzaSalva', { militare_id: id.FOXTROT, tipo: 'Tiri', data_scadenza: piu(oggi, 4) });
  api('militareSalva', { id: id.GOLF, cognome: 'GOLF', cmd_numero: 'AA000001', cmd_scadenza: piu(oggi, -5) });
  api('militareSalva', { id: id.HOTEL, cognome: 'HOTEL', cmd_numero: 'AA000002', cmd_scadenza: piu(oggi, 5) });
  return { api, id, piu, token: T };
}

module.exports = { crea, popola };

if (require.main === module) {
  const porta = Number(process.argv[2]) || 8800, sim = crea();
  popola(sim, new Date().toISOString().slice(0, 10));
  const leggi = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
  const ponte = `<script>window.google={script:{get run(){let ok=()=>{},ko=()=>{};const p={withSuccessHandler(f){ok=f;return p},withFailureHandler(f){ko=f;return p},
    api(a,d){fetch('/api',{method:'POST',body:JSON.stringify({a,d})}).then(r=>r.json()).then(ok,ko)}};return p}}};</script>`;
  require('http').createServer((q, r) => {
    if (q.method === 'POST') { let t = ''; q.on('data', (c) => { t += c; }).on('end', () => { const { a, d } = JSON.parse(t); r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(sim.chiama(a, d))); }); return; }
    if (q.url !== '/') { r.statusCode = 404; r.end(); return; }
    r.setHeader('content-type', 'text/html; charset=utf-8');
    r.end(leggi('Index.html').replace('<head>', '<head><meta name="viewport" content="width=device-width, initial-scale=1">').replace(/<\?!= include\('(\w+)'\); \?>/g, (_, f) => (f === 'App' ? ponte : '') + leggi(f + '.html')).replace(/<\?= (\w+) \?>/g, (_, v) => sim.esegui(v)));
  }).listen(porta, () => console.log('Ruolino di prova: http://localhost:' + porta + '  (admin / Admin12345)'));
}
