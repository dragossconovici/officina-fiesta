/**
 * Motore del gioco DIAGNOSI. Non contiene contenuti: tutto arriva dai JSON.
 * Il guasto reale si estrae a inizio partita; gli esiti dei controlli
 * sono ricavati dai dati (vedi esitoControllo) e quindi sempre coerenti.
 */
import type { Caso, Contenuti, Indicativo } from '../schema';
import { esitoControllo } from '../schema/carica';

export interface Partita {
  casoId: string;
  guastoReale: string;
  controlli: { controlloId: string; esitoId: string }[];
  sostituzioni: { ricambioId: string; risolto: boolean }[];
  domande: number[];
  stato: 'in_corso' | 'finita';
  esito?: 'corretta' | 'sbagliata' | 'risolto_tentativi';
  diagnosi?: string;
}

export interface Punteggio {
  punti: number;
  stelle: 0 | 1 | 2 | 3;
  spesa: number;
  minuti: number;
  voci: { voce: string; punti: number }[];
}

/** Valore numerico di un costo indicativo: media se è un intervallo. */
export function valoreMedio(x: Indicativo): number {
  return typeof x.valore === 'number' ? x.valore : (x.valore.min + x.valore.max) / 2;
}

/** Estrazione pesata. `casuale` restituisce un numero in [0,1) (iniettabile per i test). */
export function estraiGuasto(caso: Caso, casuale: () => number = Math.random): string {
  const totale = caso.guastiPossibili.reduce((s, g) => s + g.peso, 0);
  let r = casuale() * totale;
  for (const g of caso.guastiPossibili) {
    r -= g.peso;
    if (r < 0) return g.guasto;
  }
  return caso.guastiPossibili[caso.guastiPossibili.length - 1].guasto;
}

export function nuovaPartita(caso: Caso, guastoForzato?: string, casuale?: () => number): Partita {
  return {
    casoId: caso.id,
    guastoReale: guastoForzato ?? estraiGuasto(caso, casuale),
    controlli: [],
    sostituzioni: [],
    domande: [],
    stato: 'in_corso',
  };
}

export function faiDomanda(p: Partita, indice: number): Partita {
  if (p.domande.includes(indice)) return p;
  return { ...p, domande: [...p.domande, indice] };
}

export function eseguiControllo(c: Contenuti, caso: Caso, p: Partita, controlloId: string): Partita {
  if (p.stato !== 'in_corso' || p.controlli.some((x) => x.controlloId === controlloId)) return p;
  const esitoId = esitoControllo(c, caso, p.guastoReale, controlloId);
  return { ...p, controlli: [...p.controlli, { controlloId, esitoId }] };
}

export function sostituisci(c: Contenuti, p: Partita, ricambioId: string): Partita {
  if (p.stato !== 'in_corso' || p.sostituzioni.some((s) => s.ricambioId === ricambioId)) return p;
  const r = c.ricambi.find((x) => x.id === ricambioId);
  const risolto = !!r?.risolve.includes(p.guastoReale);
  const q: Partita = { ...p, sostituzioni: [...p.sostituzioni, { ricambioId, risolto }] };
  return risolto ? { ...q, stato: 'finita', esito: 'risolto_tentativi' } : q;
}

export function dichiara(p: Partita, guastoId: string): Partita {
  if (p.stato !== 'in_corso') return p;
  return { ...p, stato: 'finita', diagnosi: guastoId, esito: guastoId === p.guastoReale ? 'corretta' : 'sbagliata' };
}

export function spesaEMinuti(c: Contenuti, p: Partita) {
  let spesa = 0;
  let minuti = 0;
  for (const x of p.controlli) {
    const k = c.controlli.find((y) => y.id === x.controlloId);
    if (k) {
      spesa += valoreMedio(k.costo);
      minuti += k.minuti;
    }
  }
  let spesaPezzi = 0;
  for (const s of p.sostituzioni) {
    const r = c.ricambi.find((y) => y.id === s.ricambioId);
    if (r) {
      spesaPezzi += valoreMedio(r.costo);
      minuti += r.minutiLavoro;
    }
  }
  return { spesaControlli: spesa, spesaPezzi, spesa: spesa + spesaPezzi, minuti };
}

/** Regole di punteggio approvate nella proposta (§6). */
export function calcolaPunteggio(c: Contenuti, p: Partita): Punteggio {
  const { spesaControlli, spesa, minuti } = spesaEMinuti(c, p);
  const voci: { voce: string; punti: number }[] = [];

  if (p.esito === 'corretta') voci.push({ voce: 'Diagnosi corretta', punti: 1000 });
  else if (p.esito === 'risolto_tentativi') voci.push({ voce: 'Guasto risolto cambiando pezzi a tentativi', punti: 1000 });
  else voci.push({ voce: 'Diagnosi sbagliata', punti: 0 });

  if (spesaControlli > 0) voci.push({ voce: `Spesa per i controlli (${Math.round(spesaControlli)} €)`, punti: -Math.round(spesaControlli) });
  voci.push({ voce: `Tempo di lavoro (${minuti} min)`, punti: -minuti * 2 });

  for (const s of p.sostituzioni) {
    const r = c.ricambi.find((y) => y.id === s.ricambioId);
    const costo = r ? Math.round(valoreMedio(r.costo)) : 0;
    if (!s.risolto) voci.push({ voce: `Pezzo cambiato inutilmente: ${r?.nome ?? s.ricambioId}`, punti: -250 - costo });
    else voci.push({ voce: `Costo del pezzo giusto: ${r?.nome ?? s.ricambioId}`, punti: -costo });
  }

  let punti = voci.reduce((t, v) => t + v.punti, 0);
  if (p.esito === 'sbagliata') punti = 0;
  if (p.esito === 'risolto_tentativi') punti = Math.min(punti, 300);
  punti = Math.max(0, punti);

  let stelle: Punteggio['stelle'] = 0;
  if (p.esito === 'corretta') stelle = punti > 800 ? 3 : punti > 500 ? 2 : 1;
  return { punti, stelle, spesa: Math.round(spesa), minuti, voci };
}
