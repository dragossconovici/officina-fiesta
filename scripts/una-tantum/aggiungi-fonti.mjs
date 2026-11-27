// Script una tantum: aggiunge fonti a content/fonti.json senza duplicati.
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('../../content/fonti.json', import.meta.url);
const F = JSON.parse(readFileSync(file, 'utf8'));
const add = [
  ['ford-perf-handling-pack', 'Ford Performance – Istruzioni Handling Pack Fiesta 2011-2012 (coppie ammortizzatori posteriori)', 'https://performanceparts.ford.com/download/instructionsheets/FORDINSTSHTM-FR3-FA.PDF', 'manuale_ford', 'Documento Ford per la Fiesta Mk7 del mercato USA.'],
  ['autodoc-ammortizzatori-post-mk6', 'Autodoc – Sostituzione ammortizzatori posteriori Fiesta Mk6 Van (PDF)', 'https://club.autodoc.co.uk/pdf-manuals/club/ford/fiesta-mk6-van/shock-absorber/pdf/EN-how-to-change-rear-shock-absorbers-on-ford-fiesta-mk6-van-replacement-guide.pdf', 'articolo', 'Generazione e carrozzeria diverse.'],
  ['msfmh-ammortizzatori-post-mk7', 'Motorsport for Mental Health – Fiesta Mk7 rear shock absorber replacement', 'https://motorsportformentalhealth.com/2023/07/12/ford-fiesta-mk7-rear-shock-absorber-replacement/', 'articolo'],
  ['msfmh-olio-mk7', 'Motorsport for Mental Health – Cambio olio e filtro Fiesta Mk7.5', 'https://motorsportformentalhealth.com/2021/07/23/how-to-change-the-oil-and-filter-on-a-mk-7-5-ford-fiesta', 'articolo'],
  ['fiestast-strut-torque', 'Fiesta ST Forum – Strut torque specs (dado stelo 48 Nm, supporto 30 Nm)', 'https://www.fiestastforum.com/goto/post?id=105604', 'forum'],
  ['autodoc-montante-ja8', 'Autodoc – Sostituzione montante anteriore Fiesta JA8 (PDF)', 'https://club.autodoc.co.uk/pdf-manuals/club/fiesta/6-ja-jr/front-shock-strut/pdf/EN-how-to-change-front-suspension-strut-on-ford-fiesta-ja8-replacement-guide.pdf', 'articolo', 'Generazione precedente.'],
  ['foc-montanti-mk7', 'Ford Owners Club – Guida sostituzione/ricostruzione montanti anteriori Mk7', 'https://www.fordownersclub.com/forums/topic/142473-guide-replacing-or-rebuilding-front-struts-mk7-2011/', 'forum'],
  ['foc-braccio-mk7', 'Ford Owners Club – Fiesta Mk7 wishbone bolts torque', 'https://www.fordownersclub.com/forums/topic/83416-fiesta-mk7-wishbone-bolts-torque/', 'forum'],
  ['ford-wm-2014-sosp-ant', "Manuale d'officina Ford Fiesta 2014 – 204-01 Sospensione anteriore", 'https://vnx.su/content/avto/ford/fiesta-2014/Resources/Service_Manual/serg1604429.htm', 'manuale_ford'],
  ['fofiesta7-pinza', 'Manuale Ford Fiesta 2014-2019 – Pinza freno anteriore, rimozione e installazione', 'https://www.fofiesta7.com/ford_fiesta_brake_caliper_removal_and_installation-101.html', 'manuale_ford'],
  ['fiestastoc-pinza', 'Fiesta ST Owners Club – Torque settings for caliper bolts', 'https://www.fiestastoc.com/threads/torque-settings-for-caliper-bolts.324126/', 'forum'],
  ['ford-shop-dischi-258', 'Ford UK shop – Dischi freno anteriori Fiesta Mk7 258 mm ventilati', 'https://shop.ford.co.uk/products/front-fiesta-mk7-front-brake-discs-pair-258mm-vented', 'catalogo'],
  ['wilco-disco-258', 'Wilco Direct – Disco freno anteriore Allied Nippon (Fiesta 1.25 Mk7)', 'https://www.wilcodirect.co.uk/ford-fiesta-1.2-petrol-2009/product/brake-friction-br-discs-disc-br/brake-disc/CL-AND6020', 'catalogo'],
  ['autodoc-ferodo-ddf1740', 'Auto-doc.it – Coppia dischi Ferodo DDF1740 258×23 mm', 'https://www.auto-doc.it/ferodo/1505500', 'catalogo', 'Prezzo visto nei risultati di ricerca (nov. 2026); verificare la compatibilità.'],
  ['autodoc-ridex-ammortizzatore', 'Auto-doc.it – Ammortizzatore anteriore Ridex per Fiesta Mk6/Mk7', 'https://www.auto-doc.it/ridex/8248361', 'catalogo', 'Prezzo visto nei risultati di ricerca (nov. 2026); verificare la compatibilità.'],
  ['repxpert-cuscinetti', 'REPXPERT/Schaeffler – Guida sostituzione cuscinetti ruota Fiesta', 'https://pmmonline.co.uk/?p=26547', 'articolo'],
  ['autotrade-schaeffler-fiesta', 'Autotrade – Schaeffler: installazione cuscinetto ruota Fiesta', 'https://www.autotrade.ie/index.php/schaeffler-demonstrates-fiesta-wheel-bearing-installation/54092', 'articolo'],
  ['ford-shop-mozzo-post', 'Ford UK shop – Mozzo posteriore con cuscinetto Fiesta Mk7 08-12', 'https://shop.ford.co.uk/products/fiesta-mk7-rear-o-s-or-n-s-wheel-hub-bearing-assembly-08-12', 'catalogo'],
  ['foc-cuscinetto-post', 'Ford Owners Club – Noisy rear wheel bearing (Mk7: solo mozzo completo)', 'https://www.fordownersclub.com/forums/topic/95482-noisy-rear-wheel-bearing-adjustment/', 'forum'],
  ['henderson-mozzo-post', 'Henderson Bearings – Mozzo posteriore Fiesta 2008-2014 (versioni a tamburo)', 'https://www.hendersonbearings.co.uk/phu56654-ford-fiesta-2008-2014-rear-wheel-abs-brand-pfi.html', 'catalogo'],
  ['polybush-ponte-mk7', 'Polybush – Boccole ponte posteriore Fiesta Mk7', 'https://polybush.co.uk/?p=43502', 'catalogo', 'Venditore: interesse commerciale.'],
  ['foc-rumore-posteriore', 'Ford Owners Club – Fiesta Mk7 NSR rattle/knock', 'https://www.fordownersclub.com/forums/topic/114232-fiesta-mk7-nsr-rattleknock/', 'forum'],
  ['foc-colpo-sterzo', 'Ford Owners Club – Steering knocking noise Mk7 Fiesta', 'https://www.fordownersclub.com/forums/topic/116040-steering-knocking-noise-mk7-fiesta/', 'forum'],
  ['passionford-supporto-montante', 'Passion Ford – Front suspension loose top mount (Fiesta)', 'https://passionford.com/forum/fiesta/415911-front-suspension-loose-top-mount.html', 'forum'],
  ['foc-dischi-1-25', 'Ford Owners Club – Fiesta 2011 1.25 Zetec front discs keep warping', 'https://www.fordownersclub.com/forums/topic/113315-fiesta-2011-125-zetec-front-discs-keep-warping/', 'forum'],
  ['foc-vibrazioni-freni', 'Ford Owners Club – Brake vibrations', 'https://www.fordownersclub.com/forums/topic/103925-brake-vibrations/', 'forum'],
  ['honestjohn-frizione', 'Honest John – Is the Fiesta susceptible to clutch problems?', 'https://www.honestjohn.co.uk/askhj/answer/60282/is-the-fiesta-susceptible-to-clutch-problems-', 'articolo'],
  ['fiestast-cilindretto', 'Fiesta ST Forum – Slave cylinder replacement issues (cilindretto concentrico)', 'https://www.fiestastforum.com/goto/post?id=505972', 'forum'],
  ['foc-spia-batteria', 'Ford Owners Club – Intermittent red battery light', 'https://www.fordownersclub.com/forums/topic/126136-intermittent-red-battery-light/', 'forum'],
  ['foc-alternatore-126', 'Ford Owners Club – Alternator problems, only 12.6 V', 'https://www.fordownersclub.com/forums/topic/111304-alternator-problems-only-126v/', 'forum'],
  ['foc-smart-charge-125', 'Ford Owners Club – 2011 Fiesta 1.25 Zetec: spia batteria e giri che salgono', 'https://www.fordownersclub.com/forums/topic/131865-2011-fiesta-125-zetec-batter-light-comes-on-and-revs-raise/', 'forum'],
  ['foc-scarica-batteria', 'Ford Owners Club – Battery drain, not sure what is causing it', 'https://www.fordownersclub.com/forums/topic/148520-battery-drain-not-sure-whats-causing-it/', 'forum'],
  ['foc-termostato-mk7', 'Ford Owners Club – Guida sostituzione termostato/scatola Mk7 2011 (1.25)', 'https://www.fordownersclub.com/forums/topic/142565-guide-replacing-thermostatthermostat-housing-mk7-2011/', 'forum'],
  ['foc-scatola-termostato-125', 'Ford Owners Club – Replacing thermostat housing on Mk6 1.25', 'https://www.fordownersclub.com/forums/topic/103572-any-advice-on-replacing-thermostat-housing-on-mk-6-125/', 'forum'],
  ['foc-perdita-liquido', 'Ford Owners Club – Fiesta coolant leak help', 'https://www.fordownersclub.com/forums/topic/160813-fiesta-coolent-leak-help/', 'forum'],
  ['foc-spurgo-liquido', 'Ford Owners Club – Guida coolant flush/burp', 'https://www.fordownersclub.com/forums/topic/142389-guide-coolant-flush-burp-mk7-2011/', 'forum', 'Il testo cita anche la JA8 (Mk6): verificare.'],
  ['autodoc-antigelo-fiesta', 'Autodoc – Sostituzione antigelo Ford Fiesta (intervalli)', 'https://club.autodoc.co.uk/manuals/oils-and-fluids/antifreeze/ford/fiesta', 'articolo'],
  ['cararac-olio', 'Cararac – Olio motore Ford Fiesta, capacità', 'https://cararac.com/engine_oil/ford/fiesta.html', 'catalogo'],
  ['comma-ib5', 'Comma Oil – Scheda Fiesta 1.25 2008-2012 (cambio iB5)', 'https://app.commaoil.com/products/results/91053175/1/print:true', 'catalogo'],
  ['foc-olio-cambio', 'Ford Owners Club – Mk7 gearbox oil change', 'https://www.fordownersclub.com/forums/topic/16647-mk7-gearbox-oil-change/', 'forum'],
  ['carsguide-cinghia', 'CarsGuide – Ford Fiesta 2011: quando cambiare la cinghia di distribuzione', 'https://www.carsguide.com.au/car-advice/q-and-a/ford-fiesta-2011-when-should-i-change-the-timing-belt-75677', 'articolo'],
  ['repco-fiesta-2010', 'Repco – 2010 Ford Fiesta (intervallo cinghia)', 'https://www.repco.co.nz/parts-finder/2010-ford-fiesta', 'catalogo'],
  ['carmechanics-fiesta-2009', 'Car Mechanics – Progetto Fiesta Mk7 1.25 (cinghia 100.000 miglia / 10 anni)', 'https://www.pressreader.com/uk/car-mechanics-uk/20180501/281621010917806', 'articolo'],
  ['autodoc-p0300', 'Auto-doc – Codice P0300: significato', 'https://club.auto-doc.it/obd-codes/p0300', 'articolo'],
  ['autodoc-p0174', 'Auto-doc – Codice P0174: significato', 'https://club.auto-doc.it/obd-codes/p0174', 'articolo'],
  ['autodoc-obd-elenco', 'Auto-doc – Elenco completo codici OBD2', 'https://club.auto-doc.it/obd-codes/all', 'articolo'],
  ['fibra-panda-gpl', 'Forum Fibra – Panda 1.2 GPL, spia motore e mancate accensioni (iniettore GPL)', 'https://forum.fibra.click/d/54533-panda-12-gpl-spia-motore-mancate-accensioni/16', 'forum'],
  ['quotidiano-filtro-gpl', 'Quotidiano Motori – Quando va cambiato il filtro GPL', 'https://motori.quotidiano.net/comefare/manutenzione-va-cambiato-filtro-gpl.htm', 'articolo'],
  ['sicurauto-polmone', 'Sicurauto – Costo sostituzione polmone GPL', 'https://www.sicurauto.it/ricambi-e-accessori/tecnica-e-manutenzione/costo-sostituzione-polmone-gpl-meglio-cambiare-o-revisionare/', 'articolo'],
  ['motor1-passaggio-gpl-fiesta', 'Forum Motor1 – Problemi passaggio GPL Fiesta 1.4', 'https://forum.motor1.com/topic/146157-problemi-passaggio-gpl-fiesta-14-bzgpl/', 'forum'],
  ['fiestaitalia-gpl-soluzione', 'Ford Fiesta Italia – Problemi andando a GPL? Trovata la soluzione', 'https://www.fordfiestaitalia.com/forum/34-problemi-vari/34973-problemi-andando-a-gpl-trovata-la-soluzione.html?start=1500', 'forum'],
  ['brc-uso-manutenzione-2021', 'BRC – Libretto uso e manutenzione impianti GPL (2021)', 'https://brc.it/wp-content/uploads/2021/07/Uso_Manutenzione_BRC_2021_LR.pdf', 'costruttore_gpl'],
  ['sicurauto-gpl', 'Sicurauto – Impianto GPL: guida', 'https://www.sicurauto.it/sicuredu/impianto-gpl', 'articolo'],
  ['autoexpress-richiami', 'Auto Express – Used Ford Fiesta Mk7: problems and recalls', 'https://www.autoexpress.co.uk/ford/fiesta/356270/used-ford-fiesta-mk7-2008-2017-problems-recalls', 'articolo'],
  ['autodoc-filtro-aria-fiesta', 'Autodoc – Sostituzione filtro aria Ford Fiesta', 'https://club.autodoc.co.uk/manuals/engine/air-filter/ford/fiesta', 'articolo'],
];
const have = new Set(F.map((x) => x.id));
for (const [id, titolo, url, tipo, note] of add) {
  if (have.has(id)) continue;
  const o = { id, titolo, url, tipo };
  if (note) o.note = note;
  F.push(o);
}
writeFileSync(file, JSON.stringify(F, null, 2) + '\n');
console.log('fonti:', F.length);
