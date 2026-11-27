/** Motore del gioco OFFICINA: riordino dei passi e scelta degli attrezzi. */
import type { Procedura } from '../schema';

export function mescola<T>(lista: T[], casuale: () => number = Math.random): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(casuale() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Ordine mescolato garantito diverso da quello giusto (se i passi sono più di uno). */
export function ordineIniziale(p: Procedura, casuale: () => number = Math.random): string[] {
  const giusto = p.passi.map((s) => s.id);
  if (giusto.length < 2) return giusto;
  let m = mescola(giusto, casuale);
  for (let i = 0; i < 10 && m.every((x, k) => x === giusto[k]); i++) m = mescola(giusto, casuale);
  if (m.every((x, k) => x === giusto[k])) m = [...giusto.slice(1), giusto[0]];
  return m;
}

/** Passi in posizione sbagliata. */
export function erroriOrdine(p: Procedura, ordine: string[]): string[] {
  return ordine.filter((id, i) => p.passi[i]?.id !== id);
}

/** Domande sugli attrezzi: per ogni passo con attrezzo, l'attrezzo giusto più 3 distrattori. */
export function domandeAttrezzi(p: Procedura, casuale: () => number = Math.random) {
  const distrattori = p.gioco?.distrattoriAttrezzi ?? [];
  return p.passi
    .filter((s) => s.attrezzo)
    .map((s) => {
      const altri = mescola(
        [...distrattori, ...p.attrezzi.filter((a) => a !== s.attrezzo)].filter((v, i, arr) => arr.indexOf(v) === i),
        casuale,
      ).slice(0, 3);
      return { passoId: s.id, giusto: s.attrezzo as string, opzioni: mescola([s.attrezzo as string, ...altri], casuale) };
    });
}

export function punteggioProcedura(nPassi: number, erroriOrd: number, nDomande: number, erroriAttr: number) {
  const tot = nPassi + nDomande;
  const giusti = tot - erroriOrd - erroriAttr;
  return { punti: Math.max(0, Math.round((giusti / tot) * 100)), su: 100 };
}
