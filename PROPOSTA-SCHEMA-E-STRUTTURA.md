# Officina Fiesta: proposta di schema dati e struttura (Fase 2)

Questa è una proposta da approvare prima di scrivere codice. Diventerà la base del README.

---

## 1. Principi

1. **I contenuti stanno nei file JSON, il codice no.** L'app legge automaticamente tutti i file della cartella `content/`. Per aggiungere un caso basta un nuovo file in `content/casi/`.
2. **Ogni dato tecnico è un oggetto "valore con fonte"**, mai un numero isolato. Se manca la fonte, la validazione fallisce.
3. **Gli oggetti si collegano tramite id** (es. `"guasto": "pompa-valvola-non-ritorno"`). Uno script controlla che ogni id citato esista.
4. **La coerenza del gioco è garantita dai dati:** ogni guasto dichiara cosa mostra ogni controllo. Il motore di gioco non inventa risultati.
5. **Due tipi di numeri, tenuti separati:**
   - *dati tecnici dell'auto* (coppie, capacità, intervalli): sempre con fonte e affidabilità;
   - *valori di gioco* (costo di un controllo in officina, minuti, punti): stime didattiche, mostrate con l'etichetta "indicativo". Se un costo ricambio ha una fonte (listino), la indichiamo.

---

## 2. Cartelle

```
officina-fiesta/
├─ content/                      ← SOLO DATI
│  ├─ fonti.json                 elenco fonti (id, titolo, url, tipo)
│  ├─ dati-tecnici.json          coppie, capacità, intervalli (valori con fonte)
│  ├─ attrezzi.json              attrezzi (id, nome, spiegazione, costo indicativo)
│  ├─ glossario.json             termini tecnici spiegati
│  ├─ sistemi/                   un file per sistema (motore.json, freni.json…)
│  ├─ componenti/                un file per sistema con i suoi componenti
│  ├─ guasti/                    un file per guasto
│  ├─ controlli/                 un file per famiglia di controlli
│  ├─ casi/                      un file per caso di diagnosi
│  ├─ procedure/                 un file per procedura di officina
│  └─ svg/                       schemi 2D (gli id degli elementi = id dei componenti)
├─ src/
│  ├─ schema/                    schemi di validazione (Zod) = la "legge" dei JSON
│  ├─ engine/                    logica: gioco diagnosi, punteggio, gioco procedure
│  ├─ ui/                        schermate e componenti React
│  └─ storage/                   salvataggio progressi (localStorage)
├─ scripts/validate.ts           controlla schemi + collegamenti tra id + coerenza casi
├─ RICERCA.md
└─ README.md                     schema documentato con esempi
```

**Tecnologia:** React + TypeScript + Vite, app statica. **Zod** per gli schemi (lo stesso schema valida i file e genera i tipi TypeScript). **HashRouter** per la navigazione, così funziona anche aperta da file o da hosting statico. Nessun server.

---

## 3. Il mattone base: valore con fonte

Usato ovunque compaia un dato tecnico.

```json
{
  "valore": 135,
  "unita": "Nm",
  "affidabilita": "piu_fonti",
  "fonti": ["ford-manuale-uso-2014", "fiestast-forum-psa-nuts"],
  "nota": "Filetti puliti. Ricontrollare dopo circa 800 km."
}
```

| Campo | Regole |
|---|---|
| `valore` | numero, intervallo `{ "min": 3.8, "max": 4.1 }` o testo; **`null` se da verificare** |
| `unita` | obbligatoria se c'è un valore |
| `affidabilita` | una tra `ufficiale`, `ufficiale_gen_prec`, `piu_fonti`, `singola_fonte`, `da_verificare` |
| `fonti` | almeno una, tranne quando `affidabilita` è `da_verificare` |
| `conflitto` | facoltativo: elenco di valori alternativi, ciascuno con le sue fonti |
| `nota` | facoltativa, testo breve |

**Regole automatiche:** `da_verificare` ⇒ `valore: null`; senza fonte ⇒ errore; con `conflitto` l'app mostra tutti i valori, mai uno solo.

**Come appare nell'app:** il numero accanto a un piccolo badge colorato con il livello (es. "più fonti"). Toccandolo si aprono fonti, link e nota. Per i `da_verificare` il badge dice **"da verificare sul manuale d'officina"** e non c'è nessun numero.

I dati tecnici stanno tutti in `dati-tecnici.json` con un id (es. `coppia-bulloni-ruota`). Procedure e Atlante li **citano per id**, così un valore si corregge in un solo punto.

---

## 4. Le entità

Per ogni entità indico i campi principali. Lo schema completo sarà nel README.

### 4.1 Fonte (`fonti.json`)
`id`, `titolo`, `url`, `tipo` (`manuale_ford` | `manuale_ford_gen_prec` | `haynes` | `catalogo` | `costruttore_gpl` | `forum` | `articolo` | `video`), `note`.

### 4.2 Sistema (`sistemi/*.json`)
`id`, `nome`, `descrizione` (come funziona, a parole semplici), `svg` (file dello schema), `componenti` (lista id), `sicurezza` (avvisi), `soloInstallatore` (true per il GPL).

### 4.3 Componente (`componenti/*.json`)
`id`, `nome`, `sistema`, `svgId` (elemento cliccabile), `cosaFa`, `comeSiRompe`, `sintomi` (lista id sintomo), `collegatoA` (lista id componenti), `datiTecnici` (lista id), `procedure` (lista id), `soloInstallatore`.

### 4.4 Sintomo (dentro `glossario.json` o file a parte)
`id`, `descrizione` (come lo dice un cliente), `spiegazione`.

### 4.5 Guasto (`guasti/*.json`)
`id`, `nome`, `componente`, `spiegazione`, `sintomi`, `riparazione` (procedura id o testo), `costoRiparazione` (indicativo), `fonti` (da dove sappiamo che è un guasto reale/frequente), `frequenzaSuQuestoModello` (`documentata` | `possibile`).

**Il campo chiave è `osservazioni`:** per ogni controllo, cosa si vede se il guasto è *questo*.

```json
"osservazioni": {
  "prova-chiave-attesa": "parte-subito",
  "obd-temperatura-freddo": "normale",
  "manometro-tenuta-pressione": "cala-in-ore"
}
```

I controlli non citati restituiscono il loro risultato `normale`. Così è impossibile che un controllo dia un risultato incoerente con il guasto estratto.

### 4.6 Controllo (`controlli/*.json`)
`id`, `nome`, `cosaFai` (spiegazione), `costo` (indicativo, €), `minuti`, `attrezzi` (id), `richiedeInstallatore` (true per i controlli sul gas), `esiti`: elenco dei risultati possibili, ognuno con `id` e `testo` (ciò che il giocatore legge), e uno marcato `normale`.

```json
{
  "id": "prova-chiave-attesa",
  "nome": "Prova della chiave: quadro acceso 3 secondi, poi avvio",
  "cosaFai": "Giri la chiave su accensione senza avviare: la pompa benzina ronza e mette in pressione il circuito. Dopo 3 secondi avvii.",
  "costo": 0, "minuti": 2, "attrezzi": [],
  "esiti": [
    { "id": "normale", "testo": "Nessuna differenza: il motorino gira comunque circa 3 secondi.", "normale": true },
    { "id": "parte-subito", "testo": "Con l'attesa il motore parte quasi subito." }
  ]
}
```

### 4.7 Caso di diagnosi (`casi/*.json`)

```json
{
  "id": "avviamento-lungo-freddo",
  "titolo": "Avviamento lungo la mattina",
  "difficolta": 2,
  "racconto": "Buongiorno, la mattina la macchina fa fatica: il motorino gira tre secondi buoni prima che parta. Poi durante il giorno parte subito. Vado quasi sempre a gas.",
  "domandeCliente": [
    { "domanda": "Succede anche a motore caldo?", "risposta": "No, solo la prima volta della giornata." }
  ],
  "guastiPossibili": [
    { "guasto": "pompa-valvola-non-ritorno", "peso": 3 },
    { "guasto": "sensore-ect-difettoso", "peso": 2 },
    { "guasto": "benzina-vecchia", "peso": 2 },
    { "guasto": "candele-usurate", "peso": 1 },
    { "guasto": "iniettore-gpl-trafila", "peso": 1 },
    { "guasto": "batteria-debole", "peso": 1 }
  ],
  "controlliDisponibili": ["prova-chiave-attesa", "obd-temperatura-freddo", "misura-batteria", "smonta-candele", "manometro-tenuta-pressione", "pieno-benzina-fresca", "verifica-impianto-gpl"],
  "sostituzioniPossibili": ["pompa-benzina", "sensore-ect", "candele", "batteria"],
  "osservazioniCaso": {},
  "ragionamento": "Testo finale: come avrebbe ragionato un buon meccanico…",
  "fonti": ["fiesta-italia-avviamento", "fiestast-long-crank"]
}
```

- **Estrazione:** a ogni partita il guasto reale si estrae dai `guastiPossibili` secondo i `peso` (più probabile = più frequente nella realtà).
- `osservazioniCaso` permette eccezioni per questo caso, se un controllo deve comportarsi diversamente da come dice il guasto.
- `sostituzioniPossibili`: i pezzi che il giocatore può cambiare "a tentativi" (penalizzati se sbagliati).

### 4.8 Procedura (`procedure/*.json`)

```json
{
  "id": "sostituzione-candele",
  "titolo": "Sostituzione candele",
  "sistema": "accensione",
  "difficolta": 2,
  "minuti": { "min": 30, "max": 60 },
  "giudizio": "fai_da_te",
  "giudizioSpiegazione": "…",
  "attrezzi": ["bussola-candele-14", "chiave-dinamometrica", "spessimetro"],
  "ricambi": [ { "nome": "Candele (4)", "costo": { "min": 20, "max": 40 }, "codici": ["bosch-hr7mev"], "fonti": ["autodoc-bosch-hr7mev"] } ],
  "avvisiSicurezza": ["motore-freddo", "batteria"],
  "passi": [
    { "id": "p1", "testo": "Lascia raffreddare il motore…", "attrezzo": null },
    { "id": "p4", "testo": "Serra la candela alla coppia indicata.", "attrezzo": "chiave-dinamometrica", "datoTecnico": "coppia-candele" }
  ],
  "erroriTipici": ["…"],
  "gioco": { "distrattoriAttrezzi": ["chiave-a-pappagallo", "bussola-21"] }
}
```

- `giudizio`: `fai_da_te` | `fai_da_te_esperto` | `meccanico` | `solo_installatore`.
- **Ogni procedura mostra sempre** in cima l'avviso: "Verifica le coppie sul manuale d'officina prima di lavorare sull'auto vera". È fisso nel codice, non dipende dai dati.
- Le procedure GPL hanno `giudizio: solo_installatore`: l'app le mostra solo come descrizione, senza gioco dei passaggi.

### 4.9 Attrezzo, avviso di sicurezza, glossario
- **Attrezzo:** `id`, `nome`, `aCosaServe`, `costoIndicativo`.
- **Avviso di sicurezza:** `id`, `titolo`, `testo`, `livello` (`attenzione` | `pericolo`). Sono riusati da procedure e sistemi.
- **Glossario:** `termine`, `spiegazione`. Nell'app la prima occorrenza di un termine in una pagina è sottolineata e si tocca per la spiegazione.

---

## 5. Validazione (`npm run validate`, eseguita anche prima della build)

Lo script controlla:
1. ogni file rispetta il suo schema Zod;
2. ogni id citato esiste (fonti, componenti, guasti, controlli, attrezzi, dati tecnici);
3. ogni dato tecnico ha fonte o è `da_verificare` con `valore: null`;
4. **coerenza dei casi:** ogni esito citato in `osservazioni` esiste nel controllo; ogni controllo ha un esito `normale`;
5. **distinguibilità:** per ogni caso segnala due guasti con *tutti* gli stessi esiti (il giocatore non potrebbe distinguerli, quindi c'è un errore nei dati);
6. ogni procedura `solo_installatore` non ha passi giocabili; ogni componente GPL ha `soloInstallatore: true`;
7. genera l'elenco di tutti i dati `da_verificare` (servirà per la consegna finale).

Il punto 5 è anche il modo con cui farò il collaudo "gioca ogni caso per ogni guasto": uno script prova automaticamente tutti i guasti di ogni caso e stampa i risultati dei controlli, poi gioco a mano almeno una volta per guasto.

---

## 6. Il gioco DIAGNOSI

**Svolgimento**
1. Leggi il racconto del cliente; puoi fargli le domande previste (gratis).
2. Scegli controlli dalla lista: ognuno mostra costo, minuti e attrezzi. Il risultato appare in un "diario di lavoro".
3. Puoi anche **sostituire un pezzo** "per vedere se passa": paghi il pezzo; se era quello giusto il caso finisce, altrimenti il cliente torna con lo stesso problema.
4. Quando sei convinto, **dichiari la diagnosi** scegliendo il guasto.
5. Schermata finale: guasto reale, punteggio, il tuo percorso confrontato con quello consigliato, e il ragionamento del buon meccanico.

**Punteggio** (proposta, regolabile nel file del caso)

| Voce | Punti |
|---|---|
| Diagnosi corretta | +1000 |
| Diagnosi sbagliata | 0 per la diagnosi, e il caso si può ripetere |
| Ogni € speso in controlli | −1 |
| Ogni minuto di lavoro | −2 |
| Ogni pezzo sostituito inutilmente | −250 più il suo costo |
| Pezzo giusto trovato "a tentativi" senza diagnosi | massimo 300 punti in tutto |

Il punteggio non scende sotto zero. Stelle: ★★★ sopra 800, ★★ sopra 500, ★ diagnosi corretta.

**Percorso consigliato:** il "ragionamento" del caso indica l'ordine dei controlli che un buon meccanico farebbe (prima i più economici e informativi). In futuro potremo calcolarlo automaticamente.

---

## 7. Il gioco OFFICINA

Due modalità per ogni procedura (non GPL):
- **Leggi:** scheda completa (difficoltà, tempo, attrezzi, ricambi con costo indicativo, passi, coppie con badge fonte, errori tipici, avvisi, giudizio fai da te / meccanico).
- **Gioca:**
  1. *Riordina i passi:* i passi arrivano mescolati, li metti in ordine trascinandoli o con le frecce (comodo su telefono).
  2. *Scegli l'attrezzo:* per i passi che richiedono un attrezzo scegli tra quello giusto e i distrattori.
  Punteggio: errori di ordine e di attrezzo; alla fine l'elenco delle correzioni con la spiegazione.

---

## 8. Schermate (pensate per il telefono)

```
Home ─ disegno 2D della tua Fiesta (argento, cerchi in acciaio)
 ├─ Atlante
 │   ├─ elenco dei 10 sistemi
 │   └─ sistema: schema SVG con zoom; tocchi un componente → scheda
 │        (cosa fa, come si rompe, sintomi, collegamenti, dati tecnici, procedure)
 ├─ Diagnosi
 │   ├─ elenco casi (con stelle ottenute)
 │   ├─ partita: racconto · controlli · diario · dichiara diagnosi
 │   └─ esito e ragionamento
 ├─ Officina
 │   ├─ elenco procedure (con giudizio fai da te / meccanico / installatore)
 │   └─ procedura: Leggi | Gioca
 ├─ Dati tecnici: tabella di tutti i valori con fonti e conflitti
 ├─ Da verificare: elenco dei valori senza fonte affidabile
 └─ Fonti e glossario
```

- Barra in basso con 4 voci: Atlante, Diagnosi, Officina, Altro.
- Interfaccia sobria: testo leggibile (almeno 16 px), contrasto alto, tema chiaro e scuro automatico, pulsanti grandi.
- **Collegamenti incrociati:** dalla scheda di un componente si va alle sue procedure e ai casi che lo coinvolgono; dal ragionamento di un caso si va al componente nell'Atlante.

**Schemi SVG:** disegnati a mano, un file per sistema, stile semplice a linee (non realistico). Ogni componente cliccabile ha nel file SVG un `id` uguale al suo id nei dati. L'auto in Home è un profilo laterale 2D della tua: 5 porte, argento, cerchi in acciaio senza copricerchi color ruggine.

---

## 9. Salvataggio (localStorage)

Un'unica chiave `officina-fiesta:v1` con: casi giocati (miglior punteggio, stelle, guasti già incontrati), procedure completate, preferenze (tema). Letture e scritture protette da try/catch: se il browser blocca il salvataggio l'app funziona lo stesso. Pulsante "Azzera progressi" in Altro.

---

## 10. Cosa conterrà il prossimo passo (fase 3)

- Motore completo: caricamento e validazione dei dati, Atlante, gioco Diagnosi, gioco Officina, salvataggio.
- **Un caso completo:** "Avviamento lungo la mattina" con i 6 guasti possibili e circa 7 controlli.
- **Una procedura completa:** sostituzione candele.
- **Atlante parziale:** il sistema Accensione e Alimentazione benzina (quelli che servono al caso), gli altri come segnaposto.
- Script di validazione e di prova automatica di tutti i guasti.

Poi mi fermo e te lo faccio provare (`npm run dev` nel browser, anche dal telefono sulla stessa rete Wi-Fi).

---

## 11. Punti su cui decidere

1. **Punteggio** (§6): va bene così o lo vuoi più severo sui pezzi cambiati a caso?
2. **Diagnosi sbagliata:** propongo che il caso finisca e si possa rigiocare (con un nuovo guasto estratto). In alternativa: il cliente torna e puoi continuare, con penalità.
3. **Costi indicativi** di controlli e manodopera: li stimo io come valori di gioco, marcati "indicativo". I costi dei ricambi invece li prendo da listini online con link.
