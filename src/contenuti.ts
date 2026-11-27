/** Carica nel browser tutti i JSON di /content e gli schemi SVG. Aggiungere un file basta: nessuna modifica al codice. */
import { caricaContenuti } from './schema/carica';

const json = import.meta.glob('/content/**/*.json', { eager: true, import: 'default' });
const svgRaw = import.meta.glob('/content/svg/*.svg', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;

export const { contenuti, errori, avvisi } = caricaContenuti(json);

export const svg: Record<string, string> = Object.fromEntries(
  Object.entries(svgRaw).map(([p, s]) => [p.split('/').pop() as string, s]),
);

const per = <T extends { id: string }>(l: T[]) => new Map(l.map((x) => [x.id, x]));
export const indici = {
  fonti: per(contenuti.fonti),
  dati: per(contenuti.datiTecnici),
  attrezzi: per(contenuti.attrezzi),
  avvisi: per(contenuti.avvisi),
  glossario: per(contenuti.glossario),
  sintomi: per(contenuti.sintomi),
  ricambi: per(contenuti.ricambi),
  sistemi: per(contenuti.sistemi),
  componenti: per(contenuti.componenti),
  guasti: per(contenuti.guasti),
  controlli: per(contenuti.controlli),
  casi: per(contenuti.casi),
  procedure: per(contenuti.procedure),
};
