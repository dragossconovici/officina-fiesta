# Officina Fiesta

App didattica in italiano sulla Ford Fiesta 2010 1.25 Duratec 82 CV benzina + GPL: capire come funziona l'auto (Atlante), imparare a diagnosticare (Diagnosi), sapere come si fanno le sostituzioni (Officina).

React + TypeScript + Vite, app statica senza server, pensata per il telefono. Progressi salvati in `localStorage`.

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm install` | installa le dipendenze (una volta) |
| `npm run dev` | avvia l'app su http://localhost:5173 (anche dal telefono sulla stessa rete Wi-Fi: usa l'indirizzo "Network" mostrato) |
| `npm run validate` | controlla tutti i file in `content/` ed elenca i dati "da verificare" |
| `npm run simula` | gioca ogni caso una volta per ogni guasto possibile e stampa gli esiti dei controlli |
| `npm run build` | validazione + controllo dei tipi + build statica in `dist/` |
| `npm run collaudo:atteso` | scrive `collaudo/atteso.json` con gli esiti attesi di ogni partita, per il collaudo nel browser |

**Collaudo nel browser (solo in sviluppo):** aprendo `#/diagnosi/<id-caso>?guasto=<id-guasto>` il guasto non viene estratto a caso ma forzato. Nella build di produzione il parametro è ignorato. Il collaudo del 22/11/2026 ha giocato dall'interfaccia tutte le 34 combinazioni caso/guasto (tutti i controlli + diagnosi corretta) confrontando esiti e punteggi con `atteso.json`: 34 su 34 coerenti.

## Officina 3D (simulatore)

Pagina `#/simulatore`: la Fiesta (5 porte, argento, cerchi in acciaio) in un'officina 3D fatta con three.js, pensata per il PC. Prima versione: **sostituzione delle candele**. Apri il cofano, scegli l'attrezzo (tasti 1-9), clicca i pezzi; la chiave dinamometrica chiede la coppia; alla fine avvii il motore e vedi l'esito degli errori (cavi scambiati, filetto rovinato, sporco nel cilindro, motore caldo, chiave nel quadro…).

- Logica (pura, testabile): [src/sim/candele.ts](src/sim/candele.ts). `npm run prova:sim` gioca il percorso perfetto e sei percorsi con errori.
- Modelli 3D da primitive (nessun file esterno): [src/sim3d/modelli.ts](src/sim3d/modelli.ts). Disposizione del vano semplificata, non fedele al millimetro.
- Scena, telecamera e clic: [src/sim3d/scena.ts](src/sim3d/scena.ts). In sviluppo `window.__scena` e `window.__invia` servono al collaudo automatico.

## Contenuti: dove stanno

Tutti i contenuti sono file JSON in `content/`. Il codice li carica automaticamente: **per aggiungere un caso basta creare un nuovo file in `content/casi/`** (e, se servono, i guasti e i controlli nuovi).

```
content/
├─ fonti.json          elenco delle fonti
├─ dati-tecnici.json   coppie, capacità, intervalli (sempre con fonte)
├─ attrezzi.json  avvisi.json  glossario.json  sintomi.json  ricambi.json
├─ sistemi/            un file per sistema
├─ componenti/         un file per gruppo di componenti (lista)
├─ guasti/             un file per guasto
├─ controlli/          un file per gruppo di controlli (lista)
├─ casi/               un file per caso di diagnosi
├─ procedure/          un file per procedura
└─ svg/                schemi dei sistemi
```

Gli schemi (le regole dei file) sono in [src/schema/index.ts](src/schema/index.ts), scritti con Zod. I controlli tra file (id esistenti, coerenza dei casi) sono in [src/schema/carica.ts](src/schema/carica.ts). Gli id usano solo minuscole, numeri e trattini.

## Il valore con fonte

Ogni dato tecnico è un oggetto così:

```json
{
  "valore": 15,
  "unita": "Nm",
  "affidabilita": "piu_fonti",
  "fonti": ["ford-wm-2002-motore-125", "haynes-mk7-2013-manutenzione"],
  "nota": "Testata in alluminio: una coppia eccessiva rovina il filetto."
}
```

- `valore`: numero, intervallo `{ "min": 20000, "max": 30000 }` o testo; **`null` se `affidabilita` è `da_verificare`**.
- `affidabilita`: `ufficiale` · `ufficiale_gen_prec` (manuale Ford della generazione precedente, stesso motore) · `piu_fonti` · `singola_fonte` · `da_verificare`.
- `fonti`: id da `fonti.json`; obbligatorie tranne che per `da_verificare`.
- `conflitto` (facoltativo): valori alternativi trovati nelle fonti, ognuno con le sue fonti. L'app li mostra tutti.

I **valori di gioco** (costo di un controllo, minuti, prezzi stimati) usano invece `{ "valore": 40, "unita": "€", "nota": "stima di gioco" }` e nell'app hanno l'etichetta "indicativo".

## Come funziona un caso di diagnosi

1. Il caso elenca i `guastiPossibili` con un `peso`: a ogni partita il guasto reale è estratto in proporzione al peso.
2. Ogni **controllo** ha una lista di `esiti`, uno dei quali è `"normale": true`.
3. Ogni **guasto** dichiara in `osservazioni` quale esito dà ciascun controllo. I controlli non elencati danno l'esito normale.
4. Il caso può fare eccezioni con `osservazioniCaso`: `{ "id-guasto": { "id-controllo": "id-esito" } }`.

Così gli esiti sono sempre coerenti con il guasto estratto. `npm run validate` segnala anche:
- due guasti che danno gli stessi esiti a tutti i controlli (impossibili da distinguere);
- un guasto che dà esito normale a tutti i controlli.

### Esempio: aggiungere un caso

`content/guasti/termostato-aperto.json`
```json
{
  "id": "termostato-aperto",
  "nome": "Termostato bloccato aperto",
  "componente": "termostato",
  "spiegazione": "Il termostato non chiude più: il liquido passa sempre dal radiatore e il motore fatica a scaldarsi.",
  "sintomi": ["motore-freddo-a-lungo"],
  "riparazione": "Sostituzione del termostato e spurgo del circuito.",
  "frequenza": "documentata",
  "fonti": ["foc-termostato-mk7"],
  "osservazioni": { "obd-temperatura-marcia": "resta-bassa" }
}
```

`content/casi/temperatura-bassa.json`
```json
{
  "id": "temperatura-bassa",
  "titolo": "La lancetta non sale",
  "difficolta": 1,
  "racconto": "D'inverno il riscaldamento resta tiepido e la lancetta della temperatura sale pochissimo.",
  "domandeCliente": [{ "domanda": "Perde liquido?", "risposta": "Non mi pare." }],
  "guastiPossibili": [
    { "guasto": "termostato-aperto", "peso": 3 },
    { "guasto": "sensore-ect-difettoso", "peso": 1 }
  ],
  "controlliDisponibili": ["obd-temperatura-marcia", "obd-temperatura-freddo"],
  "sostituzioniPossibili": ["sensore-ect"],
  "percorsoConsigliato": ["obd-temperatura-marcia", "obd-temperatura-freddo"],
  "ragionamento": "Testo con il ragionamento del buon meccanico.",
  "fonti": ["foc-termostato-mk7"]
}
```

(L'esempio è illustrativo: componente, sintomo, controllo e fonte citati vanno creati nei rispettivi file, altrimenti la validazione segnala gli id mancanti.)

## Procedure

Ogni procedura ha passi ordinati (`passi`). Un passo può citare un `attrezzo`, un `datoTecnico` (mostrato con la sua fonte) e un `avviso`. `testoGioco` è il testo del passo senza il nome dell'attrezzo, usato nel gioco "scegli l'attrezzo". `giudizio` è uno tra `fai_da_te`, `fai_da_te_esperto`, `meccanico`, `solo_installatore`. Le procedure su componenti GPL devono essere `solo_installatore` e non hanno gioco: la validazione lo impone.

Ogni procedura mostra sempre l'avviso fisso: "Verifica le coppie sul manuale d'officina prima di lavorare sull'auto vera".

## Glossario nei testi

Nei testi si può scrivere `[[id]]` oppure `[[id|testo mostrato]]` con un id di `glossario.json`: nell'app la parola diventa toccabile e mostra la spiegazione.

## Schemi SVG

Un file per sistema in `content/svg/`, citato dal campo `svg` del sistema. Ogni componente cliccabile è un `<g id="..." class="comp">` con lo stesso id indicato in `svgId` del componente. Colori e spessori arrivano dal CSS dell'app (classi `comp`, `filo`, `sfondo`, `nota`), così lo schema funziona sia con il tema chiaro sia con quello scuro.

## Ricerca

I dati e le fonti sono documentati in [RICERCA.md](RICERCA.md). La proposta di struttura è in [PROPOSTA-SCHEMA-E-STRUTTURA.md](PROPOSTA-SCHEMA-E-STRUTTURA.md).
