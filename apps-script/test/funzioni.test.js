// Prove sul programma intero con dati inventati: node --test apps-script/test/*.test.js
const test = require('node:test'), assert = require('node:assert');
const { crea, popola } = require('./simulatore.js');
const OGGI = '2026-12-14'; // lunedi'
const avvia = () => { const sim = crea(); return { sim, ...popola(sim, OGGI) }; };
const ordinati = (sim) => sim.tabella('Impieghi').map(({ _riga, ...o }) => JSON.stringify(o)).sort();
const codici = (sim, m, g) => sim.tabella('Impieghi').filter((i) => i.militare_id === m && i.data === g).map((i) => i.codice);

test('accesso: senza sessione non si legge, consultazione non scrive', () => {
  const { sim, api, id } = avvia();
  assert.ok(sim.chiama('militari', {}).login);
  api('utenteSalva', { email: 'lettore', ruolo: 'Consultazione', password: 'Lettore123' });
  const t = sim.chiama('login', { utente: 'lettore', password: 'Lettore123' }).ok.token;
  sim.chiama('cambiaPassword', { password: 'Lettore456', _token: t });
  assert.ok(sim.chiama('militari', { _token: t }).ok);
  for (const a of ['annulla', 'periodo', 'celleSalva', 'controlliSalva'])
    assert.match(sim.chiama(a, { ids: ['x'], militari: [id.KILO], operazioni: [], _token: t }).errore, /non consentita/);
});

test('guardia a chi e\' in licenza o fuori sede: chiede conferma e non salva', () => {
  const { sim, api, id } = avvia(), prima = ordinati(sim);
  const r = api('celleSalva', { operazioni: [
    { militare_id: id.ALFA, data: OGGI, codice: 'GUARDIA A', sostituisci: true }, { militare_id: id.BRAVO, data: OGGI, codice: 'Gdg', sostituisci: true }] });
  assert.equal(r.daConfermare.length, 2); assert.match(r.daConfermare[0].testo, /ALFA 14\/12: ha gia' LIC ORD/); assert.match(r.daConfermare[1].testo, /S\.S\. VENEZIA/);
  assert.equal(r.annulla, ''); assert.deepEqual(ordinati(sim), prima);
  api('celleSalva', { conferma: true, operazioni: [{ militare_id: id.ALFA, data: OGGI, codice: 'GUARDIA A', sostituisci: true }] });
  assert.deepEqual(codici(sim, id.ALFA, OGGI), ['GUARDIA A']);
});

test('lo smonto non cancella in silenzio cio\' che c\'e\' il giorno dopo', () => {
  const { api, id } = avvia();
  api('periodo', { militari: [id.KILO], codice: 'LIC ORD', dal: '2026-12-16', al: '2026-12-18' });
  assert.match(api('celleSalva', { operazioni: [{ militare_id: id.KILO, data: '2026-12-15', codice: 'GUARDIA A', sostituisci: true }] }).daConfermare[0].testo, /giorno dopo ha LIC ORD/);
});

test('licenza sopra una guardia: conferma da periodo e da casella; casi normali senza domande', () => {
  const { api, id } = avvia();
  assert.match(api('periodo', { militari: [id.CHARLIE, id.KILO], codice: 'LIC ORD', dal: OGGI, al: '2026-12-18', sostituisci: true }).daConfermare.join(), /CHARLIE 15\/12: ha gia' GUARDIA A/);
  assert.match(api('cellaSalva', { militare_id: id.CHARLIE, data: '2026-12-15', codice: 'RMD' }).daConfermare.join(), /GUARDIA A/);
  for (const c of ['GUARDIA A', 'LIC ORD', 'VM']) assert.equal(api('cellaSalva', { militare_id: id.LIMA, data: '2026-12-21', codice: c, sostituisci: true }).daConfermare?.length, c === 'LIC ORD' ? 1 : undefined);
});

test('annulla riporta tutto identico: periodo, periodo cancellato, congedo, fine mese, ore a mano', () => {
  const { sim, api, id } = avvia();
  api('cellaSalva', { militare_id: id.LIMA, data: '2026-12-31', codice: 'RC', quantita: '3', note: 'mezza giornata' });
  api('periodo', { militari: [id.KILO], codice: 'LIC ORD', dal: '2027-01-01', al: '2027-01-02' });
  const prima = ordinati(sim), mil = sim.tabella('Militari');
  const prova = (nome, f) => { const r = f(); assert.ok(r.annulla, nome); assert.notDeepEqual(ordinati(sim), prima, nome); api('annulla', { ids: [r.annulla] });
    assert.deepEqual(ordinati(sim), prima, nome); assert.deepEqual(sim.tabella('Militari'), mil, nome); };
  const tutti = Object.values(id);
  prova('periodo', () => api('periodo', { militari: tutti, codice: 'LIC ORD', dal: '2026-12-10', al: '2026-12-31', sostituisci: true, conferma: true }));
  prova('cancella in avanti', () => api('periodoElimina', { militari: tutti, dal: '2026-12-01', al: '' }));
  prova('congedo di un extra', () => api('periodo', { militari: [id.LIMA], codice: 'CONGEDO', dal: '2026-12-20', al: '2026-12-20' }));
  prova('guardia il 31', () => api('celleSalva', { conferma: true, operazioni: [{ militare_id: id.KILO, data: '2026-12-31', codice: 'GUARDIA A', sostituisci: true }] }));
  prova('ore a mano', () => api('cellaElimina', { militare_id: id.LIMA, data: '2026-12-31' }));
});

test('annulla: piu\' operazioni in ordine inverso, una sola volta, mai sopra le modifiche di altri', () => {
  const { sim, api, id, token } = avvia(), prima = ordinati(sim);
  const metti = (g, c) => api('celleSalva', { conferma: true, operazioni: [{ militare_id: id.JULIET, data: g, codice: c, sostituisci: true }] }).annulla;
  const a = metti('2026-12-21', 'GUARDIA A'), b = metti('2026-12-22', 'LIC ORD');
  api('annulla', { ids: [b, a] }); assert.deepEqual(ordinati(sim), prima);
  assert.match(sim.chiama('annulla', { ids: [a], _token: token }).errore, /troppo tempo/);
  const c = metti('2026-12-21', 'LIC ORD'); metti('2026-12-21', 'VM');
  assert.match(sim.chiama('annulla', { ids: [c], _token: token }).errore, /modificate/); assert.deepEqual(codici(sim, id.JULIET, '2026-12-21'), ['VM']);
});

test('avvisi: residuo sotto zero e presenti sotto la soglia', () => {
  const { sim, api, id, token } = avvia();
  const lic = (c, al) => api('periodo', { militari: [id[c]], codice: 'LIC ORD', dal: '2026-10-01', al });
  assert.deepEqual(lic('KILO', '2026-10-20').avvisi, []);
  assert.match(lic('JULIET', '2026-11-05').avvisi.join(), /JULIET: Licenza ordinaria 2026 sotto zero \(-6 giorni\)/);
  assert.deepEqual(api('periodo', { militari: [id.KILO], codice: 'RC', dal: '2026-12-21', al: '2026-12-21' }).avvisi, [], 'nessuna spettanza di ore: nessun avviso');
  assert.match(sim.chiama('controlliSalva', { soglia_presenti: 'x', _token: token }).errore, /intero/);
  api('controlliSalva', { soglia_presenti: '9' }); assert.equal(api('avvio').config.sogliaPresenti, 9);
  // 14/12: 12 in forza, 3 via -> 9; uno in meno e' sotto soglia, sabato 19 non conta
  assert.match(api('periodo', { militari: [id.KILO], codice: 'RMD', dal: '2026-12-14', al: '2026-12-14' }).avvisi.join(), /soglia di 9: 14\/12 \(8\)/);
  assert.deepEqual(api('periodo', { militari: [id.KILO], codice: 'RMD', dal: '2026-12-19', al: '2026-12-19' }).avvisi, []);
  api('controlliSalva', { soglia_presenti: '' }); assert.equal(api('avvio').config.sogliaPresenti, 0);
});

test('CMD tra le scadenze, anche in Dati della forza', () => {
  const { api, id } = avvia(), s = api('scadenze', { oggi: OGGI }), f = api('situazione', { data: OGGI, oggi: OGGI });
  assert.equal(s.cmd[id.GOLF], 'scaduta'); assert.equal(s.cmd[id.HOTEL], 'in_scadenza'); assert.equal(s.cmd[id.ALFA], undefined);
  assert.ok(f.scadute.some((x) => x.militare_id === id.GOLF && /CMD/.test(x.tipo))); assert.ok(f.inScadenza.some((x) => x.militare_id === id.HOTEL));
});

test('cosa c\'e\' da fare: chi monta, chi rientra, cosa scade', () => {
  const { api, id } = avvia();
  // licenza fino a venerdi' 18: rientra lunedi' 21; licenza spezzata dal fine settimana: non rientra
  api('periodo', { militari: [id.INDIA], codice: 'LIC ORD', dal: '2026-12-14', al: '2026-12-18' });
  api('periodo', { militari: [id.JULIET], codice: 'LIC ORD', dal: '2026-12-14', al: '2026-12-23', escludiFestivi: true });
  const x = api('situazione', { data: OGGI, oggi: OGGI }).daFare;
  assert.deepEqual(x.montano.map((g) => [g.codice, g.militari.map((m) => m.id)]), [['GUARDIA A', [id.CHARLIE]], ['Gdg', [id.DELTA]]]);
  assert.deepEqual(x.rientri.map((r) => [r.id, r.data]), [[id.ALFA, '2026-12-17'], [id.ECO, '2026-12-18'], [id.INDIA, '2026-12-21']]);
  assert.deepEqual(x.scadono.map((g) => [g.tipo, g.data]), [['Tiri', '2026-12-18'], ['Documento militare (CMD)', '2026-12-19']]);
  assert.deepEqual(x.pochi, []);
});
