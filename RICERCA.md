# Officina Fiesta: RICERCA (Fase 1)

Ricerca svolta il 22/11/2026. Questo documento raccoglie i dati tecnici dell'auto, i guasti tipici del modello, le fonti e tutto quello che **non** sono riuscito a verificare. Ogni dato ha una fonte e un livello di affidabilità. Il testo è scritto con parole mie, non copiato dai manuali.

---

## 0. Come leggere questo documento

**Livelli di affidabilità**

| Livello | Significato |
|---|---|
| **ufficiale** | Documentazione Ford (manuale d'officina, manuale d'uso, catalogo ricambi Ford). |
| **ufficiale (gen. precedente)** | Manuale d'officina Ford, ma per la Fiesta 2002-2008 con lo **stesso motore 1.25 Duratec-16V Sigma**. Il motore è della stessa famiglia, però per la tua auto il valore va confermato. |
| **confermato da più fonti** | Almeno due fonti indipendenti non ufficiali (Haynes, cataloghi ricambi, siti tecnici) concordano. |
| **singola fonte/forum** | Un solo sito o un solo utente di forum. È un indizio, non un dato. |
| **da verificare sul manuale d'officina** | Non ho trovato un valore affidabile per il tuo motore. L'app lo mostrerà così, senza numero. |

**Un problema di nomi da conoscere.** In Europa continentale la tua auto è la "Fiesta Mk7" (settima generazione, 2008-2017). Nel Regno Unito Haynes e molti cataloghi la chiamano **"Mk VI"** o "Fiesta VI (CB1)", perché contano le generazioni in modo diverso. Quando una fonte inglese dice "Mk VI 2008-2012" parla della tua auto; quando dice "Mk6 2002-2008" parla della precedente.

**Cosa non ho trovato:** un manuale d'officina Ford **europeo** consultabile online per la Mk7 1.25. I manuali Ford Mk7 trovati online sono americani (motore 1.6) o australiani (motore 1.5), quindi **non** li ho usati per i dati del tuo motore. Per i valori del motore la fonte migliore disponibile è il manuale d'officina Ford della generazione precedente, che monta lo stesso 1.25 Sigma.

---

## 1. La tua auto

| Voce | Valore | Affidabilità | Note |
|---|---|---|---|
| Modello | Ford Fiesta Mk7 (codice telaio CB1), 2010 | confermato da più fonti | [auto-data](https://www.auto-data.net/en/ford-fiesta-vii-mk7-5-door-1.25-82hp-8024), [b-parts](https://www.b-parts.co.uk/auto-parts/vehicle/ford-fiesta-vi-cb1-ccn-125-2008-1047325) |
| Motore | 1.25 Duratec-16V, famiglia **Sigma**, 4 cilindri in linea, bialbero (DOHC), 16 valvole | confermato da più fonti | [Wikipedia: Ford Sigma](https://en.wikipedia.org/wiki/Ford_Sigma_engine), [Liquisearch: Sigma Duratec](https://www.liquisearch.com/ford_sigma_engine/duratec) |
| Sigla motore 82 CV | SNJA / SNJB | confermato da più fonti, **con riserva** | auto-data e altri siti elencano SNJA e SNJB per la versione da 82 CV; un annuncio ricambi elenca SNJA-SNJD sotto la stessa voce, quindi non è chiaro se una delle due sigle sia la versione da 60 CV. **Controlla la sigla sul libretto o sulla targhetta del motore.** |
| Potenza / coppia | 60 kW (82 CV); 114 Nm | confermato da più fonti | [auto-data](https://www.auto-data.net/en/ford-fiesta-vii-mk7-5-door-1.25-82hp-8024), [encycarpedia](https://www.encycarpedia.com/ford/08-fiesta-1-25-82-hatch) |
| Cilindrata, alesaggio × corsa | 1242 cm³; 71,9 × 76,5 mm | ufficiale (gen. precedente) + confermato da più fonti | [Manuale Ford Fiesta 2002 – 303-01A](https://workshop-manuals.com/ford/fiesta_2002.25_11.2001/mechanical_repairs/3_powertrain/303_engine/303-01a_engine_1.25l_duratec-16v_(sigma)-1.4l_duratec-16v_(sigma)-1.6l_duratec-16v_(sigma)/specifications/), [carbaze](https://carbaze.com/car-4410/ford-fiesta-125) |
| Ordine di accensione | 1-3-4-2 | ufficiale (gen. precedente) | Manuale Ford 303-01A (link sopra) |
| Rapporto di compressione | 10:1 sulla gen. precedente | ufficiale (gen. precedente) | Per la versione 82 CV della Mk7: **da verificare sul manuale d'officina** |
| Distribuzione | **a cinghia**, punterie **meccaniche** (non idrauliche) | confermato da più fonti | Liquisearch ("DOHC, mechanical tappets, belt drive"); manuale Ford gen. precedente (regolazione del gioco valvole sostituendo le punterie) |
| Cambio | manuale 5 marce **IB5** | confermato da più fonti | [Comma Oil, scheda Fiesta 1.25 2008-2012](https://app.commaoil.com/products/results/91053175/1/print:true), [Fordownersclub](https://www.fordownersclub.com/forums/topic/16647-mk7-gearbox-oil-change/) |
| Sospensione anteriore | MacPherson (montante con molla e ammortizzatore coassiali) | confermato da più fonti | Guide di smontaggio "front struts Mk7" ([Fordownersclub](https://www.fordownersclub.com/forums/topic/142473-guide-replacing-or-rebuilding-front-struts-mk7-2011/)), discussioni su supporti superiori dei montanti |
| Sospensione posteriore | ponte torcente (assale a barra di torsione) | confermato da più fonti | [Polybush](https://polybush.co.uk/?p=43502), [Powerflex](https://www.powerflex.co.uk/products/Fiesta+Mk7+%282008+-+2017%29-2654/1.html) |
| Servosterzo | elettrico (EPAS) | singola fonte/forum per la Mk7 2008-2012 | Le fonti trovate sui guasti EPAS riguardano soprattutto la Fiesta 2014-2017. Da confermare. |
| Freni posteriori del 1.25 | a tamburo | singola fonte/forum | [Henderson Bearings](https://www.hendersonbearings.co.uk/phu56654-ford-fiesta-2008-2014-rear-wheel-abs-brand-pfi.html) (mozzo posteriore per versioni a tamburo). **Guarda dietro la ruota posteriore**: se vedi un tamburo chiuso è confermato. |
| Sensore temperatura motore | sensore **temperatura liquido di raffreddamento (ECT)** | ufficiale (gen. precedente) | Il manuale Ford 1.25 Sigma elenca la coppia del "sensore temperatura liquido" (18 Nm). Sulla Mk7 posizione esatta **da verificare sul manuale d'officina**. |
| Misura aria aspirata | **da verificare sul manuale d'officina** | — | Non ho trovato se il 1.25 Mk7 usa un sensore di pressione collettore (MAP) o un debimetro (MAF). Conta per la diagnosi. |
| Chilometri | 260.000 km | dato tuo | |
| Carrozzeria e aspetto | 5 porte, grigio argento metallizzato, prima serie (pre-restyling 2008-2012); **cerchi in acciaio senza copricerchi**, con il metallo color marrone/ruggine in vista | dato tuo (foto) | Foto di riferimento in `riferimenti/auto-utente.webp`. Sarà l'auto disegnata nell'app (schemi SVG 2D). |
| Impianto GPL | sequenziale, **marca sconosciuta** | dato tuo | Vedi §4. |

---

## 2. Dati tecnici di manutenzione

### 2.1 Motore

| Dato | Valore | Affidabilità | Fonti / conflitti |
|---|---|---|---|
| Olio: capacità con filtro | **3,8-4,1 L** (conflitto non risolto) → **regola pratica: versa 3,5 L, aspetta 5 minuti, poi rabbocca fino al segno MAX dell'astina** | conflitto tra fonti; regola pratica confermata da più fonti/forum | Per 3,75-3,8 L: manuale Ford gen. prec. (3,75 o 3,80 L secondo il filtro, 3,50 L senza filtro), Liquisearch 2008 1.25 (3,8/3,5 L), [SK Auto](https://www.skautoandgm.co.uk/how-to-guides/ford/fiesta/mk-vi-1-25-duratec-engine-code-snjb/), [Cararac](https://cararac.com/engine_oil/ford/fiesta.html) (3,8-4 L rabbocco, 4,1-4,4 L a motore vuoto). Per 4,1 L: [Haynes 2013-2017](https://uk.haynes.com/blogs/tips-tutorials/ford-fiesta-mk7-routine-maintenance-guide-2013-to-2017-models). auto-data: 4,0 L. **Ricerca sui forum (aggiornamento):** nessun thread risolve il conflitto per la Mk7 1.25; i forum concordano solo sul metodo: riempire meno del totale, aspettare che l'olio scenda e controllare l'astina ([Fiesta ST forum](https://www.fiestastforum.com/goto/post?id=390012)). Probabile spiegazione: 3,8 L = cambio olio normale (resta olio nel motore), 4,1 L = valore più prudente o motore più asciutto. |
| Olio: specifica | SAE 5W-30, Ford WSS-M2C913-B | ufficiale (gen. precedente) | **Conflitto:** SK Auto indica anche 5W-20; Haynes 2013-2017 indica 0W-30 (WSS-M2C950-A) per i modelli più recenti. Controlla il tappo dell'olio o il libretto di manutenzione. |
| Tappo di scarico olio | 28 Nm | ufficiale (gen. precedente) | Mk7: da confermare |
| Consumo olio max accettato da Ford | 0,5 L ogni 1000 km | ufficiale (gen. precedente) | |
| Pressione olio minima (olio a 80 °C) | 1,0 bar a 800 giri; 2,5 bar a 2000 giri | ufficiale (gen. precedente) | |
| Minimo | 750 giri/min | ufficiale (gen. precedente) | Mk7: da confermare |
| Gioco valvole a freddo | aspirazione **0,17-0,23 mm**; scarico **0,27-0,33 mm** | ufficiale (gen. precedente) + confermato da più fonti | Manuale Ford gen. prec.; [Fordownersclub](https://www.fordownersclub.com/forums/topic/135438-mk6-valve-clearance-adjustment/). Si corregge sostituendo le punterie (pezzi di spessore diverso). **Intervallo di controllo:** Ford lo abbina al cambio cinghia (forum); con il GPL vedi §4. |
| Cinghia di distribuzione | **160.000 km**; limite di tempo **8 anni** (in conflitto: 10 anni) | confermato da più fonti | Haynes Mk VI 2008-2012 (SNJA/SNJB): 160.000 km / 96 mesi; [CarCare AU](https://www.carsguide.com.au/car-advice/q-and-a/ford-fiesta-2011-when-should-i-change-the-timing-belt-75677) e [Repco](https://www.repco.co.nz/parts-finder/2010-ford-fiesta): 160.000 km / 8 anni. **Conflitto:** [Car Mechanics](https://www.pressreader.com/uk/car-mechanics-uk/20180501/281621010917806): 100.000 miglia / 10 anni. **Tu non sai quando è stata cambiata.** Con 260.000 km e storia sconosciuta, il consiglio prudente è cambiarla (con tenditore e, se trascinata dalla cinghia, pompa acqua) e da lì ripartire con il conteggio. **Motore "interferente"?** (cioè: se la cinghia si rompe, valvole e pistoni si scontrano e il motore si danneggia): **da verificare sul manuale d'officina**. Le fonti trovate non lo confermano per il 1.25 Sigma ([Overclockers](https://forums.overclockers.co.uk/threads/fiesta-1-25-interference-engine.18182599) pone la domanda senza risposta; un post su [Fiesta ST forum](https://www.fiestastforum.com/goto/post?id=339193) sul Sigma parla di valvole piegate). L'app la tratterà come "lavoro da officina" e la segnalerà in ogni caso. |
| Coppie motore (gen. precedente) | puleggia albero a camme 60 Nm; tenditore cinghia 20 Nm (2 viti) e 25 Nm (vite centrale); coperchi cinghia 9 Nm; coppa olio 20 Nm; sensore battito 20 Nm; pressostato olio 15 Nm | ufficiale (gen. precedente) | Servono solo all'Atlante; la cinghia **non** sarà una procedura fai da te. |

### 2.2 Accensione

| Dato | Valore | Affidabilità | Fonti / conflitti |
|---|---|---|---|
| Coppia candele | **15 Nm** | confermato da più fonti | Manuale Ford gen. prec. (ufficiale) + Haynes |
| Tipo candela | NGK TR5B-13 oppure Bosch HR7MEV (0 242 236 633; equivalente Motorcraft CYFS12VN) | confermato da più fonti per Bosch (cataloghi); singola fonte per NGK | [SK Auto](https://www.skautoandgm.co.uk/how-to-guides/ford/fiesta/mk-vi-1-25-duratec-engine-code-snjb/) (NGK); [Autodoc](https://www.autodoc.co.uk/bosch/14739910), [MPD](https://www.mpdonline.co.uk/ford-fiesta-1.2-petrol-2003/product/plugs-glow-spark-plugs-plug-fi/spark-plug/HR7MEV), [Spareto](https://spareto.com/products/bosch-spark-plug/0-242-236-633) (Bosch). Controlla con il telaio sul catalogo Ford o leggi la sigla sulla candela vecchia. |
| Distanza elettrodi | **conflitto: 1,0 / 1,2 / 1,3 mm**; valore più citato oggi sui forum: **1,2 mm** | singola fonte/forum | **Ricerca sui forum (aggiornamento):** su [Fordownersclub](https://www.fordownersclub.com/forums/topic/101423-spark-plug-gap/) e [qui](https://www.fordownersclub.com/forums/topic/118478-do-i-need-to-gap-new-spark-plugs/) si racconta che Ford all'inizio prescriveva 1,3 mm, poi con un bollettino tecnico ha ridotto a 1,0 mm per i guasti alla bobina e ai cavi, e infine ha fissato 1,2 mm per tutta la famiglia Sigma. Il bollettino Ford non l'ho trovato, quindi resta un dato da forum. Un utente ha risolto mancate accensioni passando da 1,3 a 1,0 mm (la distanza più grande chiede più tensione alla bobina). Con il GPL una distanza più piccola è coerente con questi consigli. Nell'app: "1,0-1,2 mm secondo i forum, verifica sul manuale". |
| Intervallo candele (benzina) | **da verificare sul manuale d'officina** | — | Non trovato per la Mk7 1.25. |
| Intervallo candele (con GPL) | 20.000-30.000 km | singola fonte/forum (articoli divulgativi) | [Motor1](https://it.motor1.com/features/219052/auto-a-gpl-guida-facile-per-la-manutenzione/), [Sicurauto](https://www.sicurauto.it/sicuredu/impianto-gpl/impianto-gpl-quanto-costa-la-manutenzione-e-revisione/). Il libretto del costruttore del GPL ha la precedenza. |
| Bobine | bobina unica fissata alla scatola del liquido; 6 Nm | ufficiale (gen. precedente) | Sulla Mk7 la forma della bobina (unica con cavi o a matita) è **da verificare**: la [guida Fordownersclub Mk7](https://www.fordownersclub.com/forums/topic/142502-guide-replacing-spark-plugsignition-plugs-leads-mk7/) parla di cavi candela, quindi probabilmente bobina unica con cavi. |

### 2.3 Alimentazione benzina

| Dato | Valore | Affidabilità | Note |
|---|---|---|---|
| Pressione benzina | **da verificare sul manuale d'officina** | — | Gen. precedente: 380 kPa (3,8 bar), con regolatore sul collettore: **ufficiale (gen. precedente)**, ma la Mk7 potrebbe avere un impianto **senza ritorno** (returnless), con la pressione gestita dal gruppo pompa nel serbatoio. **Ricerca sui forum (aggiornamento):** nessun valore Mk7 1.25. Un utente di [Motor1](https://forum.motor1.com/topic/51621-avviamento-difficoltoso-a-freddo/page/3/) consiglia di verificare che non scenda sotto 3 bar (singola fonte/forum); un vecchio thread sul 1.25 Zetec cita circa 40 psi (2,8 bar) al minimo ([MotorsForum](https://www.motorsforum.com/maintenance-uk/fiesta-fuel-pump-zetec-1-25-2000-172193-.htm), generazione ancora precedente). Su alcune auto c'è una valvolina tipo pneumatico (Schrader) sul collettore benzina per attaccare il manometro: sulla tua è **da verificare** aprendo il cofano. |
| Tenuta della pressione a motore spento | **da verificare sul manuale d'officina** | — | È il dato chiave per il tuo avviamento lungo. Il manuale Ford di solito indica quanto deve restare la pressione dopo X minuti. Non trovato. |
| Capacità serbatoio | **da verificare** | — | I manuali trovati sono di altri mercati (47 L su US/AU). Per la Mk7 europea non ho una fonte affidabile. |

### 2.4 Raffreddamento

| Dato | Valore | Affidabilità | Fonti / conflitti |
|---|---|---|---|
| Capacità circuito | **5,5-5,8 L** (conflitto non risolto) | conflitto tra fonti | Liquisearch 2008 1.25: 5,5 L con riscaldamento. [Haynes 2013-2017](https://uk.haynes.com/blogs/tips-tutorials/ford-fiesta-mk7-routine-maintenance-guide-2013-to-2017-models): 5,8 L (tutti i benzina). [Cararac](https://cararac.com/coolant/ford/fiesta.html): 5 L, ma la tabella mescola generazioni, quindi la scarto. **Ricerca sui forum (aggiornamento):** nessun thread Mk7 1.25 con un valore misurato. Conta poco in pratica: svuotando il circuito non esce mai tutto, quindi si compra un po' di più e si riempie fino al segno sul vaschetta, poi si spurga l'aria. |
| Intervallo sostituzione liquido | **conflitto:** 10 anni (liquido originale Ford "Super Plus") oppure prima volta a 90.000 km/6 anni, poi ogni 45.000 km/3 anni | singola fonte per ciascuno | [Haynes 2013-2017](https://uk.haynes.com/blogs/tips-tutorials/ford-fiesta-mk7-routine-maintenance-guide-2013-to-2017-models) / [Autodoc](https://club.autodoc.co.uk/manuals/oils-and-fluids/antifreeze/ford/fiesta). A 260.000 km e storia sconosciuta: meglio sostituirlo. |
| Tipo liquido | **da verificare sul manuale d'officina** | — | I dati trovati (arancio VC-3-B, giallo VC-13-G) sono di manuali americani. Ford Europa usa altre specifiche: **non mescolare** liquidi diversi senza controllare. |
| Bulloni scatola termostato | 10-11 Nm | ufficiale (gen. precedente) 10 Nm; forum 11 Nm | Manuale Ford gen. prec.: 10 Nm; [Fordownersclub guida termostato Mk7](https://www.fordownersclub.com/forums/topic/142565-guide-replacing-thermostatthermostat-housing-mk7-2011/): 11 Nm. |
| Sensore temperatura liquido | 18 Nm | ufficiale (gen. precedente) | |
| Apertura termostato | **da verificare sul manuale d'officina** | — | 82 °C è il dato del 1.6 EcoBoost americano: non vale per te. |

### 2.5 Cambio e frizione

| Dato | Valore | Affidabilità | Fonti / conflitti |
|---|---|---|---|
| Olio cambio IB5: quantità | **2,3 L** | confermato da più fonti | Comma Oil, Haynes, Cararac. Non c'è tappo di scarico: si riempie dal tappo di carico finché trabocca ([Fordownersclub](https://www.fordownersclub.com/forums/topic/16647-mk7-gearbox-oil-change/)). |
| Olio cambio: tipo | SAE 75W sintetico, Ford WSD-M2C200-C o -D2 | confermato da più fonti, **con piccolo conflitto** | Haynes Mk6: 75W-90 WSD-M2C200-C; Haynes Mk7: 75W FE WSD-M2C200-D2. |
| Frizione | comando idraulico con **cilindretto concentrico** (cilindro e cuscinetto reggispinta in un unico pezzo, dentro la campana del cambio) | confermato da più fonti | [Honest John](https://www.honestjohn.co.uk/askhj/answer/60282/is-the-fiesta-susceptible-to-clutch-problems-), [Fiesta ST forum](https://www.fiestastforum.com/goto/post?id=505972). Per cambiarlo bisogna smontare il cambio. |

### 2.6 Freni

| Dato | Valore | Affidabilità | Fonti |
|---|---|---|---|
| Dischi anteriori | 258 mm, autoventilati | confermato da più fonti | [Ford UK shop](https://shop.ford.co.uk/products/front-fiesta-mk7-front-brake-discs-pair-258mm-vented) (ufficiale), Wilco Direct |
| Spessore disco anteriore nuovo / minimo | 23 mm / **21 mm** | confermato da più fonti, con riserva | [Wilco Direct](https://www.wilcodirect.co.uk/ford-fiesta-1.2-petrol-2009/product/brake-friction-br-discs-disc-br/brake-disc/CL-AND6020) (include 1.25 Mk7); il manuale Ford 2014-2019 dà anch'esso 21 mm. Il valore vero è stampato sul disco. |
| Coppia perni guida pinza anteriore | **26 Nm** | confermato da più fonti | **Aggiornamento:** [Haynes Mk7 2013-2017](https://uk.haynes.com/blogs/tips-tutorials/ford-fiesta-mk7-routine-maintenance-guide-2013-to-2017-models) e manuale Ford Fiesta 2014 ([estratto](https://www.fofiesta7.com/ford_fiesta_brake_caliper_removal_and_installation-101.html)) concordano; [Fiesta ST OC](https://www.fiestastoc.com/threads/torque-settings-for-caliper-bolts.324126/) riporta gli stessi valori. Vecchi manuali citati sui forum: 27-28 Nm. |
| Coppia viti staffa pinza anteriore | **70 Nm** | confermato da più fonti | Stesse fonti della riga sopra (Haynes 70 Nm; Ford 52 lb-ft ≈ 70 Nm). Valori per il telaio Mk7 in generale; nessuna fonte segnala differenze per il 1.25. |
| Coppia tubo freno sulla pinza | 39-45 Nm | singola fonte/forum | [fordfiesta.org](https://fordfiesta.org/threads/brake-line-torque-for-caliper-replacement.9390) |
| Liquido freni | **da verificare sul manuale d'officina** | — | DOT 4 è probabile in Europa, ma i dati trovati (DOT 3) sono americani. |

### 2.7 Ruote, sospensioni, sterzo

| Dato | Valore | Affidabilità | Fonti / conflitti |
|---|---|---|---|
| Bulloni ruota (M12×1,5) | **135 Nm**; ricontrollare dopo circa 800 km | confermato da più fonti | **Aggiornamento:** manuale d'uso Ford Fiesta 2014 ([ManualOwl p. 237](https://www.manualowl.com/am/Ford/2014-Fiesta/Manual/7868?page=237)), manuale d'officina Ford 2016 citato su [Fiesta ST forum](https://www.fiestastforum.com/threads/psa-for-your-nuts.25058/post-525478), manuale Fiesta ST: tutti 135 Nm (100 lb-ft). Sono Mk7 di altri mercati, ma stesso telaio e stessi bulloni. Valore con filetti puliti. Nessuna fonte indica valori diversi per cerchi in acciaio come i tuoi. |
| Fissaggio superiore montante anteriore: **attenzione, sono due cose diverse** | (a) **dadi del supporto sulla carrozzeria: conflitto 25 o 30 Nm**; (b) **dado centrale dello stelo dell'ammortizzatore: 48 Nm** | (a) 25 Nm ufficiale (gen. precedente), 30 Nm manuale Ford 2014-2019 USA + forum; (b) confermato da più fonti | **Aggiornamento dai forum:** su [Fiesta ST forum](https://www.fiestastforum.com/goto/post?id=105604) si chiarisce che 48 Nm è il dado sullo stelo (e anche il dado delle biellette), mentre i dadi del supporto sulla carrozzeria sono 30 Nm. Il 48 Nm sullo stelo è confermato dalla [guida Autodoc per la Fiesta JA8](https://club.autodoc.co.uk/pdf-manuals/club/fiesta/6-ja-jr/front-shock-strut/pdf/EN-how-to-change-front-suspension-strut-on-ford-fiesta-ja8-replacement-guide.pdf) (generazione precedente). Per (a) il conflitto resta, ma 30 Nm ha due fonti Mk7. |
| Bullone di bloccaggio snodo braccio inferiore | **conflitto: 48 Nm o 52 Nm** (non risolto) | 48 Nm ufficiale (gen. precedente); 52 Nm forum Mk7 | [Fordownersclub](https://www.fordownersclub.com/forums/topic/83416-fiesta-mk7-wishbone-bolts-torque/): anche bullone posteriore braccio 65 Nm + 180°, anteriore 103 Nm + 180° (viti da sostituire). **Aggiornamento:** nessun altro thread con valori. I forum consigliano di sostituire sempre bullone e dado di bloccaggio. Il braccio non è tra le procedure della prima versione. |
| Dado biellette barra stabilizzatrice | **48 Nm** | singola fonte/forum | [Fiesta ST forum](https://www.fiestastforum.com/goto/post?id=105604) (stessa risposta sul dado dello stelo). Un foglio istruzioni Ford Performance indica 41 lb-ft (≈ 56 Nm) per un altro modello: non applicabile. |
| Dado mozzo / semiasse | **da verificare sul manuale d'officina** | — | Trovato solo un valore per la versione diesel (255 Nm, forum). |
| Ammortizzatore posteriore | **da verificare sul manuale d'officina** | — | Non trovato. |
| Cuscinetto ruota anteriore | cuscinetto piantato a pressione nel mozzo (serve una pressa) | confermato da più fonti | [REPXPERT/Schaeffler](https://pmmonline.co.uk/?p=26547), [Autotrade](https://www.autotrade.ie/index.php/schaeffler-demonstrates-fiesta-wheel-bearing-installation/54092) |
| Cuscinetto ruota posteriore | mozzo completo imbullonato (con il cuscinetto dentro), non regolabile | confermato da più fonti | [Ford UK shop](https://shop.ford.co.uk/products/fiesta-mk7-rear-o-s-or-n-s-wheel-hub-bearing-assembly-08-12) (ufficiale), Fordownersclub, REPXPERT |
| Avviso Ford sullo snodo inferiore | non fare leva tra snodo e montante (si rovina la cuffia); fare leva solo nell'apertura del braccio | ufficiale (Fiesta 2014) | [Manuale Ford 204-01](https://vnx.su/content/avto/ford/fiesta-2014/Resources/Service_Manual/serg1604429.htm) |
| Pressioni pneumatici | sull'etichetta del montante porta guidatore o nello sportello carburante | — | Valori **da verificare sull'auto**. |

### 2.8 Elettrico

| Dato | Valore | Affidabilità | Note |
|---|---|---|---|
| Batteria | **da verificare** (capacità/spunto: guarda l'etichetta della tua) | — | Non trovato per la Mk7 europea 1.25. |
| Ricarica "intelligente" | L'alternatore è comandato dalla centralina (Smart Charge); su alcune versioni c'è un sensore sul polo negativo della batteria (BMS) | singola fonte/forum | [Fordownersclub](https://www.fordownersclub.com/forums/topic/131865-2011-fiesta-125-zetec-batter-light-comes-on-and-revs-raise/). Non è chiaro se la tua auto (2010, pre-restyling) abbia il BMS: **da verificare** (guarda se sul morsetto negativo c'è un sensore con un connettore). |
| Tensione di ricarica | **da verificare** | — | I forum citano valori tra 13,6 e 14,2 V; con la ricarica intelligente la tensione varia apposta. |

---

## 3. Guasti tipici del modello

Ordinati per quanto sono documentati. Il livello dice quanto ci si può fidare che sia un guasto *frequente su questo modello*, non quanto sia vero il singolo caso.

| Guasto | Sintomi | Fonti | Livello |
|---|---|---|---|
| Perdita di liquido dalla scatola del termostato (plastica) | gocce o crosta di antigelo sul retro del motore, livello che cala | [Fordownersclub 1](https://www.fordownersclub.com/forums/topic/142565-guide-replacing-thermostatthermostat-housing-mk7-2011/), [2](https://www.fordownersclub.com/forums/topic/103572-any-advice-on-replacing-thermostat-housing-on-mk-6-125/), [3](https://www.fordownersclub.com/forums/topic/160813-fiesta-coolent-leak-help/) | confermato da più fonti |
| Perdita di liquido dalla zona coperchio distribuzione; perdite olio cambio | macchie sotto l'auto | [Haynes: problemi Mk7](https://haynes.com/en-gb/tips-tutorials/ford-fiesta-mk7-2008-2017-problems) | confermato da più fonti (Haynes riprende segnalazioni dei proprietari) |
| Boccole del ponte posteriore consumate | colpo sordo dietro sulle buche e in partenza | [Polybush](https://polybush.co.uk/?p=43502) (venditore), [Fordownersclub](https://www.fordownersclub.com/forums/topic/114232-fiesta-mk7-nsr-rattleknock/) | confermato da più fonti (una è un venditore) |
| Cuscinetto/supporto superiore del montante anteriore | colpo quando si sterza da fermo o a bassa velocità | [Fordownersclub](https://www.fordownersclub.com/forums/topic/116040-steering-knocking-noise-mk7-fiesta/), [Passionford](https://passionford.com/forum/fiesta/415911-front-suspension-loose-top-mount.html) | confermato da più fonti |
| Giunto del piantone dello sterzo | "tac" nel volante sterzando | [Fordownersclub](https://www.fordownersclub.com/forums/topic/116040-steering-knocking-noise-mk7-fiesta/) | singola fonte/forum |
| Cilindretto frizione concentrico che perde | pedale strano, frizione che slitta (l'olio idraulico bagna il disco) | [Honest John](https://www.honestjohn.co.uk/askhj/answer/70338/ford-fiesta-st-clutch-failure-), [Fiesta ST forum](https://www.fiestastforum.com/goto/post?id=505972) | confermato da più fonti, ma per Fiesta/Focus con altri motori |
| Dischi anteriori che "si svergolano" | vibrazione nel volante/pedale in frenata | [Fordownersclub: 1.25 Zetec 2011](https://www.fordownersclub.com/forums/topic/113315-fiesta-2011-125-zetec-front-discs-keep-warping/), [altro](https://www.fordownersclub.com/forums/topic/103925-brake-vibrations/) | singola fonte/forum. Spesso non è il disco storto ma materiale della pastiglia depositato o mozzo che ondeggia. |
| Ricarica intelligente / sensore batteria | spia batteria intermittente, giri che salgono, batteria scarica | [Fordownersclub](https://www.fordownersclub.com/forums/topic/126136-intermittent-red-battery-light/), [altro](https://www.fordownersclub.com/forums/topic/111304-alternator-problems-only-126v/) | singola fonte/forum |
| Valvola bloccata / mancata accensione su un cilindro (1.25) | motore che "zoppica", codice di mancata accensione | [Fordownersclub](https://www.fordownersclub.com/forums/topic/123347-125-petrol-engine-misfire-stuck-valve/) | singola fonte/forum, ma vedi §4 sul gioco valvole con GPL |
| Sensore albero motore e cablaggio | avviamento lungo o mancato | [fordfiesta.org](https://www.fordfiesta.org/threads/ford-fiesta-mk7-starting-problem-and-ckp-codes.8893/) | singola fonte/forum |
| Richiami Ford | fissaggio cintura anteriore destra, tappo di scarico | [Haynes](https://haynes.com/en-gb/tips-tutorials/ford-fiesta-mk7-2008-2017-problems), [Auto Express](https://www.autoexpress.co.uk/ford/fiesta/356270/used-ford-fiesta-mk7-2008-2017-problems-recalls) | ufficiale (richiami). Verifica presso Ford se sono stati fatti. |

**Nota generale:** le recensioni britanniche indicano i benzina 1.25 e 1.4 come le Fiesta più affidabili di questa generazione ([ClickMechanic](https://www.clickmechanic.com/blog/common-problems-with-ford-fiesta/)). A 260.000 km però l'usura normale (sospensioni, cuscinetti, frizione, guarnizioni) pesa più dei difetti di progetto.

---

## 4. Impianto GPL

Non sappiamo la marca, quindi descrivo un **impianto sequenziale generico** (il tipo moderno: iniettori del gas separati, uno per cilindro, comandati da una centralina gas che "copia" i tempi degli iniettori benzina). Quando scoprirai la marca aggiungeremo i dati specifici.

**Come trovare la marca:** sul commutatore (il pulsantino con i LED in abitacolo), sulla centralina gas nel vano motore, sul riduttore (il componente metallico collegato ai tubi del liquido di raffreddamento), oppure sul certificato di collaudo dell'impianto.

| Argomento | Cosa ho trovato | Affidabilità |
|---|---|---|
| Avviamento | L'impianto sequenziale parte **sempre a benzina** e passa a gas quando il riduttore è caldo (soglia di temperatura impostata dall'installatore; un utente cita circa 40 °C) | confermato da più fonti ([Quattroruote forum](https://forum.quattroruote.it/threads/gpl.149805/post-3148386), [Sicurauto](https://www.sicurauto.it/sicuredu/impianto-gpl)) |
| Manutenzione: filtri gas (fase liquida e fase gassosa) | sostituzione circa ogni 15.000-20.000 km | singola fonte/forum (articoli divulgativi: [Motor1](https://it.motor1.com/features/219052/auto-a-gpl-guida-facile-per-la-manutenzione/), [Quotidiano Motori](https://motori.quotidiano.net/comefare/manutenzione-va-cambiato-filtro-gpl.htm)). Il libretto della marca ha la precedenza. Libretti BRC: [2021](https://brc.it/wp-content/uploads/2021/07/Uso_Manutenzione_BRC_2021_LR.pdf), [2024](https://brc.it/wp-content/uploads/2024/07/90AV99001082_Uso_Manutenzione_BRC_2024_LR.pdf) |
| Riduttore (detto anche "polmone") | controllo pressione ai tagliandi; revisione o sostituzione intorno ai 100.000 km | singola fonte/forum ([Sicurauto](https://www.sicurauto.it/ricambi-e-accessori/tecnica-e-manutenzione/costo-sostituzione-polmone-gpl-meglio-cambiare-o-revisionare/)) |
| Serbatoio GPL | ha una scadenza di legge (in Italia di solito 10 anni dal collaudo, poi sostituzione) | **da verificare** sul tuo certificato. Non ho trovato la norma esatta in questa ricerca. |
| Gioco valvole con GPL | Il GPL brucia più caldo e "secco": le sedi delle valvole si consumano e il gioco valvole **si riduce**. Il tuo motore ha punterie meccaniche, quindi non si compensa da solo. Molti consigliano controlli ogni 20.000-30.000 km. | singola fonte/forum ([Motor1](https://it.motor1.com/features/219052/auto-a-gpl-guida-facile-per-la-manutenzione/)); **non ho trovato fonti specifiche sul Sigma 1.25 a GPL**. Un gioco troppo piccolo provoca valvole che non chiudono bene: avviamenti difficili, minimo irregolare, mancate accensioni, a lungo andare valvole bruciate. |
| Candele con GPL | si consumano prima; molti installatori consigliano distanza elettrodi più piccola | singola fonte/forum. Nessun valore ufficiale Ford per il GPL. |
| Codici OBD tipici a GPL | **P0171/P0174** (miscela magra), **P0300-P0304** (mancate accensioni), **P0420** (catalizzatore) | confermato da più fonti come codici *possibili*; le cause legate al gas (iniettori gas sporchi o che restano aperti, riduttore, mappatura vecchia) sono da forum e materiale di formazione ([Auto-doc P0171](https://club.auto-doc.it/obd-codes/p0171), [Texa G12b](https://www.texa.it/wp-content/uploads/2021/02/texaedu-g12b-it.pdf)) |
| Iniettori gas che perdono | dopo una sosta il gas si accumula nel collettore: avviamento lungo o difficile | singola fonte/forum ([Motor1 forum](https://forum.motor1.com/topic/54515-avviamento-lungo/), [Camperonline](https://www.camperonline.it/forum/tecnica/meccanica/auto-a-gpl-che-riparte-male-solo-dopo-poca-strada/43421)) |

**Regola per l'app:** ogni intervento sul circuito del gas (serbatoio, multivalvola, tubi, riduttore, iniettori gas, filtri gas, taratura) è marcato **"solo installatore autorizzato"**. L'app lo spiega, non lo propone come fai da te. I filtri gas compaiono solo come manutenzione *descritta*.

---

## 5. Il tuo problema: avviamento lungo (circa 3 secondi)

Un motore sano a benzina parte in meno di un secondo di trascinamento. Tre secondi vogliono dire che nei primi giri manca qualcosa: benzina, scintilla, compressione, oppure la centralina sbaglia la quantità di benzina.

| Ipotesi | Perché succede | Controllo che la distingue | Fonti |
|---|---|---|---|
| **Pressione benzina che cala a motore spento** (valvola di non ritorno nella pompa, iniettore benzina che gocciola) | La pressione scappa durante la sosta; ai primi giri la pompa deve ricaricare il circuito | **Prova del quadro:** chiave su "accensione" 2-3 secondi (senti la pompa ronzare), poi avvia. Se parte subito, è quasi certamente pressione persa. Prova strumentale: manometro sul circuito e controllo di quanto cala dopo lo spegnimento. | [Fiesta ST forum](https://www.fiestastforum.com/threads/cranks-for-long-time-before-catching.31622/), [Fiesta Italia](https://www.fordfiestaitalia.com/forum/34-problemi-vari/251464.html) |
| **Benzina vecchia** (viaggi quasi sempre a gas) | La benzina perde le parti più volatili in qualche mese: si accende peggio a freddo | Fare il pieno di benzina fresca e consumarne parecchia a benzina; vedere se migliora | singola fonte/forum (ragionamento comune, non trovato studio specifico sulla Fiesta) |
| **Candele consumate dal GPL** | Elettrodi consumati: serve più tensione, scintilla debole all'avviamento | Smontare e guardare: elettrodi arrotondati, distanza aumentata; km dall'ultimo cambio sconosciuti | §2.2, §4 |
| **Gioco valvole ridotto dal GPL** | Valvole che non chiudono bene: poca compressione ai bassi giri | Prova di compressione; misura gioco valvole | §4 |
| **Sensore temperatura liquido (ECT)** | Se legge una temperatura sbagliata la centralina dosa male la benzina all'avviamento (da freddo legge "caldo" → poca benzina) | Con lettore OBD, a motore freddo da una notte, la temperatura letta deve essere simile a quella esterna | ragionamento tecnico generale + [Camperonline](https://www.camperonline.it/forum/tecnica/meccanica/auto-a-gpl-che-riparte-male-solo-dopo-poca-strada/43421) (sonda temperatura e impianto GPL) |
| **Batteria debole** | Il motorino gira più piano e la tensione scende: centralina e bobina lavorano peggio | Misura tensione a riposo (circa 12,6 V carica) e durante l'avviamento (non deve crollare troppo); test batteria | soglie indicative **da verificare** |
| **Interferenze dell'impianto GPL** (iniettori gas che perdono, emulatore/commutazione difettosi) | Gas nel collettore dopo la sosta → miscela troppo ricca all'avviamento a benzina | Odore di gas nel vano motore dopo la sosta; prova con impianto GPL escluso (solo installatore); lettura centralina gas | [Motor1 forum](https://forum.motor1.com/topic/54515-avviamento-lungo/), [Fiesta Italia](https://www.fordfiestaitalia.com/forum/34-problemi-vari/251446-problema-accensione-benzinagpl.html) |
| Sensore albero motore (CKP) | La centralina non "vede" la posizione del motore: nessuna scintilla finché il segnale non arriva | Codici OBD della serie P0335; il contagiri non si muove durante l'avviamento | [fordfiesta.org](https://www.fordfiesta.org/threads/ford-fiesta-mk7-starting-problem-and-ckp-codes.8893/) |
| Canister / valvola di spurgo dei vapori benzina | Vapori che entrano nel collettore, tipicamente dopo il rifornimento | Il problema compare soprattutto dopo il pieno di benzina | [JustAnswer](https://www.justanswer.com/ford/qtk7n-2016-ford-fiesta-whenever-fill-gas-tank.html) |

### 5.1 Aggiornamento con le tue risposte

- **Succede solo a freddo:** il primo avviamento dopo una lunga sosta è lungo; se spegni e riaccendi subito dopo parte immediatamente.
- **Nessun odore di gas** nel vano motore.
- La prova "chiave su accensione, aspetto 3 secondi, poi avvio" **la farai tu**.

**Come cambia il ragionamento** (ragionamento mio, basato sulle fonti sopra):

| Ipotesi | Prima | Ora | Perché |
|---|---|---|---|
| Pressione benzina che cala lentamente (valvola di non ritorno, iniettore che trasuda) | alta | **alta** | Una perdita lenta svuota il circuito in ore, non in minuti: con la sosta breve la pressione c'è ancora e l'auto parte subito. È esattamente il tuo schema. La tua prova della chiave la conferma o la smentisce. Caso simile risolto cambiando la pompa: [Fiesta Italia](https://www.fordfiestaitalia.com/forum/34-problemi-vari/251464.html). |
| Sensore temperatura liquido (ECT) che legge male | media | **alta** | A freddo la centralina deve arricchire molto la miscela; se il sensore dice "motore caldo" la benzina non basta. A motore caldo il problema sparisce perché la lettura torna giusta. Si controlla con un lettore OBD da pochi euro. |
| Benzina vecchia | media | **alta** | La benzina vecchia evapora male proprio a freddo; a caldo conta poco. |
| Candele consumate | media | media | Una scintilla debole pesa di più a freddo, ma di solito dà anche altri sintomi (minimo irregolare, strappi a gas). |
| Iniettori gas che perdono | media | **bassa-media** | Un accumulo durante la notte darebbe lo stesso schema, ma senza odore di gas è meno probabile. Non si esclude: una perdita piccolissima può non sentirsi. |
| Batteria debole | media | media | A freddo la batteria rende meno. Da misurare comunque. |
| Gioco valvole ridotto | media | bassa-media | Di solito dà problemi anche a caldo e al minimo. |
| Sensore albero motore (CKP) | bassa | **bassa** | Darebbe problemi anche a caldo. |
| Canister vapori benzina | bassa | bassa | Tipico dopo il rifornimento, non dopo la notte. |

Nel gioco il caso "avviamento lungo" userà questo schema: il cliente dice "solo la mattina, poi riparte subito", e i controlli economici (prova della chiave, lettura OBD della temperatura, misura della batteria, controllo candele) devono bastare a restringere il campo prima di cambiare pezzi.

---

## 6. Sicurezza: punti da inserire nell'app

Fonti: avvisi dei manuali Ford trovati (Ford 2014 per lo snodo, manuale USA per il cric) e regole generali di officina. Formulati con parole mie.

- **Auto sollevata:** il cric serve solo a sollevare; prima di mettere mani o corpo sotto l'auto metti **sempre i cavalletti** sotto i punti di appoggio previsti. Freno a mano tirato, marcia inserita, ruote bloccate. Il manuale Ford avverte che con una ruota anteriore sollevata il cambio da solo non impedisce all'auto di muoversi.
- **Molle compresse:** una molla del montante compressa accumula moltissima energia. Si usa un compressore per molle adatto, mai improvvisato. Lo smontaggio del montante va presentato come lavoro "da officina" per chi non ha esperienza.
- **Circuito benzina in pressione:** prima di aprirlo si scarica la pressione (procedura Ford **da verificare**), niente fiamme, scintille o sigarette, batteria scollegata.
- **Batteria:** scollegare prima il negativo e ricollegarlo per ultimo; acido corrosivo; gas esplosivo in carica. Dopo lo scollegamento alcune funzioni vanno reimpostate (finestrini, radio, eventuale sensore batteria).
- **Airbag:** non lavorare su volante, piantone o cablaggi gialli; dopo aver scollegato la batteria aspettare il tempo indicato da Ford prima di toccare componenti dell'airbag (**tempo da verificare sul manuale**).
- **Freni:** sono l'impianto di sicurezza principale. Coppie corrette, niente olio o grasso su dischi e pastiglie, pompare il pedale prima di partire, prova a bassa velocità. Polvere dei freni: non soffiarla.
- **GPL:** "solo installatore autorizzato" per qualsiasi intervento sul circuito gas.
- **In ogni procedura:** "Verifica le coppie sul manuale d'officina prima di lavorare sull'auto vera."

---

## 7. Cosa non sono riuscito a verificare / cosa mi serve da te

### Risolti con la ricerca sui forum (aggiornamento)
- **Bulloni ruota:** 135 Nm (confermato da più fonti).
- **Pinza anteriore:** perni guida 26 Nm, staffa 70 Nm (confermato da più fonti).
- **Montante anteriore:** chiarito che sono due fissaggi diversi. Dado dello stelo 48 Nm (confermato da più fonti); dadi del supporto sulla carrozzeria 30 Nm più probabile, 25 Nm sulla generazione precedente.
- **Biellette:** 48 Nm (singola fonte/forum).

### Conflitti rimasti anche dopo i forum
- **Olio:** 3,8 contro 4,1 L. L'app mostrerà entrambi e il metodo pratico (3,5 L, poi astina).
- **Liquido di raffreddamento:** 5,5 contro 5,8 L. Intervallo di sostituzione: 10 anni contro 6 anni/90.000 km.
- **Snodo del braccio inferiore:** 48 contro 52 Nm.
- **Distanza elettrodi delle candele:** 1,0 / 1,2 / 1,3 mm.
- **Specifica dell'olio:** 5W-30 / 5W-20 / 0W-30.

### Elenco finale "da verificare" (consegna fase 5, 22/11/2026)

**A. Dati che l'app mostra senza numero** (15, generati da `npm run validate`):
1. Distanza tra gli elettrodi della candela (conflitto 1,0 / 1,2 / 1,3 mm).
2. Misura della bussola per candele (conflitto 14 / 16 mm).
3. Intervallo di sostituzione candele a benzina.
4. Pressione della benzina (conflitto 3,8 bar gen. precedente / 3 bar forum).
5. Olio motore, quantità con filtro (conflitto 3,8 / 4,1 L).
6. Liquido di raffreddamento, capacità (conflitto 5,5 / 5,8 L).
7. Liquido di raffreddamento, tipo.
8. Liquido di raffreddamento, intervallo (conflitto 10 anni / 6 anni-90.000 km poi 3 anni).
9. Pastiglie, spessore minimo.
10. Liquido freni, tipo.
11. Coppia dadi supporto montante sulla carrozzeria (conflitto 25 / 30 Nm).
12. Coppia bullone snodo braccio inferiore (conflitto 48 / 52 Nm).
13. Coppia dado mozzo/semiasse anteriore.
14. Tensione di ricarica a motore acceso (forum: 13,6-14,2 V).
15. Coppia morsetti batteria.

**B. Dati con valore ma affidabilità debole** (mostrati con il badge "singola fonte/forum" o con conflitto):
- Tipo di candela (Bosch HR7MEV / NGK TR5B-13); coppia biellette 48 Nm; intervallo candele e filtri con GPL; specifica olio (5W-30, con conflitto 5W-20 / 0W-30); coppia vite inferiore ammortizzatore posteriore (115 Nm Ford USA, conflitto 85 Nm); coppia scatola termostato (10 Nm, conflitto 11 Nm); intervallo cinghia (160.000 km, conflitto 8 / 10 anni).

**C. Altro da verificare sull'auto o sul manuale** (citato nei testi, non come dato tecnico):
- Procedura Ford di scarico della pressione benzina; valvola di prova sul collettore.
- Sensore aria aspirata (MAP o MAF), forma della bobina, presenza del sensore batteria (BMS).
- Rapporto di compressione della versione 82 CV; capacità del serbatoio benzina; apertura del termostato.
- Tempo di attesa per l'airbag dopo lo scollegamento della batteria.
- Freni posteriori a tamburo o a disco; servosterzo elettrico (confermato solo indirettamente per il 2008-2012).
- Se il 1.25 Sigma è un motore "interferente".
- Serbatoio del liquido freni in comune con la frizione; quale cinghia trascina la pompa acqua; fissaggio del coperchio del filtro aria e della copertura motore; punto di scarico del liquido di raffreddamento.
- Scadenza del serbatoio GPL (sul certificato) e marca dell'impianto.

**D. Prezzi:** i costi dei ricambi sono stime di gioco ("indicativo"), tranne dischi anteriori (Ferodo DDF1740, circa 66 € la coppia) e ammortizzatori anteriori (Ridex, circa 30 € l'uno), letti su listino online a novembre 2026. Anche costi e tempi dei controlli sono stime di gioco.

### Le tue risposte (22/11/2026)
1. **Cinghia di distribuzione:** non sai quando è stata cambiata.
2. **Avviamento lungo:** solo a freddo; se spegni e riaccendi subito parte immediatamente. Nessun odore di gas. La prova della chiave la farai tu.
3. **Marca GPL:** la controllerai tu.
4. **Freni posteriori:** non lo sai. Guarda attraverso il cerchio posteriore: un disco piatto con una pinza sopra, oppure un "barattolo" chiuso (tamburo).
5. **Esperienza e attrezzi:** non indicati. Imposto l'app per un principiante senza attrezzi speciali e indico sempre cosa serve comprare.

### Fonti che sarebbe utile consultare (non accessibili online gratis)
- Manuale d'officina Haynes per la Fiesta benzina 2008-2013 (in UK chiamata "Mk VI"): contiene coppie e capacità per il tuo motore.
- Ford ETIS / catalogo Microcat con il numero di telaio: ricambi esatti.
- Libretto di uso e manutenzione dell'impianto GPL installato.


## 8. Controllo con i manuali (23/11/2026)

Fonti aggiunte: manuale dell'utente Ford italiano 02/2012 (ufficiale) e RTA n° 216 (manuale tecnico indipendente, solo dati riscritti, nessun testo o figura copiati).

- **Corretto:** coppia dadi ruota da 135 a **110 Nm**; olio 3,8 L con filtro; liquido di raffreddamento circa 5,5 L; specifiche di olio, liquido e freni.
- **Risolti con RTA:** supporto montante 30 Nm, snodo braccio 52 Nm, dado trasmissione 255 Nm, pastiglie 1,5 mm, candele a benzina 60.000 km o 3 anni.
- **Tornati da verificare perché le fonti divergono:** perni pinza (26/28 Nm), staffa pinza (70/75 Nm), ammortizzatore posteriore inferiore (115/85/74 Nm), tipo di candela (HR7MEV/HR8MEV).
- **Letti solo in parte:** dati e coppie dei capitoli motore, cambio, sospensioni e freni. I metodi di riparazione passo per passo non sono ancora stati confrontati con le 11 procedure.

### Confronto delle procedure con i metodi RTA n° 216

- **Corrette:** ammortizzatori anteriori e posteriori, cuscinetto ruota, pastiglie e dischi, liquido di raffreddamento, batteria (dati).
- **Senza metodo dedicato nelle sezioni lette:** candele, olio e filtro, filtro aria, biellette (solo coppia e accesso). Restano valide con le fonti già indicate.
- **Manutenzione GPL:** il manuale non tratta l'impianto aftermarket; resta solo installatore.
- **Scelta non scritta nel manuale:** durante lo spurgo il tappo resta chiuso, per non esporsi a liquido caldo ai regimi alti.
