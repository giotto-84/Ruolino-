/**
 * Archivio su Foglio Google: una scheda per tabella, prima riga = intestazioni.
 * Tutte le celle sono in formato testo, cosi' date e codici non vengono
 * trasformati da Fogli.
 */

var TABELLE = {
  Militari: ['id', 'grado', 'cognome', 'nome', 'incarico', 'patenti', 'telefono', 'stato',
    'data_ingresso', 'data_uscita', 'ordine', 'note', 'impiego',
    'cmd_numero', 'cmd_ente', 'cmd_rilascio', 'cmd_scadenza'],
  Impieghi: ['id', 'militare_id', 'data', 'codice', 'localita', 'quantita', 'note',
    'modificato_da', 'modificato_il'],
  Codici: ['codice', 'descrizione', 'categoria', 'colore_sfondo', 'colore_testo', 'presente_in_sede',
    'contatore', 'quantita_giorno', 'scala_orario', 'ordine', 'attivo', 'perde_forza',
    'rc_dopo', 'giorni'],
  Contatori: ['nome', 'unita', 'ordine', 'attivo'],
  Spettanze: ['id', 'militare_id', 'contatore', 'anno', 'quantita', 'note'],
  Movimenti: ['id', 'militare_id', 'contatore', 'anno', 'data', 'quantita', 'note'],
  TipiScadenza: ['nome', 'validita_mesi', 'preavviso_giorni', 'obbligatoria', 'descrizione', 'ordine', 'anno_solare'],
  Scadenze: ['id', 'militare_id', 'tipo', 'data_esecuzione', 'data_scadenza', 'esito', 'note',
    'documento_nome', 'documento_url', 'documento_id'],
  Gradi: ['sigla', 'descrizione', 'ordine'],
  Impostazioni: ['chiave', 'valore'],
  Utenti: ['email', 'nome', 'ruolo', 'password', 'sale'],
  Registro: ['quando', 'utente', 'azione']
};

var _db = null;
var _cache = {};

/**
 * Il Foglio dati e' SEMPRE quello a cui e' collegato lo script. Cosi' una copia
 * (fatta con "Crea una copia") non puo' mai leggere o scrivere nel Foglio dell'originale.
 */
function db_() {
  if (!_db) {
    var attivo = null;
    try { attivo = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { attivo = null; }
    var id = PropertiesService.getScriptProperties().getProperty('DB_ID');
    _db = attivo || (id ? SpreadsheetApp.openById(id) : null);
    if (!_db) throw new Error('Foglio dati non trovato');
  }
  return _db;
}

var _intestazioni = {};

function foglio_(nome) {
  var sh = db_().getSheetByName(nome);
  if (!sh) throw new Error('Scheda "' + nome + '" mancante: eseguire setup dal menu Ruolino.');
  if (!_intestazioni[nome]) {
    _intestazioni[nome] = true;
    try { aggiornaIntestazioni_(sh, nome); } catch (e) { /* utente in sola lettura */ }
  }
  return sh;
}

/** Aggiunge le colonne nuove ai fogli creati con una versione precedente. */
function aggiornaIntestazioni_(sh, nome) {
  var campi = TABELLE[nome];
  var attuali = sh.getRange(1, 1, 1, campi.length).getValues()[0].map(String);
  if (attuali.join('|') === campi.join('|')) return;
  invalida_(nome);
  sh.getRange(1, 1, 1, campi.length).setValues([campi]).setFontWeight('bold').setBackground('#e3ebe0');
  if (nome === 'Codici' && attuali.indexOf('rc_dopo') < 0) {
    var colRc = campi.indexOf('rc_dopo') + 1, ultimaRiga = sh.getLastRow();
    if (ultimaRiga >= 2) {
      var cod = sh.getRange(2, 1, ultimaRiga - 1, 1).getValues();
      sh.getRange(2, colRc, ultimaRiga - 1, 2).setNumberFormat('@').setValues(cod.map(function (r) {
        var c = String(r[0]).toUpperCase();
        return c === 'GUARDIA A' ? ['SI', ''] : c === 'GUARDIA B' ? ['SI', '23456'] : ['NO', ''];
      }));
    }
  }
  if (nome === 'Codici' && attuali.indexOf('perde_forza') < 0) {
    var col = campi.indexOf('perde_forza') + 1, ultima = sh.getLastRow();
    if (ultima >= 2) {
      var codici = sh.getRange(2, 1, ultima - 1, 1).getValues();
      sh.getRange(2, col, ultima - 1, 1).setNumberFormat('@')
        .setValues(codici.map(function (r) { return [String(r[0]).toUpperCase() === 'CONGEDO' ? 'SI' : 'NO']; }));
    }
  }
}

/**
 * Restituisce tutte le righe della tabella come oggetti (con _riga = numero di riga nel foglio).
 * Per velocita' le tabelle restano anche in una memoria temporanea di Google (CacheService),
 * compressa: si rilegge il Foglio solo quando la tabella e' cambiata (ogni scrittura la invalida).
 */
function leggi_(nome) {
  if (_cache[nome]) return _cache[nome];
  var out = daMemoria_(nome);
  if (out) { _cache[nome] = out; return out; }
  var gen = generazione_(nome);
  var sh = foglio_(nome), campi = TABELLE[nome], ultima = sh.getLastRow();
  out = [];
  if (ultima >= 2) {
    var valori = sh.getRange(2, 1, ultima - 1, campi.length).getValues();
    for (var i = 0; i < valori.length; i++) {
      var r = valori[i];
      if (r.join('') === '') continue;
      var o = { _riga: i + 2 };
      for (var c = 0; c < campi.length; c++) o[campi[c]] = valoreTesto_(r[c]);
      out.push(o);
    }
  }
  _cache[nome] = out;
  inMemoria_(nome, out, gen);
  return out;
}

// ---------------------------------------------------------------------------
// Memoria temporanea delle tabelle (max 100 KB per voce: la tabella e' compressa e divisa in pezzi)
// ---------------------------------------------------------------------------
var MEMORIA_SECONDI = 6 * 60 * 60, PEZZO = 90000;

function memoria_() { return CacheService.getScriptCache(); }

function generazione_(nome) { return memoria_().get('gen_' + nome) || '0'; }

function invalida_(nome) {
  delete _cache[nome];
  try {
    var m = memoria_();
    m.remove('tab_' + nome);
    m.put('gen_' + nome, String(Date.now()) + Math.random().toString(36).slice(2, 6), MEMORIA_SECONDI);
  } catch (e) { /* la memoria e' solo un'accelerazione */ }
}

function inMemoria_(nome, righe, gen) {
  try {
    var campi = TABELLE[nome];
    var dati = JSON.stringify(righe.map(function (o) { return [o._riga].concat(campi.map(function (c) { return o[c]; })); }));
    var testo = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(dati, 'application/json')).getBytes());
    var pezzi = {}, n = Math.ceil(testo.length / PEZZO) || 1, id = String(Date.now());
    if (n > 80) return; // tabella troppo grande: si legge sempre dal Foglio
    for (var i = 0; i < n; i++) pezzi['tab_' + nome + '_' + id + '_' + i] = testo.slice(i * PEZZO, (i + 1) * PEZZO);
    var m = memoria_();
    if (generazione_(nome) !== gen) return; // qualcuno ha scritto nel frattempo: non salvo dati vecchi
    m.putAll(pezzi, MEMORIA_SECONDI);
    m.put('tab_' + nome, JSON.stringify({ id: id, n: n, gen: gen }), MEMORIA_SECONDI);
  } catch (e) { /* la memoria e' solo un'accelerazione */ }
}

function daMemoria_(nome) {
  try {
    var m = memoria_(), meta = m.get('tab_' + nome);
    if (!meta) return null;
    meta = JSON.parse(meta);
    if (meta.gen !== generazione_(nome)) return null;
    var chiavi = [];
    for (var i = 0; i < meta.n; i++) chiavi.push('tab_' + nome + '_' + meta.id + '_' + i);
    var pezzi = m.getAll(chiavi), testo = '';
    for (var k = 0; k < chiavi.length; k++) { if (!pezzi[chiavi[k]]) return null; testo += pezzi[chiavi[k]]; }
    var dati = Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(testo), 'application/x-gzip')).getDataAsString();
    var campi = TABELLE[nome];
    return JSON.parse(dati).map(function (r) {
      var o = { _riga: r[0] };
      for (var c = 0; c < campi.length; c++) o[campi[c]] = r[c + 1] === null || r[c + 1] === undefined ? '' : r[c + 1];
      return o;
    });
  } catch (e) {
    return null;
  }
}

/** Testo lungo nella memoria temporanea, compresso e diviso in pezzi. Restituisce false se non ci sta. */
function memoriaGrande_(chiave, testo, secondi) {
  try {
    var b = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(testo, 'application/json')).getBytes()), n = Math.ceil(b.length / PEZZO), pezzi = {};
    if (n > 20) return false;
    for (var i = 0; i < n; i++) pezzi[chiave + '_' + i] = b.slice(i * PEZZO, (i + 1) * PEZZO);
    memoria_().putAll(pezzi, secondi);
    memoria_().put(chiave, String(n), secondi);
    return true;
  } catch (e) { return false; }
}

function leggiMemoriaGrande_(chiave) {
  var n = Number(memoria_().get(chiave) || 0), chiavi = [];
  if (!n) return null;
  for (var i = 0; i < n; i++) chiavi.push(chiave + '_' + i);
  var pezzi = memoria_().getAll(chiavi), b = chiavi.map(function (k) { return pezzi[k] || ''; });
  if (b.some(function (x) { return !x; })) return null;
  return Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(b.join('')), 'application/x-gzip')).getDataAsString();
}

function valoreTesto_(v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, Session.getScriptTimeZone() || 'Europe/Rome', 'yyyy-MM-dd');
  }
  v = v === null || v === undefined ? '' : String(v);
  return v.charAt(0) === "'" ? v.slice(1) : v;
}

/**
 * Testo sicuro da scrivere in una cella: cio' che inizia con = + - @ verrebbe
 * interpretato da Fogli come formula, quindi lo forzo a testo con l'apostrofo.
 */
function testoFoglio_(v) {
  v = v === null || v === undefined ? '' : String(v);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function riga_(nome, o) {
  return TABELLE[nome].map(function (c) { return testoFoglio_(o[c]); });
}

function aggiungi_(nome, oggetti) {
  if (!oggetti.length) return;
  var sh = foglio_(nome), campi = TABELLE[nome];
  var r = sh.getLastRow() + 1;
  sh.getRange(r, 1, oggetti.length, campi.length)
    .setNumberFormat('@')
    .setValues(oggetti.map(function (o) { return riga_(nome, o); }));
  invalida_(nome);
}

function aggiorna_(nome, oggetto) {
  if (!oggetto._riga) throw new Error('Riga sconosciuta');
  foglio_(nome).getRange(oggetto._riga, 1, 1, TABELLE[nome].length)
    .setNumberFormat('@').setValues([riga_(nome, oggetto)]);
  invalida_(nome);
}

/** Elimina le righe che soddisfano la condizione. Restituisce quante. */
function elimina_(nome, condizione) {
  var tutte = leggi_(nome), da = tutte.filter(condizione);
  if (!da.length) return 0;
  if (da.length <= 15) {
    var sh = foglio_(nome);
    da.map(function (o) { return o._riga; }).sort(function (a, b) { return b - a; })
      .forEach(function (r) { sh.deleteRow(r); });
    invalida_(nome);
  } else {
    riscrivi_(nome, tutte.filter(function (o) { return !condizione(o); }));
  }
  return da.length;
}

/** Sostituisce l'intero contenuto della tabella. */
function riscrivi_(nome, oggetti) {
  var sh = foglio_(nome), campi = TABELLE[nome], ultima = sh.getLastRow();
  if (ultima >= 2) sh.getRange(2, 1, ultima - 1, campi.length).clearContent();
  invalida_(nome);
  aggiungi_(nome, oggetti);
}

function nuovoId_() {
  return (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).toUpperCase();
}

function impostazioni_() {
  var out = {};
  leggi_('Impostazioni').forEach(function (r) { out[r.chiave] = r.valore; });
  return out;
}

function salvaImpostazioni_(valori) {
  var righe = leggi_('Impostazioni');
  Object.keys(valori).forEach(function (k) {
    var r = righe.filter(function (x) { return x.chiave === k; })[0];
    if (r) { r.valore = valori[k]; aggiorna_('Impostazioni', r); righe = leggi_('Impostazioni'); }
    else { aggiungi_('Impostazioni', [{ chiave: k, valore: valori[k] }]); righe = leggi_('Impostazioni'); }
  });
}

function registra_(azione) {
  try {
    aggiungi_('Registro', [{
      quando: Utilities.formatDate(new Date(), 'Europe/Rome', 'yyyy-MM-dd HH:mm'),
      utente: emailUtente_(),
      azione: String(azione).slice(0, 300)
    }]);
  } catch (e) { /* il registro non deve bloccare l'operazione */ }
}

/** Utente per registro e "modificato da": quello della sessione dell'app, altrimenti l'account Google (menu del Foglio). */
function emailUtente_() {
  if (typeof _UTENTE_SESSIONE !== 'undefined' && _UTENTE_SESSIONE) return _UTENTE_SESSIONE;
  return (Session.getActiveUser().getEmail() || '').toLowerCase();
}
