# Ruolino - controllo del personale

Web app su **Google Apps Script** per il ruolino del personale. I dati stanno in un Foglio Google privato sul Drive del proprietario.

* **Dati della forza**: presenti, di servizio, fuori sede, assenti, liberi nei festivi. Stampa con situazione nominativa.
* **Brogliaccio**: griglia mensile con codici a pulsanti colorati, salvataggi raggruppati, *Annulla*, inserimento per periodi, smonto automatico dopo guardie, Udp e Gdg, congedo che fa perdere la forza.
* **Scheda militare** con azioni rapide (licenza, PEFO, periodo, congedo, il suo mese) e **ricerca veloce** in alto.
* **Elenco personale**, ordinato per grado.
* **Statistiche**: licenze dell'anno, riepilogo pluriennale, servizi per militare, licenze da godere a fine anno, stampe pronte (ordine dei servizi settimanale, riepilogo mensile, PDF su Drive).
* **Scadenze** con allegati.
* **Configurazione**: codici e colori (anche per famiglia), orario, gradi, archivio degli anni passati.
* **Utenti**: accesso con nome utente e password, ruoli Amministratore, Operatore e Consultazione, uscita automatica dopo 30 minuti di inattività.

Il codice e la guida di installazione sono nella cartella [`apps-script/`](apps-script/LEGGIMI.md).

Prove della logica: `node --test apps-script/test/logica.test.js`.
