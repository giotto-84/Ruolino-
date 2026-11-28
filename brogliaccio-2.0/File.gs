/**
 * File su Google Drive: importazione del brogliaccio Excel, esportazione del
 * ruolino in Excel, backup del Foglio.
 */

// ---------------------------------------------------------------------------
// Importazione brogliaccio Excel
// ---------------------------------------------------------------------------
/**
 * d = { anno, foglio, file: {nome, mime, base64} }
 * Il file Excel viene salvato nella cartella "Import" e convertito in Foglio
 * Google solo per leggerlo (la copia convertita viene poi cestinata).
 */
function importaBrogliaccio_(d) {
  var anno = Number(d.anno);
  if (!(anno >= 2000 && anno <= 2100)) throw new Error('Anno non valido');
  if (!d.file || !d.file.base64) throw new Error('Nessun file caricato');
  var imp = impostazioni_();
  var blob = Utilities.newBlob(Utilities.base64Decode(d.file.base64),
    d.file.mime || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', d.file.nome);
  var originale = DriveApp.getFolderById(imp.cartella_import).createFile(blob);
  var convertito = Drive.Files.create(
    { name: 'tmp-import ' + d.file.nome, mimeType: MimeType.GOOGLE_SHEETS, parents: [imp.cartella_import] },
    originale.getBlob()
  );
  try {
    var ss = SpreadsheetApp.openById(convertito.id);
    var nomeFoglio = d.foglio || 'BROGLIACCIO';
    var sh = ss.getSheetByName(nomeFoglio);
    if (!sh) {
      throw new Error('Foglio "' + nomeFoglio + '" non trovato. Fogli presenti: ' +
        ss.getSheets().map(function (s) { return s.getName(); }).join(', '));
    }
    var valori = sh.getDataRange().getValues();
    var rapporto = importaValori_(valori, anno);
    rapporto.push('File originale conservato in Drive: Ruolino - file / Import / ' + d.file.nome);
    registra_('Importato brogliaccio Excel ' + d.file.nome + ' anno ' + anno);
    return rapporto;
  } finally {
    DriveApp.getFileById(convertito.id).setTrashed(true);
  }
}

/** Importa da una matrice di valori (righe del foglio). Separata per poterla provare. */
function importaValori_(valori, anno) {
  if (valori.length < 3) throw new Error('Il foglio e\' vuoto');
  var colonne = colonneDate_(valori[0], valori[1], anno, 7);
  var cols = Object.keys(colonne);
  if (!cols.length) throw new Error('Non trovo le intestazioni dei mesi (riga 1) e dei giorni (riga 2).');
  var date = cols.map(function (c) { return colonne[c]; }).sort();
  var dal = date[0], al = date[date.length - 1];
  verificaNonArchiviato_(dal); verificaNonArchiviato_(al);

  var interprete = creaInterprete_(leggi_('Codici').map(function (c) { return c.codice; }));
  var gradi = mappa_(leggi_('Gradi'), 'sigla');
  var gradiNuovi = [], codiciNuovi = {}, codiciRighe = [];
  var militari = leggi_('Militari');
  var esistenti = {};
  militari.forEach(function (m) { esistenti[(m.cognome + '|' + m.nome).toUpperCase()] = m; });
  var creati = 0, aggiornati = 0, ordine = 0, idsImportati = {}, nuoviImpieghi = [];
  var quando = Utilities.formatDate(new Date(), 'Europe/Rome', 'yyyy-MM-dd HH:mm');
  var nuoviMilitari = [];

  for (var r = 2; r < valori.length; r++) {
    var riga = valori[r];
    var cognome = pulisci_(riga[2]).toUpperCase();
    if (!cognome) continue;
    ordine++;
    var nome = pulisci_(riga[3]).toUpperCase();
    var grado = normalizzaGrado_(riga[1]);
    if (!gradi[grado]) {
      gradi[grado] = { sigla: grado, descrizione: '', ordine: 999 };
      gradiNuovi.push(gradi[grado]);
    }
    var dati = {
      grado: grado, incarico: pulisci_(riga[4]), patenti: pulisci_(riga[5]),
      telefono: riga[6] === '' ? '' : pulisci_(riga[6]),
      stato: /EXTRA/i.test(String(riga[0])) ? 'EXT' : 'EFF', ordine: ordine
    };
    var m = esistenti[cognome + '|' + nome];
    if (m) { Object.keys(dati).forEach(function (k) { m[k] = dati[k]; }); aggiornati++; }
    else {
      m = Object.assign({ id: nuovoId_() + ordine, cognome: cognome, nome: nome, data_ingresso: '', data_uscita: '', note: '' }, dati);
      esistenti[cognome + '|' + nome] = m;
      nuoviMilitari.push(m);
      creati++;
    }
    idsImportati[m.id] = true;

    var perGiorno = {};
    cols.forEach(function (c) {
      var v = riga[c];
      if (v === '' || v === null || v === undefined) return;
      var res = interprete.interpreta(v);
      res.voci.forEach(function (voce) {
        if (!interprete.noti[voce.codice.toUpperCase()]) {
          interprete.aggiungi(voce.codice);
          codiciNuovi[voce.codice] = 0;
          codiciRighe.push({ codice: voce.codice, descrizione: '(importato da Excel - da verificare)', categoria: 'ALT',
            colore_sfondo: '#FFFFFF', colore_testo: '#000000', presente_in_sede: 'SI', contatore: '',
            quantita_giorno: 1, scala_orario: 'NO', ordine: 900, attivo: 'SI' });
        }
        if (codiciNuovi[voce.codice] !== undefined) codiciNuovi[voce.codice]++;
        var k = colonne[c] + '|' + voce.codice;
        if (perGiorno[k]) {
          if (res.nota && perGiorno[k].note.indexOf(res.nota) < 0) perGiorno[k].note = (perGiorno[k].note + ' | ' + res.nota).replace(/^ \| /, '');
          return;
        }
        perGiorno[k] = { id: nuovoId_() + nuoviImpieghi.length, militare_id: m.id, data: colonne[c], codice: voce.codice,
          localita: voce.localita.slice(0, 80), quantita: '', note: res.nota, modificato_da: 'importazione', modificato_il: quando };
      });
    });
    Object.keys(perGiorno).forEach(function (k) { nuoviImpieghi.push(perGiorno[k]); });
  }

  // Scrittura: militari, gradi, codici, impieghi (il periodo del file viene sostituito)
  riscrivi_('Militari', militari.concat(nuoviMilitari));
  aggiungi_('Gradi', gradiNuovi);
  aggiungi_('Codici', codiciRighe);
  var restanti = leggi_('Impieghi').filter(function (i) { return !(idsImportati[i.militare_id] && i.data >= dal && i.data <= al); });
  riscrivi_('Impieghi', restanti.concat(nuoviImpieghi));

  var out = ['Militari creati: ' + creati, 'Militari aggiornati: ' + aggiornati,
    'Giornate importate: ' + nuoviImpieghi.length + ' (dal ' + dal + ' al ' + al + ')'];
  var nc = Object.keys(codiciNuovi);
  if (nc.length) {
    out.push('Codici nuovi creati in categoria "Altro" (da verificare in Configurazione): ' +
      nc.map(function (c) { return c + ' (' + codiciNuovi[c] + ')'; }).join(', '));
  }
  if (gradiNuovi.length) out.push('Gradi nuovi: ' + gradiNuovi.map(function (g) { return g.sigla; }).join(', '));
  return out;
}

// ---------------------------------------------------------------------------
// Esportazione del ruolino mensile in Excel
// ---------------------------------------------------------------------------
function esportaRuolino_(anno, mese) {
  var dati = ruolino_({ anno: anno, mese: mese });
  var codici = mappa_(leggi_('Codici'), 'codice');
  var giorni = dati.giorni;
  var celle = {};
  dati.impieghi.forEach(function (i) { (celle[i.m + '|' + i.d] = celle[i.m + '|' + i.d] || []).push(i); });
  var titolo = 'Brogliaccio ' + MESI[mese] + ' ' + anno;

  var tmp = SpreadsheetApp.create(titolo);
  try {
    var sh = tmp.getSheets()[0];
    sh.setName(MESI[mese] + ' ' + anno);
    var intest = ['N.', 'GRADO', 'COGNOME', 'NOME', 'INCARICO'];
    var righe = [intest.concat(giorni.map(function (g) { return g.sett + ' ' + g.giorno; }))];
    var sfondi = [righe[0].map(function (x, i) { return i >= 5 && giorni[i - 5].festivo ? '#D9D9D9' : '#EEF0EC'; })];
    var testi = [righe[0].map(function () { return '#000000'; })];
    var n = 0;
    dati.militari.forEach(function (m) {
      var r = [m.stato === 'EFF' ? ++n : 'EXTRA', m.grado, m.cognome, m.nome, m.incarico];
      var sf = ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'], tx = ['#000000', '#000000', '#000000', '#000000', '#000000'];
      giorni.forEach(function (g) {
        var lista = (celle[m.id + '|' + g.data] || []).filter(function (i) { return i.c !== 'NOTA'; });
        r.push(lista.map(function (i) { return i.c + (i.l ? ' ' + i.l : ''); }).join(' + '));
        var c = lista.length && codici[lista[0].c];
        sf.push(c ? c.colore_sfondo : (g.festivo ? '#D9D9D9' : '#FFFFFF'));
        tx.push(c ? c.colore_testo : '#000000');
      });
      righe.push(r); sfondi.push(sf); testi.push(tx);
    });
    righe = righe.map(function (r) { return r.map(function (v) { return typeof v === 'number' ? v : testoFoglio_(v); }); });
    var range = sh.getRange(1, 1, righe.length, righe[0].length);
    range.setValues(righe).setBackgrounds(sfondi).setFontColors(testi)
      .setFontSize(8).setBorder(true, true, true, true, true, true, '#999999', SpreadsheetApp.BorderStyle.SOLID)
      .setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
    sh.getRange(1, 1, 1, righe[0].length).setFontWeight('bold');
    sh.getRange(2, 1, righe.length - 1, 5).setHorizontalAlignment('left').setFontSize(9);
    sh.setColumnWidths(1, 5, 90);
    sh.setColumnWidths(6, giorni.length, 62);
    sh.setFrozenRows(1);
    sh.setFrozenColumns(5);

    var leg = tmp.insertSheet('Legenda');
    var cod = ordina_(leggi_('Codici'), 'ordine').filter(function (c) { return vero_(c.attivo); });
    leg.getRange(1, 1, cod.length + 1, 2).setValues([['Codice', 'Descrizione']].concat(cod.map(function (c) { return [testoFoglio_(c.codice), testoFoglio_(c.descrizione)]; })));
    leg.getRange(2, 1, cod.length, 1).setBackgrounds(cod.map(function (c) { return [c.colore_sfondo]; }))
      .setFontColors(cod.map(function (c) { return [c.colore_testo]; })).setFontWeight('bold');
    leg.setColumnWidth(2, 320);
    SpreadsheetApp.flush();

    var url = 'https://docs.google.com/spreadsheets/d/' + tmp.getId() + '/export?format=xlsx';
    var xlsx = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } })
      .getBlob().setName(titolo + '.xlsx');
    // copia nella cartella Esportazioni del proprietario + file scaricato direttamente dall'utente
    var file = DriveApp.getFolderById(impostazioni_().cartella_esportazioni).createFile(xlsx);
    return { nome: file.getName(), mime: MimeType.MICROSOFT_EXCEL, base64: Utilities.base64Encode(xlsx.getBytes()) };
  } finally {
    DriveApp.getFileById(tmp.getId()).setTrashed(true);
  }
}

// ---------------------------------------------------------------------------
// Backup (attivato ogni notte dalla configurazione iniziale)
// ---------------------------------------------------------------------------
/**
 * Attivata ogni notte (e dal menu del Foglio). Non puo' essere lanciata da altri
 * attraverso la web app: solo dal proprio attivatore o dal proprietario.
 */
function backupGiornaliero(e) {
  var daAttivatore = e && e.triggerUid && ScriptApp.getProjectTriggers().some(function (t) { return t.getUniqueId() === e.triggerUid; });
  if (!daAttivatore) soloProprietario_();
  return backup_();
}

function backup_() {
  var imp = impostazioni_();
  var cartella = DriveApp.getFolderById(imp.cartella_backup);
  var nome = 'Ruolino backup ' + Utilities.formatDate(new Date(), 'Europe/Rome', 'yyyy-MM-dd HH.mm');
  var copia = DriveApp.getFileById(db_().getId()).makeCopy(nome, cartella);
  // conserva gli ultimi 30 backup
  var files = [], it = cartella.getFiles();
  while (it.hasNext()) files.push(it.next());
  files.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  files.slice(30).forEach(function (f) { f.setTrashed(true); });
  return { nome: nome };
}

// ---------------------------------------------------------------------------
// Licenze a fine anno: chi ha ancora giorni (o ore) da godere
// ---------------------------------------------------------------------------
function fineAnno_(d) {
  var anno = Number(d.anno), oggi = String(d.oggi || Utilities.formatDate(new Date(), 'Europe/Rome', 'yyyy-MM-dd'));
  if (!(anno >= 2000 && anno <= 2100)) throw new Error('Anno non valido');
  var inizio = anno + '-01-01', fine = anno + '-12-31';
  var rif = oggi < inizio ? inizio : oggi > fine ? fine : oggi;
  // giorni lavorativi ancora disponibili nell'anno (dal giorno dopo oggi)
  var lavorativi = 0;
  for (var g = aggiungiGiorni_(rif, oggi < inizio ? 0 : 1); g <= fine; g = aggiungiGiorni_(g, 1)) if (!festivo_(g)) lavorativi++;
  var militari = militariOrdinati_().filter(function (m) { return inForza_(m, rif, fine); });
  var contatori = ordina_(leggi_('Contatori'), 'ordine').filter(function (c) { return vero_(c.attivo); });
  var valori = {};
  contatori.forEach(function (c) {
    var r = licenzeRiepilogo_({ contatore: c.nome, oggi: fine, anchePersi: true });
    militari.forEach(function (m) {
      var prec = 0, quest = 0, haDati = false;
      r.anni.forEach(function (a) {
        var k = m.id + '|' + a, sp = r.spettanze[k], go = r.goduto[k] || 0;
        if ((sp === undefined || sp === null) && !go) return;
        haDati = true;
        var res = (sp || 0) - go;
        if (a < anno) prec += res; else if (a === anno) quest += res;
      });
      if (haDati) valori[m.id + '|' + c.nome] = { prec: tondo_(prec), anno: tondo_(quest), totale: tondo_(prec + quest) };
    });
  });
  return {
    anno: anno, lavorativi: lavorativi, riferimento: rif,
    contatori: contatori.map(function (c) { return { nome: c.nome, unita: c.unita }; }),
    militari: militari.map(function (m) { return { id: m.id, nome: nomeMil_(m), stato: m.stato }; }),
    valori: valori
  };
}

function tondo_(n) { return Math.round(n * 100) / 100; }

// ---------------------------------------------------------------------------
// Stampe pronte: ordine dei servizi della settimana e riepilogo mensile per il comandante.
// L'HTML viene composto qui, cosi' anteprima, stampa e PDF su Drive sono identici.
// ---------------------------------------------------------------------------
function escS_(v) {
  return String(v === null || v === undefined ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function dataIt_(s) { var p = String(s).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
var NOMI_SETT_ = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];

var STILE_STAMPA_ = '<style>'
  + '.doc{font:11px Arial,sans-serif;color:#000}.doc h2{font-size:16px;margin:0 0 2px}.doc h3{font-size:13px;margin:14px 0 4px}'
  + '.doc .sotto{color:#444;margin:0 0 10px}.doc table{border-collapse:collapse;width:100%;margin-bottom:6px}'
  + '.doc th,.doc td{border:1px solid #888;padding:3px 4px;vertical-align:top;text-align:left}.doc th{background:#e6e9e3}'
  + '.doc td.n,.doc th.n{text-align:center}.doc .fest{background:#eee}.doc .cod{display:inline-block;padding:0 4px;border:1px solid #999;border-radius:3px;font-weight:bold;font-size:10px}'
  + '.doc .piede{margin-top:14px;color:#555;font-size:9px}.doc .vuoto{color:#999}</style>';

function chipS_(cod, codici) {
  var c = codici[cod] || {};
  return '<span class="cod" style="background:' + escS_(c.colore_sfondo || '#fff') + ';color:' + escS_(c.colore_testo || '#000') + '">' + escS_(cod) + '</span>';
}
function nomeBreve_(m) { return (m.grado + ' ' + m.cognome).trim(); }

/** RC di smonto: RC il giorno dopo un servizio che prevede smonto (guardie, Udp, Gdg), oppure con la nota "Smonto". */
function eSmonto_(i, servizi) {
  return i.codice === 'RC' && (/^Smonto/i.test(i.note || '') || !!servizi[i.militare_id + '|' + aggiungiGiorni_(i.data, -1)]);
}

function stampa_(d, utente) {
  var codici = mappa_(leggi_('Codici'), 'codice'), out;
  if (d.tipo === 'servizi') out = stampaServizi_(d, codici);
  else if (d.tipo === 'mese') out = stampaMese_(d, codici);
  else throw new Error('Stampa sconosciuta');
  out.html = STILE_STAMPA_ + '<div class="doc">' + out.html + '<p class="piede">Stampato il '
    + Utilities.formatDate(new Date(), 'Europe/Rome', 'dd/MM/yyyy HH:mm') + ' da ' + escS_(utente && utente.nome ? utente.nome : emailUtente_()) + ' - Brogliaccio</p></div>';
  return out;
}

/** Settimana da lunedi' a domenica che contiene d.data. */
function stampaServizi_(d, codici) {
  if (!dataValida_(d.data)) throw new Error('Data non valida');
  var lun = aggiungiGiorni_(d.data, 1 - giornoISO_(d.data)), giorni = [];
  for (var k = 0; k < 7; k++) giorni.push(aggiungiGiorni_(lun, k));
  var dom = giorni[6];
  var militari = mappa_(militariOrdinati_(), 'id'), ordine = {};
  militariOrdinati_().forEach(function (m, i) { ordine[m.id] = i; });
  var celle = {}; // codice|data -> [militari]
  var fuori = {}, assenti = {}, servizi = giorniServizio_();
  impieghiPeriodo_(lun, dom).forEach(function (i) {
    var c = codici[i.codice], m = militari[i.militare_id];
    if (!c || !m || i.codice === 'NOTA') return;
    var voce = { m: m, l: i.localita, c: i.codice };
    if (c.categoria === 'SER') (celle[i.codice + '|' + i.data] = celle[i.codice + '|' + i.data] || []).push(voce);
    else if (eSmonto_(i, servizi)) (celle['__smonto|' + i.data] = celle['__smonto|' + i.data] || []).push(voce);
    else if (c.categoria === 'FUO') (fuori[i.data] = fuori[i.data] || []).push(voce);
    else if (!vero_(c.presente_in_sede)) (assenti[i.data] = assenti[i.data] || []).push(voce);
  });
  var servizi = ordina_(leggi_('Codici'), 'ordine').filter(function (c) {
    return c.categoria === 'SER' && (vero_(c.attivo) || giorni.some(function (g) { return celle[c.codice + '|' + g]; }));
  });
  var elenco = function (l, conCodice) {
    if (!l || !l.length) return '<span class="vuoto">-</span>';
    return l.sort(function (a, b) { return ordine[a.m.id] - ordine[b.m.id]; }).map(function (v) {
      return escS_(nomeBreve_(v.m)) + (conCodice ? ' <small>(' + escS_(v.c + (v.l ? ' ' + v.l : '')) + ')</small>' : (v.l ? ' <small>' + escS_(v.l) + '</small>' : ''));
    }).join('<br>');
  };
  var testa = '<tr><th>Servizio</th>' + giorni.map(function (g) {
    return '<th class="n' + (festivo_(g) ? ' fest' : '') + '">' + NOMI_SETT_[parseData_(g).getUTCDay()] + ' ' + dataIt_(g).slice(0, 5) + '</th>';
  }).join('') + '</tr>';
  var righe = servizi.map(function (c) {
    return '<tr><th>' + chipS_(c.codice, codici) + '<br><small>' + escS_(c.descrizione) + '</small></th>'
      + giorni.map(function (g) { return '<td class="' + (festivo_(g) ? 'fest' : '') + '">' + elenco(celle[c.codice + '|' + g]) + '</td>'; }).join('') + '</tr>';
  }).join('');
  righe += '<tr><th>Smonto (RC)</th>' + giorni.map(function (g) { return '<td class="' + (festivo_(g) ? 'fest' : '') + '">' + elenco(celle['__smonto|' + g]) + '</td>'; }).join('') + '</tr>';
  var altro = '<tr><th>Fuori sede</th>' + giorni.map(function (g) { return '<td>' + elenco(fuori[g], true) + '</td>'; }).join('') + '</tr>'
    + '<tr><th>Assenti</th>' + giorni.map(function (g) { return '<td>' + elenco(assenti[g], true) + '</td>'; }).join('') + '</tr>';
  var titolo = 'Ordine dei servizi ' + dataIt_(lun) + ' - ' + dataIt_(dom);
  return {
    titolo: titolo,
    html: '<h2>Ordine dei servizi</h2><p class="sotto">Settimana da lunedi\' ' + dataIt_(lun) + ' a domenica ' + dataIt_(dom) + '</p>'
      + '<table>' + testa + (righe || '') + '</table><h3>Fuori sede e assenti</h3><table>' + testa.replace('Servizio', '') + altro + '</table>'
  };
}

/** Riepilogo del mese: forza, situazione giorno per giorno, impieghi di ogni militare, totali per codice. */
function stampaMese_(d, codici) {
  var anno = Number(d.anno), mese = Number(d.mese);
  if (!(anno >= 2000 && mese >= 1 && mese <= 12)) throw new Error('Mese non valido');
  var giorni = giorniMese_(anno, mese), dal = giorni[0].data, al = giorni[giorni.length - 1].data;
  var tutti = militariOrdinati_(), militari = tutti.filter(function (m) { return inForza_(m, dal, al); });
  var imp = impieghiPeriodo_(dal, al).filter(function (i) { return i.codice !== 'NOTA' && codici[i.codice]; });
  var perMilGiorno = {};
  imp.forEach(function (i) { (perMilGiorno[i.militare_id + '|' + i.data] = perMilGiorno[i.militare_id + '|' + i.data] || []).push(i); });

  // 1. giorno per giorno
  var righeG = giorni.map(function (g) {
    var forza = 0, presenti = 0, servizio = 0, fuori = 0, assenti = 0;
    militari.forEach(function (m) {
      if (!inForza_(m, g.data)) return;
      forza++;
      var l = perMilGiorno[m.id + '|' + g.data] || [];
      var ass = l.filter(function (i) { return !vero_(codici[i.codice].presente_in_sede); })[0];
      if (ass) { if (codici[ass.codice].categoria === 'FUO') fuori++; else assenti++; return; }
      if (g.festivo && !l.length) return;
      presenti++;
      if (l.some(function (i) { return codici[i.codice].categoria === 'SER'; })) servizio++;
    });
    return '<tr class="' + (g.festivo ? 'fest' : '') + '"><td>' + g.sett + ' ' + g.giorno + '</td><td class="n">' + forza + '</td><td class="n">' + presenti
      + '</td><td class="n">' + servizio + '</td><td class="n">' + fuori + '</td><td class="n">' + assenti + '</td></tr>';
  }).join('');

  // 2. per militare: periodi consecutivi dello stesso codice
  var totCod = {}, servizi = giorniServizio_();
  var righeM = militari.map(function (m) {
    var nSer = 0, nFuo = 0, nAss = 0, nSmo = 0, periodi = [], aperto = null;
    giorni.forEach(function (g) {
      var l = perMilGiorno[m.id + '|' + g.data] || [];
      var smonto = l.filter(function (i) { return eSmonto_(i, servizi); }).length;
      if (smonto) nSmo++;
      var cods = {};
      l.forEach(function (i) {
        var c = codici[i.codice]; cods[i.codice] = true; totCod[i.codice] = (totCod[i.codice] || 0) + 1;
        if (c.categoria === 'SER') nSer++;
      });
      var ass = l.filter(function (i) { return !vero_(codici[i.codice].presente_in_sede) && !eSmonto_(i, servizi); })[0];
      if (ass) { if (codici[ass.codice].categoria === 'FUO') nFuo++; else nAss++; }
      // periodi: chiudo quelli che non continuano oggi
      var nuovi = {};
      Object.keys(cods).forEach(function (c) {
        var p = aperto && aperto[c];
        if (p && p.al === aggiungiGiorni_(g.data, -1)) p.al = g.data; else { p = { c: c, dal: g.data, al: g.data }; periodi.push(p); }
        nuovi[c] = p;
      });
      aperto = nuovi;
    });
    var dett = periodi.map(function (p) {
      var a = Number(p.dal.slice(8)), b = Number(p.al.slice(8));
      return chipS_(p.c, codici) + ' ' + (a === b ? a : a + '-' + b);
    }).join(' ');
    return '<tr><td>' + escS_(nomeMil_(m)) + (m.stato === 'EXT' ? ' <small>(extra)</small>' : '') + '</td><td class="n">' + (nSer || '') + '</td><td class="n">' + (nFuo || '')
      + '</td><td class="n">' + (nAss || '') + '</td><td class="n">' + (nSmo || '') + '</td><td>' + (dett || '<span class="vuoto">-</span>') + '</td></tr>';
  }).join('');

  // 3. movimenti di forza nel mese
  var entrati = tutti.filter(function (m) { return m.data_ingresso >= dal && m.data_ingresso <= al; });
  var usciti = tutti.filter(function (m) { return m.data_uscita >= dal && m.data_uscita <= al; });
  var inizio = tutti.filter(function (m) { return inForza_(m, dal); }).length, fine = tutti.filter(function (m) { return inForza_(m, al); }).length;
  var cods = ordina_(leggi_('Codici'), 'ordine').filter(function (c) { return totCod[c.codice]; });
  var titolo = 'Riepilogo ' + MESI[mese] + ' ' + anno;
  return {
    titolo: titolo,
    html: '<h2>Riepilogo mensile - ' + MESI[mese] + ' ' + anno + '</h2>'
      + '<p class="sotto">Forza al ' + dataIt_(dal) + ': <strong>' + inizio + '</strong> &nbsp; Forza al ' + dataIt_(al) + ': <strong>' + fine + '</strong>'
      + (entrati.length ? ' &nbsp; Entrati: ' + entrati.map(function (m) { return escS_(nomeBreve_(m)) + ' (' + dataIt_(m.data_ingresso).slice(0, 5) + ')'; }).join(', ') : '')
      + (usciti.length ? ' &nbsp; Usciti: ' + usciti.map(function (m) { return escS_(nomeBreve_(m)) + ' (' + dataIt_(m.data_uscita).slice(0, 5) + ')'; }).join(', ') : '') + '</p>'
      + '<h3>Impieghi del personale</h3><table><tr><th>Militare</th><th class="n">Servizi</th><th class="n">Giorni fuori sede</th><th class="n">Giorni di assenza</th><th class="n">Smonti</th><th>Dettaglio (giorni del mese)</th></tr>'
      + (righeM || '<tr><td colspan="6" class="vuoto">Nessun militare in forza.</td></tr>') + '</table>'
      + '<h3>Situazione giorno per giorno</h3><table><tr><th>Giorno</th><th class="n">Forza</th><th class="n">Presenti in sede</th><th class="n">Di servizio</th><th class="n">Fuori sede</th><th class="n">Assenti</th></tr>' + righeG + '</table>'
      + '<h3>Totale giorni per codice</h3><table><tr>' + cods.map(function (c) { return '<th class="n">' + chipS_(c.codice, codici) + '</th>'; }).join('') + '</tr><tr>'
      + cods.map(function (c) { return '<td class="n">' + totCod[c.codice] + '</td>'; }).join('') + '</tr></table>'
      + '<p class="piede">Smonti = RC il giorno dopo una guardia, Udp o Gdg: sono nel dettaglio ma non contano come giorni di assenza. Nella situazione giorno per giorno sono tra gli assenti, come in Dati della forza. Sabato, domenica e festivi: in sede conta solo chi ha un servizio o un\'attivita\'.</p>'
  };
}

/** Salva la stampa come PDF nella cartella Esportazioni e la restituisce per lo scaricamento. */
function stampaPdf_(d, utente) {
  var s = stampa_(d, utente);
  var html = '<html><head><meta charset="utf-8"></head><body>' + s.html + '</body></html>';
  var pdf = Utilities.newBlob(html, 'text/html', s.titolo + '.html').getAs('application/pdf').setName(s.titolo + '.pdf');
  var file = DriveApp.getFolderById(impostazioni_().cartella_esportazioni).createFile(pdf);
  registra_('Stampa salvata su Drive: ' + s.titolo);
  return { nome: file.getName(), mime: 'application/pdf', base64: Utilities.base64Encode(pdf.getBytes()), url: file.getUrl() };
}
