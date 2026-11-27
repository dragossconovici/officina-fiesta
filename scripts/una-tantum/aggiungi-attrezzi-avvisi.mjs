// Script una tantum: nuovi attrezzi e avvisi.
import { readFileSync, writeFileSync } from 'node:fs';
const stima = (min, max) => ({ valore: { min, max }, unita: '€', nota: 'stima di gioco' });
function aggiungi(nome, lista) {
  const file = new URL(`../../content/${nome}`, import.meta.url);
  const X = JSON.parse(readFileSync(file, 'utf8'));
  const have = new Set(X.map((x) => x.id));
  for (const o of lista) if (!have.has(o.id)) X.push(o);
  writeFileSync(file, JSON.stringify(X, null, 2) + '\n');
  console.log(nome, X.length);
}
aggiungi('attrezzi.json', [
  { id: 'cric', nome: 'Cric', aCosaServe: "Solleva l'auto da un punto di sollevamento. Serve solo a sollevare: non si lavora mai sotto un'auto retta dal solo cric.", costo: stima(30, 80) },
  { id: 'cavalletti', nome: 'Cavalletti di sicurezza', aCosaServe: "Supporti regolabili che reggono l'auto sollevata. Obbligatori prima di mettere mani o corpo sotto l'auto.", costo: stima(25, 60) },
  { id: 'chiave-ruote', nome: 'Chiave per bulloni ruota', aCosaServe: 'Chiave a croce o bussola lunga per svitare e avvitare i bulloni delle ruote.', costo: stima(10, 25) },
  { id: 'chiavi-combinate', nome: 'Chiavi combinate', aCosaServe: 'Chiavi con un lato aperto e uno ad anello, nelle misure più comuni: per dadi e viti dove la bussola non entra.', costo: stima(15, 40) },
  { id: 'bussole-set', nome: 'Set di bussole', aCosaServe: 'Bussole di varie misure da montare sul cricchetto, anche con punte Torx e a brugola.', costo: stima(20, 60) },
  { id: 'leva', nome: 'Leva / piede di porco', aCosaServe: 'Per fare leva su componenti di sospensione, con cautela e solo dove previsto.', costo: stima(8, 20) },
  { id: 'compressore-molle', nome: 'Compressore per molle', aCosaServe: 'Attrezzo con due ganci a vite che comprime la molla del montante per poterlo smontare. Una molla compressa accumula moltissima energia: va usato con estrema attenzione.', costo: stima(30, 80) },
  { id: 'brugola-stelo', nome: 'Chiave a brugola/esagonale per lo stelo', aCosaServe: "Tiene fermo lo stelo dell'ammortizzatore mentre sviti il dado centrale, così non gira.", costo: stima(5, 15) },
  { id: 'arretra-pistoncino', nome: 'Arretra-pistoncino (o morsetto)', aCosaServe: 'Spinge indietro il pistoncino della pinza per fare spazio alle pastiglie nuove, più spesse.', costo: stima(10, 30) },
  { id: 'spazzola-ferro', nome: 'Spazzola di ferro', aCosaServe: 'Pulisce ruggine e sporco dalle sedi delle pastiglie e dal mozzo.', costo: stima(3, 10) },
  { id: 'calibro', nome: 'Calibro', aCosaServe: 'Misura spessori, per esempio quello del disco freno.', costo: stima(10, 30) },
  { id: 'comparatore', nome: 'Comparatore con base magnetica', aCosaServe: "Misura di quanto un disco 'ondeggia' mentre gira (centesimi di millimetro).", costo: stima(25, 60) },
  { id: 'pressa', nome: 'Pressa idraulica', aCosaServe: 'Spinge fuori e dentro i cuscinetti piantati a pressione. Attrezzo da officina.', costo: stima(150, 400) },
  { id: 'chiave-filtro-olio', nome: 'Chiave per filtro olio', aCosaServe: 'Fascia o calotta che stringe il filtro per svitarlo.', costo: stima(8, 20) },
  { id: 'bacinella', nome: 'Bacinella di raccolta', aCosaServe: "Raccoglie olio o liquido scaricati. Vanno poi portati a un centro di raccolta, mai nel tombino.", costo: stima(8, 20) },
  { id: 'imbuto', nome: 'Imbuto', aCosaServe: 'Per versare olio o liquido senza sporcare il motore.', costo: stima(3, 8) },
  { id: 'rampe', nome: 'Rampe', aCosaServe: "Rampe su cui salire con le ruote anteriori per lavorare sotto l'auto più stabilmente del cric.", costo: stima(40, 80) },
  { id: 'tester-batteria', nome: 'Tester batteria', aCosaServe: 'Strumento che prova la batteria sotto carico e ne stima lo stato di salute.', costo: stima(25, 60) },
  { id: 'pinza-amperometrica', nome: 'Pinza amperometrica', aCosaServe: 'Misura la corrente che passa in un cavo senza scollegarlo: utile per cercare chi scarica la batteria a auto spenta.', costo: stima(30, 70) },
  { id: 'tester-co2-liquido', nome: 'Tester gas combusti nel liquido', aCosaServe: "Un liquido reagente che cambia colore se nel circuito di raffreddamento ci sono gas di scarico (guarnizione della testata).", costo: stima(30, 60) },
  { id: 'pompa-prova-circuito', nome: 'Pompa prova pressione circuito', aCosaServe: 'Mette in pressione il circuito di raffreddamento a motore freddo per trovare le perdite.', costo: stima(40, 100) },
  { id: 'chiave-cinghia', nome: 'Chiave per tenditore cinghia', aCosaServe: 'Chiave sottile per allentare il tenditore della cinghia servizi.', costo: stima(15, 40) },
  { id: 'smontagomme', nome: 'Smontagomme', aCosaServe: 'Macchina da gommista per togliere il pneumatico dal cerchio. Non serve per le sospensioni.', costo: stima(500, 1500) },
  { id: 'saldatrice', nome: 'Saldatrice', aCosaServe: 'Unisce parti metalliche fondendole. Non si usa mai su componenti di sospensione o freno.', costo: stima(100, 400) },
]);
aggiungi('avvisi.json', [
  { id: 'molle-compresse', titolo: 'Molle compresse', testo: "Una molla di sospensione compressa accumula un'energia enorme: se sfugge dal compressore può ferire gravemente. Usa solo compressori adatti, ganci ben agganciati e opposti, mai attrezzi improvvisati. Se non hai esperienza, porta il montante a comprimere in officina.", livello: 'pericolo' },
  { id: 'impianto-frenante', titolo: 'Impianto frenante', testo: "Dai freni dipende la tua sicurezza. Coppie corrette, niente olio o grasso su dischi e pastiglie, pompa il pedale prima di muoverti e fai una prova a bassa velocità. Non soffiare la polvere dei freni.", livello: 'pericolo' },
  { id: 'liquido-caldo', titolo: 'Liquido di raffreddamento caldo', testo: 'Mai aprire il tappo della vaschetta a motore caldo: il liquido bollente esce in pressione. Il liquido è tossico: tienilo lontano da bambini e animali e portalo a un centro di raccolta.', livello: 'pericolo' },
  { id: 'olio-caldo', titolo: 'Olio caldo e smaltimento', testo: "L'olio appena scaricato può scottare. L'olio usato va portato a un centro di raccolta, mai nel tombino o nella terra.", livello: 'attenzione' },
  { id: 'gpl-niente-fai-da-te', titolo: 'Impianto GPL: niente fai da te', testo: "Per legge e per sicurezza, ogni intervento sul circuito del gas spetta a un installatore autorizzato. Tu puoi tenere il calendario della manutenzione e accorgerti dei sintomi.", livello: 'pericolo' },
]);
