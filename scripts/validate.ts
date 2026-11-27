/** npm run validate — controlla schemi, collegamenti e coerenza; elenca i dati "da verificare". */
import { existsSync, readFileSync } from 'node:fs';
import { caricaContenuti } from '../src/schema/carica';
import { leggiContent } from './leggi-content';

const { contenuti: c, errori, avvisi } = caricaContenuti(leggiContent());

console.log(
  `Contenuti: ${c.sistemi.length} sistemi, ${c.componenti.length} componenti, ${c.guasti.length} guasti, ` +
    `${c.controlli.length} controlli, ${c.casi.length} casi, ${c.procedure.length} procedure, ` +
    `${c.datiTecnici.length} dati tecnici, ${c.fonti.length} fonti.`,
);

// gli schemi SVG devono contenere gli id dei componenti cliccabili
for (const s of c.sistemi) {
  if (!s.svg) continue;
  const p = new URL(`../content/svg/${s.svg}`, import.meta.url);
  if (!existsSync(p)) {
    errori.push(`sistema ${s.id}: file svg "${s.svg}" non trovato`);
    continue;
  }
  const testo = readFileSync(p, 'utf8');
  for (const cid of s.componenti) {
    const k = c.componenti.find((x) => x.id === cid);
    if (k?.svgId && !testo.includes(`id="${k.svgId}"`)) errori.push(`sistema ${s.id}: lo schema non contiene id="${k.svgId}" (${k.nome})`);
  }
}

const daVerificare =c.datiTecnici.filter((d) => d.dato.affidabilita === 'da_verificare');
console.log(`\nDati "da verificare sul manuale d'officina" (${daVerificare.length}):`);
for (const d of daVerificare) console.log(`  - ${d.nome}${d.dato.conflitto ? ' (fonti in conflitto)' : ''}`);

if (avvisi.length) {
  console.log(`\nAvvisi (${avvisi.length}):`);
  for (const a of avvisi) console.log(`  · ${a}`);
}

if (errori.length) {
  console.error(`\nERRORI (${errori.length}):`);
  for (const e of errori) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log('\n✓ Contenuti validi.');
