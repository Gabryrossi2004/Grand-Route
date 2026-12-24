# Guida pratica dei paesi

Richiesta di Gabriele del 23/12/2026: Zefiro deve diventare una vera guida, preparata sui paesi in anticipo, così usa meno AI.

## Che cosa contiene
Per ogni paese 15 argomenti brevi, in italiano e in inglese: valigia, usanze, divieti, acqua, salute, sicurezza, emergenze, internet, mance, acquisti, orari, bambini, frasi, prenotare, errori.
I testi sono in `src/data/practical/gruppo-N.json`; l'indice è `src/data/practical/index.ts` (ogni gruppo nuovo va aggiunto a `FILES`).

Li usano, senza AI: la scheda paese (anche quella condivisa con il cliente), «Chiedi al Mappamondo», la barra «Cosa vuoi fare?» dell'agenzia e la chat del cliente.

## Come si scrive un paese
1. Si leggono Lonely Planet (articoli «things to know before traveling»), National Geographic, blog di tour operator (WeRoad) e le pagine ufficiali del governo britannico (`gov.uk/foreign-travel-advice/<paese>`: getting-help, safety-and-security, health).
2. Si riscrivono i fatti con parole nostre: mai copiare frasi.
3. Numeri di emergenza, leggi, divieti e obblighi: conferma su una fonte ufficiale. Se resta un dubbio, il testo dice «da verificare» oppure il dato non si scrive.
4. Niente controlli sulla scadenza del passaporto (scelta di Gabriele): solo promemoria neutri.
5. `npx tsx scripts/check-practical.ts` controlla lunghezza, argomenti mancanti, doppioni, numeri uguali nelle due lingue e una serie di domande con la risposta attesa.

## Quanto sono verificati i testi
Non tutte le frasi hanno una fonte propria. I consigli generali (valigia, frasi, errori) vengono da conoscenze generali e dalle letture sopra. I punti delicati sono stati confrontati il 23/12/2026 con le pagine ufficiali britanniche per: Marocco, Maldive, Perù, Thailandia, Egitto, Tanzania, Vietnam, Turchia, Indonesia, India, Kenya, Emirati, Giappone, Messico, Sudafrica, Grecia, Spagna, Francia, Portogallo, Stati Uniti. Quelle pagine non parlano di tutto: per esempio non confermano le regole sul fumo in spiaggia (Francia, Spagna) e sul costume in città in Portogallo, che vengono da altre letture. Per il Regno Unito il confronto è da fare.

## Da ricontrollare ogni anno
Numeri di emergenza, divieti (sigarette elettroniche, droni, alcol), tasse e assicurazioni obbligatorie (Tanzania: in tutto il paese dal 1° ottobre 2026), prenotazioni obbligatorie, prezzi citati.

## Paesi
- **Gruppo 1 (23/12/2026):** Giappone, Thailandia, Egitto, Stati Uniti, Messico, Maldive, Marocco, Indonesia, Vietnam, India, Emirati, Tanzania, Kenya, Sudafrica, Perù, Grecia, Spagna, Portogallo, Turchia, Francia, Regno Unito.
- **Gruppo 2 (23/12/2026):** Italia, Islanda, Norvegia, Finlandia, Cuba, Repubblica Dominicana, Brasile, Argentina, Cile, Costa Rica, Australia, Nuova Zelanda, Mauritius, Seychelles, Giordania, Oman, Sri Lanka, Nepal, Cambogia, Singapore. Leggi e sicurezza confrontate con le pagine britanniche; quelle pagine non dicono nulla, tra l'altro, su: droni in Costa Rica e Cambogia, sigarette elettroniche in Cambogia e Mauritius, età minime delle attrazioni.
- **Gruppo 3 (23/12/2026):** Malesia, Filippine, Corea del Sud, Cina, Polinesia Francese, Namibia, Botswana, Madagascar, Tunisia, Colombia, Canada, Croazia, Germania, Austria, Svizzera, Paesi Bassi, Irlanda, Repubblica Ceca, Ungheria, Danimarca. Leggi e sicurezza confrontate con le pagine britanniche; multe dei mezzi di Praga dal sito dell'azienda dei trasporti, età minima alle terme di Budapest dal sito delle terme.
- **Gruppo 4 (23/12/2026):** Malta, Cipro, Belgio, Polonia, Svezia, Montenegro, Albania, Slovenia, Uzbekistan, Georgia, Qatar, Arabia Saudita, Ecuador, Bolivia, Panama, Guatemala, Capo Verde, Senegal, Zimbabwe, Uganda. Leggi e sicurezza confrontate con le pagine britanniche. Georgia: assicurazione obbligatoria dal 1° gennaio 2026, dal ministero degli esteri georgiano. Da confermare: 129 per la polizia in Albania e 101 in Belgio (il 112 vale in entrambi i paesi).
- **Gruppo 5 (23/12/2026):** Romania, Bulgaria, Serbia, Armenia, Laos, Taiwan, Hong Kong, Mongolia, Ruanda, Zambia, Mozambico, Giamaica, Bahamas, Israele, Bosnia ed Erzegovina, Estonia, Lettonia, Lituania, Belize, Bhutan. Leggi, sicurezza e numeri di emergenza confrontati con le pagine britanniche.
- **Gruppo 6 (24/12/2026):** Slovacchia, Lussemburgo, Monaco, San Marino, Uruguay, Paraguay, El Salvador, Honduras, Nicaragua, Barbados, Aruba, Curaçao, Antigua e Barbuda, Santa Lucia, Figi, Azerbaigian, Kazakistan, Kirghizistan, Etiopia, Ghana. Leggi, sicurezza e numeri di emergenza confrontati con le pagine britanniche (numeri: solo il 112 della Slovacchia viene dalla regola europea). Da confermare: leggi sulle coppie dello stesso sesso a Santa Lucia.
- **Mancano:** tutti gli altri.

## Situazioni da ricontrollare spesso
Cuba (mancanza di corrente e carburante: il governo britannico sconsiglia i viaggi non essenziali), confine tra Cambogia e Thailandia, Giordania e Oman (tensioni nella regione), Madagascar (situazione politica), Arabia Saudita (attacchi: il governo britannico sconsiglia i viaggi non essenziali), Qatar, Bolivia (stato di emergenza e blocchi stradali), Ecuador (province della costa), Uganda (ebola nella regione), Israele (gran parte delle zone di confine e della Cisgiordania sconsigliata: la situazione cambia in poche ore), Etiopia (Amhara con Lalibela e Gondar, Tigray e molte altre regioni sconsigliate), Azerbaigian (confini terrestri chiusi, mine nel sud-ovest), Nicaragua ed El Salvador (fermi e poteri speciali della polizia).
