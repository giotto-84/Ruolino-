// Prova dell'interfaccia nel browser: node apps-script/test/interfaccia.js [cartella schermate]   (serve Playwright)
const { chromium, devices } = require('playwright'), { spawn } = require('child_process'), path = require('path');
const PORTA = 8799, B = 'http://localhost:' + PORTA, S = process.argv[2];
let falliti = 0;
const ok = (t, c, v) => { if (!c) falliti++; console.log((c ? 'OK     ' : 'ERRORE ') + t + (c ? '' : '  ' + JSON.stringify(v))); };
(async () => {
  const srv = spawn('node', [path.join(__dirname, 'simulatore.js'), PORTA], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((r) => srv.stdout.once('data', r));
  const b = await chromium.launch(), errori = [];
  try {
    for (const [nome, opz] of [['PC', { viewport: { width: 1366, height: 860 }, deviceScaleFactor: 2 }], ['iPhone', devices['iPhone 13']]]) {
      const p = await (await b.newContext(opz)).newPage(); let domande = [], risposta = true;
      p.on('pageerror', (e) => errori.push(nome + ': ' + e.message));
      p.on('dialog', (d) => { domande.push(d.message()); return risposta ? d.accept() : d.dismiss(); });
      const foto = (f) => S && p.screenshot({ path: path.join(S, nome + '_' + f + '.png') });
      const vai = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(900); };
      const largo = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2);
      await p.goto(B); await p.fill('#login-utente', 'admin'); await p.fill('#pw1', 'Admin12345'); await p.click('#btn-login'); await p.waitForSelector('.da-fare');
      const fare = await p.locator('.da-fare').innerText();
      ok(nome + ' da fare: montano, rientrano, scadono', /GUARDIA A/.test(fare) && /ALFA/.test(fare) && /Tiri/.test(fare), fare);
      ok(nome + ' schermo', await p.evaluate(() => innerWidth) === (nome === 'PC' ? 1366 : 390));
      ok(nome + ' larghezza Dati della forza', !(await largo())); await foto('1_dafare');
      // inserimento rapido con conflitto: prima no, poi si'
      const g = await p.evaluate(() => oggi()), m = await p.evaluate(() => MIL_CACHE.length || api('militari', {}, true).then((l) => { MIL_CACHE = l; }));
      const id = (c) => p.evaluate((x) => MIL_CACHE.find((y) => y.cognome === x).id, c), alfa = await id('ALFA'), kilo = await id('KILO'), golf = await id('GOLF');
      const cella = (i, d = g) => p.locator(`td.cella[data-m="${i}"][data-d="${d}"]`), testo = async (i) => (await cella(i).innerText()).trim();
      await vai('ruolino'); await p.click('.cod-btn[data-cod="GUARDIA A"]');
      risposta = false; await cella(alfa).click(); await p.waitForTimeout(1500);
      ok(nome + ' conflitto: rinuncio, resta la licenza', /ALFA.*LIC ORD/s.test(domande.join()) && await testo(alfa) === 'LIC ORD' && await p.locator('#barra-annulla').isHidden(), [domande, await testo(alfa)]);
      risposta = true; domande = []; await cella(alfa).click(); await p.waitForTimeout(1800);
      ok(nome + ' conflitto: confermo, entra la guardia', domande.length === 1 && await testo(alfa) === 'GUARDIA A', [domande, await testo(alfa)]);
      await p.click('#barra-annulla button'); await p.waitForTimeout(1500);
      ok(nome + ' annulla la guardia: torna la licenza', await testo(alfa) === 'LIC ORD', await testo(alfa));
      ok(nome + ' il giorno di oggi e\' in vista', await p.evaluate(() => { const r = document.querySelector('th.oggi').getBoundingClientRect(); return r.left > 0 && r.right <= innerWidth; }));
      await p.click('.cod-btn[data-cod="GUARDIA A"]'); // spengo il codice scelto
      // periodo: annulla
      domande = []; await p.click('button:has-text("Periodo")'); await p.waitForSelector('#modulo');
      await p.selectOption('#modulo [name=militari]', [alfa, kilo]); await p.selectOption('#modulo [name=codice]', 'RMD'); await p.check('#modulo [name=sostituisci]');
      await p.click('#salva'); await p.waitForTimeout(1800);
      ok(nome + ' periodo inserito, con Annulla', await testo(kilo) === 'RMD' && await testo(alfa) === 'RMD' && /RMD: 2 giorni/.test(await p.locator('#barra-annulla').innerText()), await p.locator('#barra-annulla').innerText());
      await foto('2_periodo'); await p.click('#barra-annulla button'); await p.waitForTimeout(1500);
      ok(nome + ' periodo annullato', await testo(kilo) === '' && await testo(alfa) === 'LIC ORD', [await testo(kilo), await testo(alfa)]);
      // dettaglio casella: salva, chiude, si annulla
      await cella(kilo).click(); await p.waitForSelector('#dlg[open] #modulo'); await p.selectOption('#modulo [name=codice]', 'VM'); await p.click('#salva'); await p.waitForTimeout(1200);
      ok(nome + ' casella dal dettaglio', await testo(kilo) === 'VM' && !(await p.locator('#dlg').evaluate((d) => d.open)));
      await p.click('#barra-annulla button'); await p.waitForTimeout(1300); ok(nome + ' annulla dal dettaglio', await testo(kilo) === '');
      // errore visibile sopra la finestra aperta
      await cella(kilo).click(); await p.waitForSelector('#dlg[open] #modulo'); await p.fill('#modulo [name=al]', '2020-01-01'); await p.click('#salva'); await p.waitForTimeout(200);
      ok(nome + ' errore davanti alla finestra', await p.evaluate(() => { const r = document.querySelector('.msg.error').getBoundingClientRect(); return !!document.elementFromPoint(r.x + 5, r.y + 5).closest('.msg'); }));
      await p.evaluate(() => chiudiDialogo());
      // controlli: soglia
      await vai('config/Controlli'); await p.click('text=modifica'); await p.fill('#modulo [name=soglia_presenti]', '12'); await p.click('#salva'); await p.waitForTimeout(1500);
      ok(nome + ' soglia salvata', /meno di 12/.test(await p.locator('main').innerText())); await foto('3_controlli');
      await vai('ruolino'); ok(nome + ' tornando, oggi e\' in vista', await p.evaluate(() => { const r = document.querySelector('th.oggi').getBoundingClientRect(); return r.left > 0 && r.right <= innerWidth; })); ok(nome + ' totali in rosso', await p.locator('td.sotto-soglia').count() > 0); await foto('4_brogliaccio');
      await vai('militare/' + kilo); await p.click('text=Metti in licenza'); await p.waitForSelector('#modulo'); await p.fill('#modulo [name=al]', await p.evaluate(() => piuGiorni(oggi(), 45))); await p.click('#salva'); await p.waitForTimeout(1500);
      ok(nome + ' avvisi residuo e soglia', /KILO: Licenza ordinaria/.test(await p.locator('#avvisi').innerText()) && /soglia di 12/.test(await p.locator('#avvisi').innerText()), await p.locator('#avvisi').innerText()); await foto('5_avvisi');
      await p.click('#barra-annulla button'); await p.waitForTimeout(1300);
      ok(nome + ' dopo Annulla spariscono gli avvisi', await p.locator('.msg.attenzione').count() === 0);
      // CMD
      await vai('scadenze'); ok(nome + ' colonna CMD', await p.locator('td.st-scaduta button').count() === 1); await foto('6_scadenze');
      await p.locator('td.st-scaduta button').click(); await p.waitForSelector('#modulo'); const vecchia = await p.inputValue('#modulo [name=cmd_scadenza]');
      await p.fill('#modulo [name=cmd_scadenza]', '2040-01-01'); await p.click('#salva'); await p.waitForTimeout(1300);
      ok(nome + ' CMD rinnovato', await p.locator('td.st-scaduta button').count() === 0);
      await vai('militare/' + golf); await p.click('text=Modifica anagrafica'); await p.waitForSelector('#modulo');
      ok(nome + ' anagrafica con dati freschi', await p.inputValue('#modulo [name=cmd_scadenza]') === '2040-01-01'); await p.fill('#modulo [name=cmd_scadenza]', vecchia); await p.click('#salva'); await p.waitForTimeout(1300);
      for (const h of ['situazione', 'scadenze', 'config/Controlli', 'militare/' + golf]) { await vai(h); ok(nome + ' larghezza ' + h.split('/')[0], !(await largo())); }
      await p.evaluate(() => api('controlliSalva', { soglia_presenti: '' })); await p.waitForTimeout(500);
    }
    ok('nessun errore JavaScript', !errori.length, errori);
  } catch (e) { falliti++; console.log('ERRORE ' + e.message.slice(0, 600)); console.log(errori); }
  await b.close(); srv.kill(); process.exit(falliti ? 1 : 0);
})();
