/**
 * npm run collaudo:atteso — scrive collaudo/atteso.json: per ogni caso e guasto, gli esiti attesi
 * di tutti i controlli e il punteggio atteso facendo tutti i controlli e la diagnosi giusta.
 * Serve al collaudo nel browser, che gioca le partite dall'interfaccia e confronta.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { caricaContenuti, esitoControllo } from '../src/schema/carica';
import { calcolaPunteggio, dichiara, eseguiControllo, nuovaPartita } from '../src/engine/diagnosi';
import { leggiContent } from './leggi-content';

const { contenuti: c } = caricaContenuti(leggiContent());
const out = c.casi.map((caso) => ({
  caso: caso.id,
  guasti: caso.guastiPossibili.map(({ guasto }) => {
    let p = nuovaPartita(caso, guasto);
    for (const cid of caso.controlliDisponibili) p = eseguiControllo(c, caso, p, cid);
    const punti = calcolaPunteggio(c, dichiara(p, guasto)).punti;
    return {
      guasto,
      nome: c.guasti.find((g) => g.id === guasto)!.nome,
      esiti: caso.controlliDisponibili.map((cid) => {
        const k = c.controlli.find((x) => x.id === cid)!;
        return k.esiti.find((e) => e.id === esitoControllo(c, caso, guasto, cid))!.testo;
      }),
      punti,
    };
  }),
}));
mkdirSync(new URL('../collaudo/', import.meta.url), { recursive: true });
writeFileSync(new URL('../collaudo/atteso.json', import.meta.url), JSON.stringify(out, null, 1));
console.log('partite attese:', out.reduce((s, x) => s + x.guasti.length, 0));
