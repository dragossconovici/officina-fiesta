import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('../../content/fonti.json', import.meta.url);
const F = JSON.parse(readFileSync(file, 'utf8'));
const add = [
  ['foc-ventola-125-2010', 'Ford Owners Club – Fiesta 1.25 2010 Mk7: problemi ventola radiatore', 'https://www.fordownersclub.com/forums/topic/96480-fiesta-125-2010-mk7-with-ac-coolant-radiator-fan-issues/', 'forum'],
  ['foc-ventola-non-parte', 'Ford Owners Club – Radiator fan not working when it should', 'https://www.fordownersclub.com/forums/topic/137815-radiator-fan-not-working-when-it-should/', 'forum'],
  ['foc-perdita-surriscaldo-125', 'Ford Owners Club – Coolant loss/overheating Fiesta 1.25 2010', 'https://www.fordownersclub.com/forums/topic/128128-coolant-lossoverheating-fiesta-125-2010/', 'forum'],
  ['foc-guarnizione-2010', 'Ford Owners Club – Ford Fiesta 2010: problema guarnizione testata', 'https://www.fordownersclub.com/forums/topic/161950-help-needed-%E2%80%93-ford-fiesta-2010-head-gasket-issue/', 'forum'],
  ['honestjohn-surriscaldamento', 'Honest John – Why does my Ford Fiesta keep overheating?', 'https://good-garage-guide.honestjohn.co.uk/askhj/answer/86289/why-does-my-ford-fiesta-keep-overheating-', 'articolo'],
  ['carchecker-125-mk6', 'Carchecker – Ford Fiesta Mk6 1.25: punti deboli (termostato)', 'https://www.carchecker.pro/reports/ford_fiesta_mk6_1.25.html', 'articolo', 'Generazione precedente, stesso motore.'],
  ['haynes-guarnizione', 'Haynes – 5 segni di guarnizione della testata bruciata', 'https://us.haynes.com/blogs/tips-tutorials/5-signs-you-have-blown-head-gasket-and-how-prevent-it', 'haynes'],
  ['7zap-ronzio-gomme', '7zap – Gomma che ronza: dentellatura o cuscinetto?', 'https://7zap.com/cs/articles/wheels/tire-looks-fine-but-hums-on-one-corner-feathering-cupping-or-hub-bearing-starting-to-talk', 'articolo'],
  ['tyrepower-ronzio', 'Tyrepower – Differenza tra rumore delle gomme e del cuscinetto', 'https://www.tyrepower.com.au/news/the-difference-between-tyre-noise-and-wheel-bearing-noise', 'articolo'],
  ['autodoc-biellette-mk7', 'Autodoc – Sostituzione biellette barra stabilizzatrice anteriore Fiesta Mk7 Van', 'https://club.autodoc.co.uk/manuals/how-to-change-front-anti-roll-bar-links-on-ford-fiesta-mk7-van-replacement-guide-26293', 'articolo'],
  ['rac-biellette', 'RAC – Anti-roll bar link: manutenzione e sostituzione', 'https://www.rac.co.uk/drive/advice/car-maintenance/anti-roll-bar-link-maintenance-and-replacement/', 'articolo'],
  ['delphi-biellette', 'Delphi – Sintomi di una bielletta barra stabilizzatrice guasta', 'https://www.delphiautoparts.com/apac/mom/how-to/article/symptoms-of-a-bad-anti-roll-bar-link', 'articolo'],
  ['foc-colpo-anteriore', 'Ford Owners Club – Fiesta knocking from front end', 'https://www.fordownersclub.com/forums/topic/154037-fiesta-knocking-from-front-end-running-out-of-ideas/', 'forum'],
  ['goparts-pinza-fiesta', 'Go-Parts – Fiesta 2011-2019: pinza anteriore che si blocca', 'https://www.go-parts.com/garage/disc-brake-caliper-ford-fiesta-2011-2019', 'articolo'],
];
const have = new Set(F.map((x) => x.id));
for (const [id, titolo, url, tipo, note] of add) if (!have.has(id)) F.push(note ? { id, titolo, url, tipo, note } : { id, titolo, url, tipo });
writeFileSync(file, JSON.stringify(F, null, 2) + '\n');
console.log('fonti:', F.length);
