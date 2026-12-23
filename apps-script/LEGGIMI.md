# Ruolino - versione web su Google (Fogli + Drive)

Web app condivisibile con un link. I dati restano **sul tuo Google Drive**:

* un **Foglio Google** fa da archivio (una scheda per militari, ruolino, licenze, scadenze...);
* una cartella **"Ruolino - file"** contiene:
  * `Documenti`: allegati delle scadenze (attestati, certificati, idoneità);
  * `Import`: brogliacci Excel caricati;
  * `Esportazioni`: ruolini mensili in Excel;
  * `Backup`: copia automatica ogni notte, conservate le ultime 30.

**Sicurezza.** La web app gira con l'account del proprietario. Il Foglio e la cartella **non sono condivisi con nessuno**: i colleghi vedono i dati solo attraverso l'app.
Si entra con **nome utente e password del Ruolino**, senza bisogno di un account Google. Le password sono cifrate e stanno nelle proprietà dello script, non nel Foglio.

| Ruolo | Cosa può fare |
|---|---|
| Amministratore | Tutto: configurazione, codici e colori, utenti, importazione |
| Operatore | Brogliaccio, elenco personale, licenze, scadenze con allegati |
| Consultazione | Solo lettura |

> **Attenzione ai dati personali.** Nomi, telefoni e documenti del personale stanno sul Google Drive del proprietario.
> Verifica che le disposizioni del reparto lo consentano. Attiva la verifica in due passaggi sull'account Google.

## Installazione (circa 15 minuti, una sola volta)

1. **Crea il Foglio.** Su Google Drive: *Nuovo → Fogli Google*. Chiamalo per esempio `Ruolino - dati`.
2. **Apri l'editor degli script.** Nel Foglio: *Estensioni → Apps Script*.
3. **Copia i file.** Nell'editor, rinomina il file `Codice.gs` in `Logica` e incolla il contenuto di `Logica.gs`.
   Poi crea gli altri file con il pulsante **+** e incolla il contenuto di ciascuno:
   * **Script**: `Dati`, `Setup`, `Api`, `File` (incolla i rispettivi file `.gs`);
   * **HTML**: `Index`, `App`, `Stile`, `NonAutorizzato` (incolla i rispettivi file `.html`).

   I nomi devono essere esattamente questi, senza estensione.
4. **Manifest.** Apri *Impostazioni progetto* (ingranaggio a sinistra) e spunta *Mostra il file manifest "appsscript.json"*.
   Torna all'editor, apri `appsscript.json` e sostituiscine il contenuto con quello del file `appsscript.json` di questa cartella.
5. **Salva** con l'icona del dischetto.
6. **Configurazione iniziale.** Torna al Foglio e ricarica la pagina. Compare il menu **Ruolino**: scegli **Configurazione iniziale**.
   Google chiede di autorizzare lo script. Compare l'avviso "Google non ha verificato questa app", che è normale per uno script personale:
   clicca *Avanzate → Vai a Ruolino (non sicuro) → Consenti*.
   Lo script crea le schede, i codici con i colori, i tipi di scadenza, le cartelle su Drive e il backup notturno.
   Il tuo account diventa Amministratore.
7. **La tua password.** Nel Foglio usa il menu **Ruolino → Imposta la mia password di amministratore**.
   Scegli il nome utente (ti viene proposto il tuo indirizzo email) e una password di almeno 8 caratteri, con lettere e numeri.
8. **Pubblica la web app.** Nell'editor Apps Script: *Esegui il deployment → Nuovo deployment*.
   Clicca l'ingranaggio e scegli **App web**, poi imposta:
   * *Esegui come*: **Me**;
   * *Chi ha accesso*: **Chiunque**.

   Clicca *Esegui il deployment* e copia l'**URL dell'app web**: è il link da condividere.
   Chi apre il link vede solo la pagina di accesso.
9. **Aggiungi gli utenti.** Entra nella web app e vai su **Utenti → + Aggiungi utente**: nome utente, nome, ruolo e una **password provvisoria**.
   Comunica nome utente e password provvisoria all'interessato: al primo accesso dovrà sceglierne una personale.
10. **Importa il brogliaccio.** Vai su **Importa Excel**, scegli il file `.xlsx` e indica l'anno → *Importa*.
   L'esito elenca i codici sconosciuti, che puoi sistemare in *Configurazione → Codici e colori*.

## Uso

Il menu ha sei voci: **Dati della forza**, **Brogliaccio**, **Elenco personale**, **Statistiche**, **Scadenze** e **Altro**.
In alto c'è la **ricerca veloce**: sul telefono si apre con il pulsante *Cerca*. Scrivi parte del cognome, del nome, dell'incarico o dell'impiego e tocca il risultato per aprire la scheda; Invio apre il primo.
Le pagine già viste si aprono subito e si aggiornano da sole in sottofondo.

* **Brogliaccio** (il mese, anche sul telefono):
  * Tocca uno dei **pulsanti colorati** dei codici più usati, o scegli il codice da *Altro…*, poi tocca le caselle. Sul computer puoi anche trascinare. *Cancella* svuota le caselle toccate.
  * I tocchi fatti in rapida successione partono insieme in un unico salvataggio. Se una casella non viene accettata (per esempio una GUARDIA B di lunedì), torna com'era e compare un avviso.
  * Dopo ogni modifica compare **Annulla**, che rimette tutto esattamente com'era (smonti, ore e note compresi): 12 secondi per le caselle, 60 per *Periodo*, congedo e cancellazioni. Se nel frattempo un altro utente ha cambiato quelle caselle, il programma lo dice e non tocca niente.
  * **Controlli.** Prima di salvare chiede conferma se metti un servizio a chi è assente o fuori sede, un'assenza sopra un servizio, o una guardia il cui smonto cancellerebbe quello che c'è il giorno dopo. Dopo il salvataggio avvisa se un residuo va sotto zero (solo per chi ha una spettanza inserita) o se i presenti di un giorno feriale scendono sotto la soglia. La soglia si imposta in *Altro → Configurazione → Controlli*; vuota = spenta.
  * Senza codice scelto, il tocco apre il dettaglio della casella, con località, ore e note: lì puoi aggiungere, modificare o eliminare i codici.
  * *Periodo* inserisce o cancella un codice su più giorni e più militari. *Esporta Excel* salva il mese su Drive, nella cartella `Esportazioni`.
* **Scheda militare**: si apre toccando un nome, ovunque nel programma. *Indietro*, in alto, riporta alla pagina da cui l'hai aperta. *Precedente* e *Successivo* passano al militare prima o dopo, nell'ordine dell'elenco, senza tornare alla lista. Contiene:
  * le azioni rapide *Metti in licenza*, *Registra PEFO*, *Inserisci periodo*, *Congedo*, *Vedi il suo mese* (apre il brogliaccio con la sua riga evidenziata) e *Chiama*;
  * il calendario del mese in corso, i servizi dell'anno, le licenze e le scadenze;
  * il **documento militare (CMD)**: numero, ente di rilascio, data di rilascio e di scadenza. Si inserisce dalla scheda o dalla pagina *Scadenze*, colonna *CMD*. La scadenza è in rosso se il documento è scaduto e in giallo se scade entro 90 giorni.
* **Elenco personale**: *Stampa effettivi* stampa la lista di tutto il personale effettivo, in ordine di grado. Spunta le caselle a sinistra e usa *Stampa selezionati* per stampare solo quelli. La selezione resta anche se cerchi o filtri. La stampa riporta grado, cognome, nome, incarico e impiego.
* **Statistiche**:
  * **Licenze dell'anno**: inserisci a mano la spettanza di ogni persona; il goduto viene calcolato dal brogliaccio.
    Licenze e ore di recupero godute si scalano **prima dal residuo degli anni precedenti** (dal più vecchio), poi dalla spettanza dell'anno.
    La tabella mostra per ogni contatore: *Anni prec.* (residuo a inizio anno), *Spett.*, *Goduto* e *Residuo* totale.
    Passando il mouse sul goduto si vede quanto è stato scalato dagli anni precedenti. *Copia spettanze dall'anno precedente*, a gennaio, riporta le spettanze dell'anno prima, solo dove mancano.
  * **Licenze: riepilogo anni**: per ogni anno quanto resta di quella spettanza, e il residuo totale.
  * **Servizi**: quante guardie, Udp e Gdg ha fatto ognuno nel mese o nell'anno, con chi ne ha fatti di meno in verde.
  * **Fine anno**: chi ha ancora giorni o ore da godere (residuo degli anni precedenti più quello dell'anno), i giorni lavorativi rimasti, e in rosso chi ha più giorni da godere che giorni lavorativi rimasti. *pianifica* apre l'inserimento del periodo. Il residuo non va riportato a mano: dal 1° gennaio è nel residuo totale del riepilogo anni.
  * **Stampe**:
    * **Ordine dei servizi della settimana**: guardie, Udp, Gdg e smonti di ogni giorno, con chi è fuori sede e chi è assente;
    * **Riepilogo mensile per il comandante**: forza, entrati e usciti; per ogni militare servizi, giorni fuori sede e di assenza con i periodi; la situazione giorno per giorno.

    *Stampa* usa la stampante, mentre *Salva PDF su Drive* mette il PDF in `Esportazioni`.
* **RC e RC FEST**:
  * **RC** (recupero compensativo) scala le *Ore di recupero* secondo l'orario: lun-gio 8 ore, ven 4 ore, sabato, domenica e festivi 0 (modificabile in *Configurazione → Orario di lavoro*). L'RC del giorno dopo un servizio (guardie, Udp, Gdg) è lo smonto e non scala ore.
  * **RC FEST** (recupero festivo) vale un giorno intero di assenza e non scala ore. Il programma non permette di metterlo il giorno dopo un servizio, perché lì spetta lo smonto.
* **Scadenze**: clicca su una casella per registrare o rinnovare (*rinnova*). Nel modulo puoi **allegare un PDF o una foto**: il file finisce su Drive in `Documenti` e *doc* lo scarica.
* **Dati della forza → Cosa c'è da fare**: chi monta il giorno dopo, chi rientra e cosa scade nei 7 giorni successivi, e i giorni con pochi presenti se la soglia è impostata. Il rientro tiene conto di festivi e RC: licenza fino a venerdì = rientro lunedì.
* **Dati della forza → Stampa**: foglio A4 con riepilogo e situazione nominativa di tutto il personale.
* **Altro**: Configurazione, Importa Excel, Utenti, Registro, la cartella su Drive e Cambia password. Ognuno vede solo le voci del proprio ruolo.
  * **Configurazione**: codici con colori, tipi di scadenza, contatori, gradi, orario, *Backup ora*.
    Un codice si può eliminare anche se è già inserito nel brogliaccio: il programma dice in quante caselle è usato e, dopo la conferma, cancella anche quelle caselle e gli RC di smonto messi in automatico. Per tenere lo storico, invece, basta disattivarlo.
  * **Archivio anni**: sposta in un Foglio separato il brogliaccio di un anno chiuso. L'anno resta consultabile e i residui non cambiano.
* Dopo **30 minuti di inattività** l'app chiude la sessione. Assegnare una nuova password chiude le sessioni aperte di quell'utente.
* **Password dimenticata:** l'amministratore seleziona l'utente in *Utenti* e preme **Nuova password provvisoria**.

## Aggiornare il programma

Il numero di versione si vede accanto al logo, nella pagina di accesso e in *Altro*. Dopo un aggiornamento controlla che sia cambiato.

Quando cambia il codice: incolla i file aggiornati nell'editor, poi
*Esegui il deployment → Gestisci deployment → modifica (matita) → Versione: Nuova versione → Esegui il deployment*.
Il link resta lo stesso.

## Note

* Per velocità l'app tiene le tabelle in una memoria temporanea di Google, che si aggiorna da sola a ogni modifica fatta dall'app.
  Se modifichi qualcosa **a mano nel Foglio**, la memoria di quella scheda si svuota da sola. Se qualcosa non torna, usa il menu del Foglio **Ruolino → Svuota memoria temporanea**.
* **Scadenze ad anno solare** (es. PEFO): vanno fatte ogni anno e scadono il 31 dicembre dell'anno in cui sono state fatte. Si imposta per ogni tipo in *Configurazione → Tipi di scadenza*.
* Ogni modifica viene annotata nella pagina *Registro*. Il Foglio conserva comunque la propria cronologia delle versioni.
* **Copie del programma.** Se fai una copia del Foglio (*File → Crea una copia*), alla prima apertura il programma lo capisce e crea cartelle proprie accanto alla copia, senza mai usare quelle dell'originale.
* Il Foglio e la cartella restano privati: **non condividerli**. Chi avesse accesso al Foglio potrebbe modificare dati e programma.
* **Per provare le modifiche senza Google**, con soli dati inventati: `node --test apps-script/test/*.test.js` (prove automatiche), `node apps-script/test/simulatore.js` (apre l'app sul computer) e `node apps-script/test/interfaccia.js` (prova nel browser, serve Playwright).

## Versioni

| Versione | Data | Novità |
|---|---|---|
| 2.7 | 23/12/2026 | Controlli sugli errori, con soglia dei presenti. CMD nelle Scadenze e in Dati della forza. Annulla anche per periodi, congedo e cancellazioni. "Cosa c'è da fare" in Dati della forza. |
| 2.6 | 01/12/2026 | Precedente/Successivo nella scheda militare. Eliminazione dei codici anche se usati nel brogliaccio (con le caselle). Tolto "Colori per famiglia". Colonne più equilibrate nelle stampe (ordine dei servizi e riepilogo mensile). |
| 2.5 | 01/12/2026 | Pulsante *Indietro* nella scheda militare. Documento militare (CMD) nell'anagrafica. Tolte le icone: al loro posto ci sono parole (Menu, Cerca, Password, Chiudi...). |
| 2.4 | 30/11/2026 | Colonna Goduto più pulita: tolta la scritta "da anni prec." (resta nel suggerimento al passaggio del mouse). |
| 2.3 | 30/11/2026 | Licenze e recuperi si scalano prima dal residuo degli anni precedenti. Numero di versione visibile nel programma. |
| 2.2 | 30/11/2026 | Stampa dell'elenco del personale (effettivi o selezionati). |
| 2.1 | 29/11/2026 | Versione unica: le funzioni della 2.0 nel Ruolino. Licenze a fine anno, stampe pronte. RC FEST è un giorno di assenza, non scala ore e non si può mettere il giorno dopo un servizio. |
| 2.0 | 28/11/2026 | Pagine istantanee, codici a pulsanti, Annulla, scheda militare con azioni rapide, menu corto, ricerca veloce, colori per famiglia, salvataggi raggruppati. |
| 1.x | 11/2026 | Prima versione web: brogliaccio, licenze, scadenze, servizi, accesso con password. |
