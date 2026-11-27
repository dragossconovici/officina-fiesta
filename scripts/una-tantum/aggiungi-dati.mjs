// Script una tantum: aggiunge dati tecnici a content/dati-tecnici.json senza duplicati.
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('../../content/dati-tecnici.json', import.meta.url);
const D = JSON.parse(readFileSync(file, 'utf8'));
const V = null;
const add = [
  { id: 'capacita-olio', nome: 'Olio motore: quantità con filtro', dato: { valore: V, affidabilita: 'da_verificare', fonti: [], conflitto: [
    { valore: 3.8, unita: 'L', fonti: ['ford-wm-2002-motore-125', 'liquisearch-sigma', 'skauto-snjb', 'cararac-olio'], nota: 'Cambio olio con filtro (3,75-3,80 L secondo il filtro sul manuale della gen. precedente).' },
    { valore: 4.1, unita: 'L', fonti: ['haynes-mk7-2013-manutenzione'], nota: 'Fiesta 2013-2017, con filtro.' } ],
    nota: 'Metodo pratico concordato dai forum: versa circa 3,5 L, aspetta qualche minuto e rabbocca fino al segno MAX dell’astina.' } },
  { id: 'specifica-olio', nome: 'Olio motore: tipo', dato: { valore: 'SAE 5W-30, Ford WSS-M2C913-B', affidabilita: 'ufficiale_gen_prec', fonti: ['ford-wm-2002-motore-125'], conflitto: [
    { valore: 'SAE 5W-20', fonti: ['skauto-snjb'] }, { valore: 'SAE 0W-30, WSS-M2C950-A (modelli più recenti)', fonti: ['haynes-mk7-2013-manutenzione'] } ],
    nota: 'Controlla il libretto di manutenzione o il tappo dell’olio.' } },
  { id: 'coppia-tappo-olio', nome: 'Coppia tappo di scarico olio', dato: { valore: 28, unita: 'Nm', affidabilita: 'piu_fonti', fonti: ['ford-wm-2002-motore-125', 'haynes-mk7-2013-manutenzione'], nota: 'Usa una rondella di tenuta nuova.' } },
  { id: 'capacita-liquido-raffreddamento', nome: 'Liquido di raffreddamento: capacità circuito', dato: { valore: V, affidabilita: 'da_verificare', fonti: [], conflitto: [
    { valore: 5.5, unita: 'L', fonti: ['liquisearch-sigma'], nota: '1.25 Duratec 2008, con riscaldamento.' },
    { valore: 5.8, unita: 'L', fonti: ['haynes-mk7-2013-manutenzione'], nota: 'Fiesta 2013-2017, tutti i benzina.' } ],
    nota: 'Svuotando non esce tutto: si riempie fino al segno della vaschetta e si spurga l’aria.' } },
  { id: 'tipo-liquido-raffreddamento', nome: 'Liquido di raffreddamento: tipo', dato: { valore: V, affidabilita: 'da_verificare', fonti: [], nota: 'I dati trovati sono di manuali americani o di modelli più recenti. Non mescolare liquidi diversi senza controllare.' } },
  { id: 'intervallo-liquido-raffreddamento', nome: 'Liquido di raffreddamento: intervallo di sostituzione', dato: { valore: V, affidabilita: 'da_verificare', fonti: [], conflitto: [
    { valore: '10 anni (liquido originale Ford)', fonti: ['haynes-mk7-2013-manutenzione'] },
    { valore: 'prima volta 90.000 km o 6 anni, poi ogni 45.000 km o 3 anni', fonti: ['autodoc-antigelo-fiesta'] } ] } },
  { id: 'coppia-scatola-termostato', nome: 'Coppia viti scatola termostato', dato: { valore: 10, unita: 'Nm', affidabilita: 'ufficiale_gen_prec', fonti: ['ford-wm-2002-motore-125'], conflitto: [ { valore: 11, unita: 'Nm', fonti: ['foc-termostato-mk7'], nota: 'Guida forum per la Mk7 1.25.' } ], nota: 'Scatola in plastica: si crepa se stretta troppo.' } },
  { id: 'coppia-perni-pinza', nome: 'Coppia perni guida pinza anteriore', dato: { valore: 26, unita: 'Nm', affidabilita: 'piu_fonti', fonti: ['haynes-mk7-2013-manutenzione', 'fofiesta7-pinza', 'fiestastoc-pinza'] } },
  { id: 'coppia-staffa-pinza', nome: 'Coppia viti staffa pinza anteriore', dato: { valore: 70, unita: 'Nm', affidabilita: 'piu_fonti', fonti: ['haynes-mk7-2013-manutenzione', 'fofiesta7-pinza', 'fiestastoc-pinza'] } },
  { id: 'disco-anteriore-diametro', nome: 'Disco anteriore: diametro', dato: { valore: 258, unita: 'mm', affidabilita: 'piu_fonti', fonti: ['ford-shop-dischi-258', 'wilco-disco-258'], nota: 'Autoventilato.' } },
  { id: 'disco-anteriore-spessore-min', nome: 'Disco anteriore: spessore nuovo / minimo', dato: { valore: '23 mm nuovo, 21 mm minimo', affidabilita: 'piu_fonti', fonti: ['wilco-disco-258', 'fofiesta7-pinza'], nota: 'Lo spessore minimo è anche stampato sul disco.' } },
  { id: 'pastiglie-spessore-min', nome: 'Pastiglie: spessore minimo del materiale d’attrito', dato: { valore: V, affidabilita: 'da_verificare', fonti: [] } },
  { id: 'liquido-freni', nome: 'Liquido freni: tipo', dato: { valore: V, affidabilita: 'da_verificare', fonti: [], nota: 'In Europa è probabile DOT 4, ma i dati trovati (DOT 3) sono di manuali americani.' } },
  { id: 'coppia-dado-stelo', nome: 'Coppia dado centrale stelo ammortizzatore anteriore', dato: { valore: 48, unita: 'Nm', affidabilita: 'piu_fonti', fonti: ['fiestast-strut-torque', 'autodoc-montante-ja8'] } },
  { id: 'coppia-supporto-montante', nome: 'Coppia dadi supporto montante sulla carrozzeria', dato: { valore: V, affidabilita: 'da_verificare', fonti: [], conflitto: [
    { valore: 30, unita: 'Nm', fonti: ['fiestast-strut-torque', 'fofiesta7-pinza'], nota: 'Fiesta Mk7 (forum e manuale 2014-2019).' },
    { valore: 25, unita: 'Nm', fonti: ['ford-wm-2002-motore-125'], nota: 'Generazione precedente.' } ] } },
  { id: 'coppia-biellette', nome: 'Coppia dadi biellette barra stabilizzatrice', dato: { valore: 48, unita: 'Nm', affidabilita: 'singola_fonte', fonti: ['fiestast-strut-torque'] } },
  { id: 'coppia-snodo-braccio', nome: 'Coppia bullone bloccaggio snodo braccio inferiore', dato: { valore: V, affidabilita: 'da_verificare', fonti: [], conflitto: [
    { valore: 48, unita: 'Nm', fonti: ['ford-wm-2002-motore-125'], nota: 'Generazione precedente.' },
    { valore: 52, unita: 'Nm', fonti: ['foc-braccio-mk7'], nota: 'Forum Mk7; bullone da sostituire.' } ] } },
  { id: 'coppia-ammortizzatore-post-sup', nome: 'Coppia viti superiori ammortizzatore posteriore', dato: { valore: 25, unita: 'Nm', affidabilita: 'piu_fonti', fonti: ['ford-perf-handling-pack', 'autodoc-ammortizzatori-post-mk6'], nota: 'Ford indica viti nuove.' } },
  { id: 'coppia-ammortizzatore-post-inf', nome: 'Coppia vite inferiore ammortizzatore posteriore', dato: { valore: 115, unita: 'Nm', affidabilita: 'ufficiale', fonti: ['ford-perf-handling-pack'], conflitto: [ { valore: 85, unita: 'Nm', fonti: ['autodoc-ammortizzatori-post-mk6'], nota: 'Guida per un’altra generazione/carrozzeria.' } ], nota: 'Documento Ford per la Mk7 USA. Serrare con l’auto all’altezza di marcia (ruote a terra o ponte sollevato), vite nuova.' } },
  { id: 'coppia-dado-mozzo', nome: 'Coppia dado mozzo/semiasse anteriore', dato: { valore: V, affidabilita: 'da_verificare', fonti: [] } },
  { id: 'intervallo-cinghia', nome: 'Cinghia di distribuzione: intervallo', dato: { valore: 160000, unita: 'km', affidabilita: 'piu_fonti', fonti: ['carsguide-cinghia', 'repco-fiesta-2010'], conflitto: [ { valore: '8 anni', fonti: ['carsguide-cinghia', 'repco-fiesta-2010'] }, { valore: '10 anni', fonti: ['carmechanics-fiesta-2009'] } ], nota: 'Quello che arriva prima tra km e anni. Sul limite di anni le fonti non concordano.' } },
  { id: 'olio-cambio', nome: 'Olio cambio IB5', dato: { valore: '2,3 L, SAE 75W sintetico (Ford WSD-M2C200-C o -D2)', affidabilita: 'piu_fonti', fonti: ['comma-ib5', 'haynes-mk7-2013-manutenzione', 'foc-olio-cambio'], nota: 'Nessun tappo di scarico: si riempie dal tappo di carico.' } },
  { id: 'tensione-ricarica', nome: 'Tensione di ricarica a motore acceso', dato: { valore: V, affidabilita: 'da_verificare', fonti: [], conflitto: [ { valore: { min: 13.6, max: 14.2 }, unita: 'V', fonti: ['foc-smart-charge-125', 'foc-alternatore-126'], nota: 'Valori citati dai forum. Con la ricarica comandata dalla centralina la tensione varia apposta.' } ] } },
  { id: 'coppia-morsetti-batteria', nome: 'Coppia morsetti batteria', dato: { valore: V, affidabilita: 'da_verificare', fonti: [] } },
  { id: 'intervallo-filtri-gpl', nome: 'Filtri GPL: intervallo indicativo', dato: { valore: { min: 15000, max: 20000 }, unita: 'km', affidabilita: 'singola_fonte', fonti: ['motor1-gpl-manutenzione', 'quotidiano-filtro-gpl'], nota: 'Il libretto della marca del tuo impianto ha la precedenza.' } },
];
const have = new Set(D.map((x) => x.id));
for (const d of add) if (!have.has(d.id)) D.push(d);
writeFileSync(file, JSON.stringify(D, null, 2) + '\n');
console.log('dati tecnici:', D.length);
