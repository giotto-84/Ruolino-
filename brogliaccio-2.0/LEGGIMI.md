# Brogliaccio 2.0 - versione web su Google (Fogli + Drive)

> **Copia di prova** del programma Ruolino, con le novità 1, 2, 3, 4 e 7. Usa un Foglio e cartelle **propri**: non tocca mai l'originale.
>
> **Novità della 2.0**
> 1. **Pagine istantanee.** Le pagine già viste si aprono subito dalla memoria del browser e si aggiornano da sole in sottofondo. Dopo l'accesso vengono precaricati Dati della forza, Brogliaccio del mese, Elenco personale e Scadenze. La memoria vale solo per la scheda aperta e si svuota all'uscita.
> 2. **Brogliaccio:** resta la sola vista del mese, anche sul telefono. *Vedi il suo mese* dalla scheda apre il mese ed evidenzia la riga del militare.
> 3. **Codici a pulsanti colorati.** I codici più usati nel mese sono sempre visibili come pulsanti; gli altri si trovano in *Altro…*. Si sceglie un codice e si toccano le caselle; *✖ Cancella* svuota le caselle toccate.
> 4. **Annulla.** Dopo ogni modifica di una casella compare per 12 secondi il pulsante *Annulla*, che rimette le caselle com'erano, compreso lo smonto delle guardie.
> 6. **Menu più corto.** Le voci sono Dati della forza, Brogliaccio, Elenco personale, **Statistiche** (Licenze dell'anno, Riepilogo anni e Servizi, come schede della stessa pagina), Scadenze e **⚙ Altro**. In *⚙ Altro* ci sono Configurazione, Importa Excel, Utenti, Registro, la cartella su Drive e Cambia password: ognuno vede solo le voci del proprio ruolo.
> 8. **Ricerca veloce.** In alto (sul telefono con la 🔍) scrivi parte del cognome, nome, incarico o impiego e tocchi il risultato per aprire la scheda. Invio apre il primo.
> 9. **Colori per famiglia.** In *Configurazione → Codici e colori → 🎨 Colori per famiglia* compare l'anteprima: assenze nei rossi, servizi nei gialli, fuori sede nei verdi, attività nei blu, il resto nei grigi. La famiglia è la *categoria* del codice. Puoi togliere la spunta alle famiglie di cui vuoi tenere i colori attuali; nulla cambia finché non premi *Applica*. Nel brogliaccio anche la legenda e il menu *Altro…* sono divisi per famiglia.
> 12. **Salvataggi raggruppati.** Con i pulsanti dei codici, i tocchi fatti in rapida successione partono insieme in un unico salvataggio (per esempio 5 caselle = 1 sola richiesta a Google). Se una casella non è accettata, come una GUARDIA B di lunedì, torna com'era e compare l'avviso; le altre restano salvate.
> 16. **Licenze a fine anno** (*Statistiche → Fine anno*). Per ogni contatore mostra chi ha ancora giorni o ore da godere: il residuo degli anni precedenti più quello dell'anno, ordinati dal più alto.
>     - In alto: quanti militari hanno ancora giorni, il totale da godere, i giorni lavorativi rimasti nell'anno e chi ha più giorni da godere che giorni lavorativi rimasti (in rosso).
>     - Quello che è già inserito nel brogliaccio, anche nei giorni futuri, non compare: è già pianificato.
>     - *pianifica* apre l'inserimento del periodo con il codice giusto, per esempio LIC ORD.
>     - Il residuo non va riportato a mano: dal 1° gennaio è nel *Riepilogo anni*, nel residuo totale.
> 17. **Stampe pronte** (*Statistiche → Stampe*):
>     - **Ordine dei servizi della settimana** (da lunedì a domenica): chi è di guardia, Udp e Gdg ogni giorno, gli smonti, chi è fuori sede e chi è assente. Si stampa su A4 orizzontale.
>     - **Riepilogo mensile per il comandante**: la forza a inizio e fine mese, chi è entrato e chi è uscito, e per ogni militare servizi, giorni fuori sede e giorni di assenza (gli smonti non contano come assenza), con il dettaglio dei periodi (es. *LIC ORD 3-10*). Poi la situazione giorno per giorno.
>     - **Stampa** usa la stampante del computer (o *Salva come PDF* del browser). **Salva PDF su Drive** crea il PDF nella cartella *Esportazioni* e lo scarica.
> 7. **Scheda militare.** Toccando un nome si apre la scheda, con le azioni rapide *Metti in licenza*, *Registra PEFO*, *Inserisci periodo*, *Congedo*, *Vedi il suo mese* e *Chiama*. La scheda mostra anche il calendario del mese in corso e i servizi dell'anno.
>
> **Installare la copia:** apri il Foglio `Brogliaccio 2.0 - dati` → *Estensioni → Apps Script* e sostituisci i file con quelli di questa cartella.
> Poi, dal menu del Foglio, esegui **Configurazione iniziale**: crea le cartelle `Brogliaccio 2.0 - file` accanto al Foglio.
> Esegui anche **Imposta la mia password di amministratore** e infine *Esegui il deployment → Nuovo deployment* (App web, Esegui come: Me, Chi ha accesso: Chiunque).
> Il nuovo deployment ha un **link diverso** da quello del Ruolino attuale.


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

* **Ruolino**: scegli un codice in *Inserimento rapido* e clicca (o trascina) sulle caselle.
  Senza codice scelto, il clic apre il dettaglio della casella, con località, ore e note.
  *Esporta Excel* salva il mese su Drive, nella cartella `Esportazioni`.
* **Scadenze**: clicca su una casella per registrare o rinnovare (↻). Nel modulo puoi **allegare un PDF o una foto**:
  il file finisce su Drive in `Documenti` e la graffetta 📎 lo scarica.
* **Licenze**: inserisci a mano la spettanza di ogni persona. Il goduto viene calcolato dal ruolino.
  **RC** (recupero compensativo) scala le *Ore di recupero* secondo l'orario: lun-gio 8 ore, ven 4 ore, sabato, domenica e festivi 0.
  L'RC del giorno dopo un servizio (guardie, Udp, Gdg) è lo smonto e non scala ore.
  **RC FEST** (recupero festivo) vale un giorno intero di assenza e non scala ore. Il programma non permette di metterlo il giorno dopo un servizio, perché lì spetta lo smonto.
  (modificabile in *Configurazione → Orario di lavoro*).
* **Servizi**: quante guardie, Udp e Gdg ha fatto ognuno nel mese o nell'anno, con chi ne ha fatti di meno in verde.
* **Dati della forza → Stampa**: foglio A4 con riepilogo e situazione nominativa di tutto il personale.
* **Licenze → Copia spettanze dall'anno precedente**: a gennaio riporta le spettanze dell'anno prima, solo dove mancano.
* **Configurazione → Archivio anni**: sposta in un Foglio separato il brogliaccio di un anno chiuso. L'anno resta consultabile e i residui non cambiano.
* Dopo **30 minuti di inattività** l'app chiude la sessione. Assegnare una nuova password chiude le sessioni aperte di quell'utente.
* **Configurazione**: codici con colori, tipi di scadenza, contatori, gradi, orario, *Backup ora*.
* **Password dimenticata:** l'amministratore seleziona l'utente in *Utenti* e preme **Nuova password provvisoria**.

## Aggiornare il programma

Quando cambia il codice: incolla i file aggiornati nell'editor, poi
*Esegui il deployment → Gestisci deployment → modifica (matita) → Versione: Nuova versione → Esegui il deployment*.
Il link resta lo stesso.

## Note

* Per velocità l'app tiene le tabelle in una memoria temporanea di Google, che si aggiorna da sola a ogni modifica fatta dall'app.
  Se modifichi qualcosa **a mano nel Foglio**, la memoria di quella scheda si svuota da sola. Se qualcosa non torna, usa il menu del Foglio **Ruolino → Svuota memoria temporanea**.
* **Scadenze ad anno solare** (es. PEFO): vanno fatte ogni anno e scadono il 31 dicembre dell'anno in cui sono state fatte. Si imposta per ogni tipo in *Configurazione → Tipi di scadenza*.
* Ogni modifica viene annotata nella pagina *Registro*. Il Foglio conserva comunque la propria cronologia delle versioni.
* Il Foglio e la cartella restano privati: **non condividerli**. Chi avesse accesso al Foglio potrebbe modificare dati e programma.
* Per provare la logica: `node --test apps-script/test/logica.test.js`.
