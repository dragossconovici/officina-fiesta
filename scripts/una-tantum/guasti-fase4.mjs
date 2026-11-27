// Script una tantum: nuovi guasti, esiti OBD, ricambi.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = (p) => new URL(`../../content/${p}`, import.meta.url);
const scrivi = (p, o) => writeFileSync(dir(p), JSON.stringify(o, null, 2) + '\n');

// esiti OBD in più
const ctrlFile = 'controlli/avviamento.json';
const C = JSON.parse(readFileSync(dir(ctrlFile), 'utf8'));
const obd = C.find((c) => c.id === 'obd-codici');
const nuovi = [
  { id: 'p0300', testo: 'P0300: mancate accensioni casuali su più cilindri.' },
  { id: 'p0302', testo: 'P0302: mancate accensioni sul cilindro 2.' },
  { id: 'p0133', testo: 'P0133: la sonda lambda prima del catalizzatore risponde lentamente.' },
  { id: 'p0420', testo: 'P0420: efficienza del catalizzatore sotto la soglia.' },
  { id: 'p0171', testo: 'P0171: miscela troppo magra.' },
];
for (const e of nuovi) if (!obd.esiti.some((x) => x.id === e.id)) obd.esiti.push(e);
obd.fonti = ['autodoc-obd-elenco', 'autodoc-p0300', 'autodoc-p0171'];
scrivi(ctrlFile, C);

const G = [
  { id: 'cuscinetto-anteriore-usurato', nome: 'Cuscinetto ruota anteriore sinistro consumato', componente: 'cuscinetto-anteriore', procedura: 'cuscinetto-ruota',
    spiegazione: "Le piste del cuscinetto si sono rovinate: girando produce un ronzio che cresce con la velocità. In curva a destra il peso dell'auto si sposta sul lato sinistro e il ronzio aumenta.",
    sintomi: ['ronzio-velocita'], riparazione: 'Sostituzione del cuscinetto (serve una pressa: lavoro da officina).', frequenza: 'possibile', fonti: ['repxpert-cuscinetti', 'tyrepower-ronzio'],
    osservazioni: { 'prova-strada-ronzio': 'cambia-curva', 'ruota-anteriore-sollevata': 'ruvido' } },
  { id: 'mozzo-posteriore-usurato', nome: 'Cuscinetto del mozzo posteriore sinistro consumato', componente: 'mozzo-posteriore', procedura: 'cuscinetto-ruota',
    spiegazione: 'Il cuscinetto dentro il mozzo posteriore si è consumato. Come davanti, il ronzio cresce con la velocità e cambia in curva. Dietro non si regola: si cambia il mozzo completo.',
    sintomi: ['ronzio-velocita'], riparazione: 'Sostituzione del mozzo posteriore completo (imbullonato).', frequenza: 'possibile', fonti: ['foc-cuscinetto-post', 'ford-shop-mozzo-post'],
    osservazioni: { 'prova-strada-ronzio': 'cambia-curva', 'ruota-posteriore-sollevata': 'ruvido' } },
  { id: 'pneumatici-dentellati', nome: 'Pneumatici consumati a dente di sega', componente: 'mozzo-posteriore',
    spiegazione: "I tasselli del battistrada si sono consumati in modo irregolare (spesso dietro, per assetto o ammortizzatori stanchi). Producono un ronzio che sembra un cuscinetto, ma che cambia con il tipo di asfalto e non in curva.",
    sintomi: ['ronzio-velocita'], riparazione: "Sostituire o invertire le gomme e controllare l'assetto. Il cuscinetto non c'entra.", frequenza: 'possibile', fonti: ['7zap-ronzio-gomme', 'tyrepower-ronzio'],
    osservazioni: { 'ispezione-pneumatici': 'dentellato' } },
  { id: 'bielletta-usurata', nome: 'Bielletta della barra stabilizzatrice con gioco', componente: 'biellette', procedura: 'sostituzione-biellette',
    spiegazione: "Lo snodo della bielletta ha preso gioco: sulle buche piccole e sul pavé la barra stabilizzatrice batte con un 'toc' secco e leggero.",
    sintomi: ['colpo-buche'], riparazione: 'Sostituzione della bielletta (meglio entrambe): lavoro fai da te.', frequenza: 'possibile', fonti: ['delphi-biellette', 'rac-biellette', 'foc-colpo-anteriore'],
    osservazioni: { 'ispezione-biellette': 'gioco' } },
  { id: 'boccole-ponte-usurate', nome: 'Boccole del ponte posteriore rotte', componente: 'ponte-posteriore',
    spiegazione: 'Le boccole di gomma che fissano il ponte alla carrozzeria si sono crepate: il ponte si muove e batte sulle buche e in partenza.',
    sintomi: ['colpo-buche'], riparazione: 'Sostituzione delle boccole (servono pressa o estrattore: officina).', frequenza: 'documentata', fonti: ['polybush-ponte-mk7', 'foc-rumore-posteriore'],
    osservazioni: { 'prova-buche': 'dietro', 'ispezione-ponte': 'crepata' } },
  { id: 'supporto-montante-usurato', nome: 'Supporto superiore del montante consumato', componente: 'supporto-montante', procedura: 'ammortizzatori-molle-anteriori',
    spiegazione: "Il cuscinetto del supporto superiore o la sua gomma sono consumati: il montante si sposta a scatti quando sterzi e batte sulle buche più forti.",
    sintomi: ['colpo-sterzata', 'colpo-buche'], riparazione: 'Sostituzione del supporto (si smonta il montante: molla compressa).', frequenza: 'documentata', fonti: ['foc-colpo-sterzo', 'passionford-supporto-montante'],
    osservazioni: { 'sterzata-da-fermo': 'colpo' } },
  { id: 'ammortizzatore-anteriore-scarico', nome: 'Ammortizzatore anteriore scarico', componente: 'montante-anteriore', procedura: 'ammortizzatori-molle-anteriori',
    spiegazione: "L'ammortizzatore ha perso olio e non frena più i movimenti della molla: la ruota rimbalza e sulle buche il montante arriva a fine corsa con un colpo.",
    sintomi: ['colpo-buche'], riparazione: 'Sostituzione degli ammortizzatori anteriori in coppia.', frequenza: 'possibile', fonti: ['foc-montanti-mk7'],
    osservazioni: { 'test-rimbalzo': 'rimbalza', 'ispezione-ammortizzatori': 'trafila' } },
  { id: 'disco-spessore-irregolare', nome: 'Dischi anteriori con spessore irregolare e depositi', componente: 'disco-anteriore', procedura: 'pastiglie-dischi-anteriori',
    spiegazione: 'Il disco ha zone con più materiale di pastiglia depositato e spessore non uniforme: a ogni giro la pastiglia spinge in modo diverso e pedale e volante vibrano.',
    sintomi: ['vibrazione-frenata'], riparazione: 'Sostituzione di dischi e pastiglie anteriori; controllo del mozzo.', frequenza: 'documentata', fonti: ['foc-dischi-1-25', 'foc-vibrazioni-freni'],
    osservazioni: { 'prova-frenata': 'vibra', 'comparatore-disco': 'irregolare' } },
  { id: 'pastiglie-finite', nome: 'Pastiglie anteriori consumate fino al supporto', componente: 'pastiglie', procedura: 'pastiglie-dischi-anteriori',
    spiegazione: "Il materiale d'attrito è finito e il supporto metallico della pastiglia sfrega sul disco: fischio metallico e disco rigato.",
    sintomi: ['fischio-frenata'], riparazione: 'Sostituzione delle pastiglie e, se rigati, dei dischi.', frequenza: 'possibile', fonti: ['haynes-mk7-2013-manutenzione'],
    osservazioni: { 'prova-frenata': 'fischio', 'spessore-pastiglie': 'finite' } },
  { id: 'pinza-grippata', nome: 'Pinza anteriore destra con perno guida bloccato', componente: 'pinza-anteriore', procedura: 'pastiglie-dischi-anteriori',
    spiegazione: "Un perno guida della pinza si è bloccato: la pinza non scorre, una pastiglia resta appoggiata al disco, la ruota scalda e l'auto tira da quel lato.",
    sintomi: ['auto-tira-lato'], riparazione: 'Pulizia e ingrassaggio dei perni o sostituzione della pinza; pastiglie nuove.', frequenza: 'possibile', fonti: ['goparts-pinza-fiesta'],
    osservazioni: { 'prova-frenata': 'tira', 'spessore-pastiglie': 'irregolari', 'ispezione-pinze': 'grippata' } },
  { id: 'filtro-gpl-intasato', nome: 'Filtri GPL intasati', componente: 'filtri-gpl',
    spiegazione: "I filtri del gas sono intasati: al minimo il gas basta, ma quando chiedi potenza non ne passa abbastanza. Il motore si siede, strappa o la centralina torna a benzina.",
    sintomi: ['spegnimento-passaggio-gpl', 'strappi-accelerazione'], riparazione: 'Sostituzione dei filtri GPL: solo installatore.', frequenza: 'documentata', fonti: ['quotidiano-filtro-gpl', 'motor1-gpl-manutenzione'],
    osservazioni: { 'prova-solo-benzina': 'sparisce', 'diagnosi-centralina-gas': 'pressione-cala' } },
  { id: 'riduttore-gpl-usurato', nome: 'Riduttore GPL con membrane invecchiate', componente: 'riduttore-gpl',
    spiegazione: 'Le membrane interne del riduttore hanno perso elasticità: la pressione del gas non è più stabile, e il motore oscilla al minimo o si spegne nel passaggio da benzina a gas.',
    sintomi: ['spegnimento-passaggio-gpl', 'minimo-irregolare'], riparazione: 'Revisione o sostituzione del riduttore: solo installatore.', frequenza: 'documentata', fonti: ['sicurauto-polmone', 'fiestaitalia-difficolta-avviamento'],
    osservazioni: { 'prova-solo-benzina': 'sparisce', 'diagnosi-centralina-gas': 'pressione-instabile' } },
  { id: 'taratura-gpl-sbagliata', nome: 'Taratura dell’impianto GPL non più adatta', componente: 'centralina-gpl',
    spiegazione: 'La taratura della centralina gas è stata fatta anni fa: con iniettori, riduttore e motore invecchiati, a gas la miscela è diventata troppo magra. A benzina la centralina motore corregge da sola, a gas no.',
    sintomi: ['spegnimento-passaggio-gpl', 'spia-motore'], riparazione: 'Nuova taratura (e controllo degli iniettori GPL): solo installatore.', frequenza: 'possibile', fonti: ['texa-g12b-gpl', 'autodoc-p0171'],
    osservazioni: { 'prova-solo-benzina': 'sparisce', 'diagnosi-centralina-gas': 'taratura' } },
  { id: 'perdita-aria-aspirazione', nome: 'Tubetto di aspirazione crepato (entra aria)', componente: 'iniettori-benzina',
    spiegazione: "Un tubetto in gomma collegato al collettore si è crepato: entra aria che i sensori non vedono. Al minimo pesa molto, la miscela è magra e il motore oscilla, a benzina e ancora di più a gas.",
    sintomi: ['minimo-irregolare', 'spegnimento-passaggio-gpl', 'spia-motore'], riparazione: 'Sostituzione del tubetto crepato.', frequenza: 'possibile', fonti: ['autodoc-p0171', 'autodoc-p0174'],
    osservazioni: { 'ascolta-sibilo': 'sibilo', 'obd-correzioni-miscela': 'magra', 'obd-codici': 'p0171' } },
  { id: 'cavo-candela-2-difettoso', nome: 'Cavo candela del cilindro 2 difettoso', componente: 'cavi-candela', procedura: 'sostituzione-candele',
    spiegazione: "L'isolante del cavo del cilindro 2 è invecchiato e lascia scappare la scintilla: quel cilindro a volte non si accende. Scambiando i cavi il difetto si sposta con il cavo.",
    sintomi: ['spia-motore', 'minimo-irregolare'], riparazione: 'Sostituzione dei cavi candela (meglio tutti e quattro).', frequenza: 'possibile', fonti: ['autodoc-p0300'],
    osservazioni: { 'obd-codici': 'p0302', 'scambio-cavi': 'segue' } },
  { id: 'sonda-lambda-lenta', nome: 'Sonda lambda prima del catalizzatore invecchiata', componente: 'sonda-lambda',
    spiegazione: 'La sonda lambda risponde lentamente: la centralina regola la miscela in ritardo, i consumi salgono e si accende la spia.',
    sintomi: ['spia-motore', 'consumi-alti'], riparazione: 'Sostituzione della sonda lambda.', frequenza: 'possibile', fonti: ['autodoc-obd-elenco'],
    osservazioni: { 'obd-codici': 'p0133', 'obd-sonda-lambda': 'lenta' } },
  { id: 'catalizzatore-esaurito', nome: 'Catalizzatore esaurito', componente: 'catalizzatore',
    spiegazione: "Il catalizzatore non trasforma più i gas come dovrebbe: la seconda sonda lambda vede quasi lo stesso segnale della prima e la centralina registra il codice P0420. A 260.000 km è un'usura possibile.",
    sintomi: ['spia-motore'], riparazione: 'Sostituzione del catalizzatore, dopo aver escluso sonde e mancate accensioni.', frequenza: 'possibile', fonti: ['autodoc-obd-elenco'],
    osservazioni: { 'obd-codici': 'p0420' } },
  { id: 'alternatore-non-carica', nome: 'Alternatore che non ricarica', componente: 'alternatore',
    spiegazione: "L'alternatore non produce più corrente (spazzole o regolatore consumati): l'auto va con la sola batteria finché si scarica.",
    sintomi: ['batteria-scarica', 'spia-batteria'], riparazione: "Sostituzione o revisione dell'alternatore.", frequenza: 'documentata', fonti: ['foc-alternatore-126', 'foc-spia-batteria'],
    osservazioni: { 'tensione-motore-acceso': 'non-carica' } },
  { id: 'assorbimento-parassita', nome: 'Luce del bagagliaio sempre accesa (assorbimento a auto spenta)', componente: 'batteria',
    spiegazione: "L'interruttore del portellone è difettoso e la luce del bagagliaio resta accesa a auto chiusa: in una notte o due scarica la batteria, che di per sé è sana.",
    sintomi: ['batteria-scarica'], riparazione: "Sostituzione dell'interruttore (o della serratura) del portellone.", frequenza: 'possibile', fonti: ['foc-scarica-batteria'],
    osservazioni: { 'corrente-riposo': 'alto' } },
  { id: 'perdita-scatola-termostato', nome: 'Perdita dalla scatola del termostato', componente: 'termostato',
    spiegazione: "La scatola di plastica del termostato (o la sua guarnizione) perde: il liquido cala piano piano finché ne manca abbastanza da far salire la temperatura. È un punto debole noto di questo motore.",
    sintomi: ['perdita-liquido', 'temperatura-alta'], riparazione: 'Sostituzione di scatola, guarnizione e termostato; rabbocco e spurgo.', frequenza: 'documentata', fonti: ['foc-termostato-mk7', 'foc-scatola-termostato-125', 'foc-perdita-liquido', 'haynes-mk7-problemi'],
    osservazioni: { 'livello-vaschetta': 'basso', 'ispezione-perdite-liquido': 'crosta-termostato', 'prova-pressione-circuito': 'perde-fuori' } },
  { id: 'termostato-bloccato', nome: 'Termostato bloccato chiuso', componente: 'termostato',
    spiegazione: 'Il termostato non si apre più: il liquido resta nel motore e non va al radiatore, quindi la temperatura sale anche in marcia.',
    sintomi: ['temperatura-alta'], riparazione: 'Sostituzione del termostato (sul 1.25 spesso insieme alla scatola).', frequenza: 'documentata', fonti: ['carchecker-125-mk6', 'foc-termostato-mk7'],
    osservazioni: { 'tubo-radiatore-caldo': 'freddo' } },
  { id: 'ventola-guasta', nome: 'Elettroventola che non parte', componente: 'ventola-radiatore',
    spiegazione: "La ventola non si accende (motorino, resistenza, fusibile o comando). In marcia l'aria basta, ma in coda o al minimo la temperatura sale.",
    sintomi: ['temperatura-alta'], riparazione: 'Ricerca del guasto nel circuito della ventola (fusibile, resistenza, relè o motorino) e riparazione.', frequenza: 'documentata', fonti: ['foc-ventola-125-2010', 'foc-ventola-non-parte', 'honestjohn-surriscaldamento'],
    osservazioni: { 'ventola-al-minimo': 'non-parte' } },
  { id: 'guarnizione-testata', nome: 'Guarnizione della testata danneggiata', componente: 'testata-valvole',
    spiegazione: "La guarnizione tra testata e basamento non tiene più: i gas di combustione entrano nel circuito del liquido e lo spingono fuori. Spesso è la conseguenza di un surriscaldamento precedente.",
    sintomi: ['temperatura-alta', 'perdita-liquido'], riparazione: 'Sostituzione della guarnizione con controllo della planarità della testata: lavoro da officina, costoso.', frequenza: 'possibile', fonti: ['foc-guarnizione-2010', 'haynes-guarnizione'],
    osservazioni: { 'livello-vaschetta': 'basso', 'prova-pressione-circuito': 'perde-dentro', 'test-gas-combusti': 'positivo' } },
  { id: 'disco-frizione-consumato', nome: 'Disco frizione consumato', componente: 'disco-frizione',
    spiegazione: "Il materiale d'attrito del disco è finito: la molla non riesce più a tenerlo stretto sotto sforzo e slitta. Il segno tipico è la frizione che attacca molto in alto.",
    sintomi: ['frizione-slitta'], riparazione: 'Sostituzione del kit frizione (conviene cambiare anche il cilindretto concentrico): officina.', frequenza: 'possibile', fonti: ['honestjohn-frizione'],
    osservazioni: { 'prova-slittamento': 'slitta', 'punto-stacco': 'alto' } },
  { id: 'cilindretto-frizione-perde', nome: 'Cilindretto concentrico che perde sul disco', componente: 'cilindretto-frizione',
    spiegazione: 'Il cilindretto concentrico perde liquido dentro la campana: il liquido bagna il disco, che slitta anche se non è consumato. Il livello del serbatoio cala senza perdite visibili ai freni.',
    sintomi: ['frizione-slitta'], riparazione: 'Sostituzione del cilindretto e del disco contaminato (si smonta il cambio): officina.', frequenza: 'documentata', fonti: ['honestjohn-frizione', 'fiestast-cilindretto'],
    osservazioni: { 'prova-slittamento': 'slitta', 'livello-liquido-freni': 'cala', 'ispezione-campana': 'bagnata' } },
];
for (const g of G) scrivi(`guasti/${g.id}.json`, { procedura: null, ...g });

// osservazioni aggiuntive per guasti esistenti (controlli nuovi, non disponibili nel caso avviamento)
const agg = (id, oss) => {
  const p = `guasti/${id}.json`;
  const g = JSON.parse(readFileSync(dir(p), 'utf8'));
  Object.assign(g.osservazioni, oss);
  scrivi(p, g);
};
agg('batteria-debole', { 'test-batteria-carico': 'esaurita' });
agg('iniettore-gpl-trafila', { 'diagnosi-centralina-gas': 'trafila' });

const R = JSON.parse(readFileSync(dir('ricambi.json'), 'utf8'));
const stima = (min, max, fonti = [], nota = 'stima di gioco, da confermare su listino') => ({ valore: { min, max }, unita: '€', fonti, nota });
const nuoviR = [
  { id: 'cuscinetto-anteriore', nome: 'Cuscinetto ruota anteriore (montato)', costo: stima(40, 90), minutiLavoro: 120, risolve: ['cuscinetto-anteriore-usurato'] },
  { id: 'mozzo-posteriore', nome: 'Mozzo posteriore con cuscinetto', costo: stima(40, 100), minutiLavoro: 60, risolve: ['mozzo-posteriore-usurato'] },
  { id: 'gomme-posteriori', nome: 'Coppia di gomme posteriori', costo: stima(100, 180), minutiLavoro: 40, risolve: ['pneumatici-dentellati'] },
  { id: 'biellette', nome: 'Coppia di biellette', costo: stima(20, 50), minutiLavoro: 45, risolve: ['bielletta-usurata'] },
  { id: 'boccole-ponte', nome: 'Boccole del ponte posteriore', costo: stima(30, 70), minutiLavoro: 150, risolve: ['boccole-ponte-usurate'] },
  { id: 'supporti-montante', nome: 'Coppia di supporti montante', costo: stima(40, 90), minutiLavoro: 150, risolve: ['supporto-montante-usurato'] },
  { id: 'ammortizzatori-anteriori', nome: 'Coppia ammortizzatori anteriori', costo: { valore: { min: 60, max: 130 }, unita: '€', fonti: ['autodoc-ridex-ammortizzatore'], nota: 'circa 30 € l’uno per un marchio economico (listino nov. 2026), di più per marchi di qualità' }, minutiLavoro: 150, risolve: ['ammortizzatore-anteriore-scarico'] },
  { id: 'dischi-pastiglie-anteriori', nome: 'Dischi e pastiglie anteriori', costo: { valore: { min: 90, max: 150 }, unita: '€', fonti: ['autodoc-ferodo-ddf1740'], nota: 'coppia di dischi circa 66 € su listino (nov. 2026) più pastiglie (stima)' }, minutiLavoro: 90, risolve: ['disco-spessore-irregolare', 'pastiglie-finite'] },
  { id: 'pastiglie-anteriori', nome: 'Solo pastiglie anteriori', costo: stima(25, 50), minutiLavoro: 45, risolve: ['pastiglie-finite'] },
  { id: 'pinza-anteriore', nome: 'Pinza anteriore destra', costo: stima(50, 110), minutiLavoro: 60, risolve: ['pinza-grippata'] },
  { id: 'filtri-gpl', nome: 'Filtri GPL (dall’installatore)', costo: stima(40, 80), minutiLavoro: 40, risolve: ['filtro-gpl-intasato'] },
  { id: 'revisione-riduttore', nome: 'Revisione riduttore GPL (dall’installatore)', costo: stima(100, 250), minutiLavoro: 120, risolve: ['riduttore-gpl-usurato'] },
  { id: 'taratura-gpl', nome: 'Nuova taratura GPL (dall’installatore)', costo: stima(50, 100), minutiLavoro: 60, risolve: ['taratura-gpl-sbagliata'] },
  { id: 'cavi-candela', nome: 'Set cavi candela', costo: stima(20, 50), minutiLavoro: 20, risolve: ['cavo-candela-2-difettoso'] },
  { id: 'bobina', nome: 'Bobina di accensione', costo: stima(40, 90), minutiLavoro: 30, risolve: [] },
  { id: 'sonda-lambda', nome: 'Sonda lambda anteriore', costo: stima(40, 110), minutiLavoro: 40, risolve: ['sonda-lambda-lenta'] },
  { id: 'catalizzatore', nome: 'Catalizzatore', costo: stima(200, 500), minutiLavoro: 90, risolve: ['catalizzatore-esaurito'] },
  { id: 'alternatore', nome: 'Alternatore', costo: stima(120, 250), minutiLavoro: 90, risolve: ['alternatore-non-carica'] },
  { id: 'interruttore-portellone', nome: 'Interruttore/serratura del portellone', costo: stima(20, 60), minutiLavoro: 45, risolve: ['assorbimento-parassita'] },
  { id: 'scatola-termostato', nome: 'Scatola termostato con termostato e guarnizione', costo: stima(30, 70), minutiLavoro: 75, risolve: ['perdita-scatola-termostato', 'termostato-bloccato'] },
  { id: 'motorino-ventola', nome: 'Elettroventola', costo: stima(70, 160), minutiLavoro: 60, risolve: ['ventola-guasta'] },
  { id: 'guarnizione-testata', nome: 'Guarnizione testata (lavoro completo)', costo: stima(400, 900), minutiLavoro: 300, risolve: ['guarnizione-testata'] },
  { id: 'kit-frizione', nome: 'Kit frizione con cilindretto concentrico', costo: stima(150, 300), minutiLavoro: 300, risolve: ['disco-frizione-consumato', 'cilindretto-frizione-perde'] },
  { id: 'tubetto-aspirazione', nome: 'Tubetto in gomma di aspirazione', costo: stima(5, 20), minutiLavoro: 20, risolve: ['perdita-aria-aspirazione'] },
];
const have = new Set(R.map((x) => x.id));
for (const r of nuoviR) if (!have.has(r.id)) R.push(r);
scrivi('ricambi.json', R);
console.log('guasti +', G.length, ' ricambi', R.length);
