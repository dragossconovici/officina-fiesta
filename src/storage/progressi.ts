/** Salvataggio progressi in localStorage. Ogni accesso è protetto: senza storage l'app funziona lo stesso. */
const CHIAVE = 'officina-fiesta:v1';

export interface Progressi {
  casi: Record<string, { partite: number; migliorPunteggio: number; stelle: number; guastiIncontrati: string[] }>;
  procedure: Record<string, { completata: boolean; migliorPunteggio: number }>;
}

const vuoti = (): Progressi => ({ casi: {}, procedure: {} });

export function leggiProgressi(): Progressi {
  try {
    const raw = localStorage.getItem(CHIAVE);
    if (!raw) return vuoti();
    const p = JSON.parse(raw) as Partial<Progressi>;
    return { casi: p.casi ?? {}, procedure: p.procedure ?? {} };
  } catch {
    return vuoti();
  }
}

function salva(p: Progressi) {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify(p));
  } catch {
    /* storage non disponibile: ignora */
  }
}

export function registraCaso(casoId: string, punti: number, stelle: number, guasto: string) {
  const p = leggiProgressi();
  const c = p.casi[casoId] ?? { partite: 0, migliorPunteggio: 0, stelle: 0, guastiIncontrati: [] };
  c.partite += 1;
  c.migliorPunteggio = Math.max(c.migliorPunteggio, punti);
  c.stelle = Math.max(c.stelle, stelle);
  if (!c.guastiIncontrati.includes(guasto)) c.guastiIncontrati.push(guasto);
  p.casi[casoId] = c;
  salva(p);
}

export function registraProcedura(id: string, punti: number) {
  const p = leggiProgressi();
  const c = p.procedure[id] ?? { completata: false, migliorPunteggio: 0 };
  c.completata = true;
  c.migliorPunteggio = Math.max(c.migliorPunteggio, punti);
  p.procedure[id] = c;
  salva(p);
}

export function azzeraProgressi() {
  try {
    localStorage.removeItem(CHIAVE);
  } catch {
    /* ignora */
  }
}
