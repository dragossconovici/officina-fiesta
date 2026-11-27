/**
 * npm run simula — gioca ogni caso una volta per ogni guasto possibile,
 * esegue tutti i controlli e stampa gli esiti, così si verifica a occhio la coerenza.
 * Controlla anche che il ricambio giusto (se c'è) risolva e quelli sbagliati no.
 */
import { caricaContenuti, esitoControllo } from '../src/schema/carica';
import { calcolaPunteggio, dichiara, eseguiControllo, nuovaPartita, sostituisci } from '../src/engine/diagnosi';
import { leggiContent } from './leggi-content';

const { contenuti: c, errori } = caricaContenuti(leggiContent());
if (errori.length) {
  console.error('Contenuti non validi: esegui prima npm run validate');
  process.exit(1);
}

let problemi = 0;
for (const caso of c.casi) {
  console.log(`\n══ CASO: ${caso.titolo} (${caso.id}) ══`);
  for (const { guasto } of caso.guastiPossibili) {
    const g = c.guasti.find((x) => x.id === guasto)!;
    let p = nuovaPartita(caso, guasto);
    for (const cid of caso.controlliDisponibili) p = eseguiControllo(c, caso, p, cid);
    console.log(`\n▶ Guasto reale: ${g.nome}`);
    for (const x of p.controlli) {
      const k = c.controlli.find((y) => y.id === x.controlloId)!;
      const e = k.esiti.find((y) => y.id === x.esitoId)!;
      console.log(`   ${e.normale ? '  ' : '⚑ '}${k.nome}: ${e.testo}`);
    }
    // percorso consigliato: ci si ferma quando i risultati lasciano un solo guasto compatibile
    let q = nuovaPartita(caso, guasto);
    let candidati = caso.guastiPossibili.map((x) => x.guasto);
    for (const cid of caso.percorsoConsigliato) {
      if (candidati.length === 1) break;
      q = eseguiControllo(c, caso, q, cid);
      const esito = q.controlli[q.controlli.length - 1].esitoId;
      candidati = candidati.filter((gid) => esitoControllo(c, caso, gid, cid) === esito);
    }
    if (candidati.length !== 1 || candidati[0] !== guasto) {
      problemi++;
      console.log(`   ✗ Con il percorso consigliato restano compatibili: ${candidati.join(', ')}`);
    }
    const pt = calcolaPunteggio(c, dichiara(q, guasto));
    console.log(`   Percorso consigliato: ${q.controlli.length} controlli, ${pt.spesa} €, ${pt.minuti} min → ${pt.punti} punti, ${pt.stelle} stelle`);
    // ricambi
    for (const rid of caso.sostituzioniPossibili) {
      const r = c.ricambi.find((x) => x.id === rid)!;
      const s = sostituisci(c, nuovaPartita(caso, guasto), rid);
      const atteso = r.risolve.includes(guasto);
      if ((s.esito === 'risolto_tentativi') !== atteso) {
        problemi++;
        console.log(`   ✗ Ricambio ${rid}: risultato incoerente`);
      }
    }
    const sbagliata = calcolaPunteggio(c, dichiara(nuovaPartita(caso, guasto), caso.guastiPossibili.find((x) => x.guasto !== guasto)!.guasto));
    if (sbagliata.punti !== 0) {
      problemi++;
      console.log('   ✗ Una diagnosi sbagliata non dà 0 punti');
    }
  }
}
console.log(problemi ? `\n✗ ${problemi} problemi` : '\n✓ Simulazione coerente per tutti i guasti.');
process.exit(problemi ? 1 : 0);
