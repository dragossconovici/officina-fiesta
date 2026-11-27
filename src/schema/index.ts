/**
 * Schemi dei contenuti (la "legge" dei file JSON in /content).
 * Ogni file viene validato con questi schemi sia nel browser sia da `npm run validate`.
 * I tipi TypeScript si ricavano direttamente dagli schemi.
 */
import { z } from 'zod';

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'id: solo minuscole, numeri e trattini');

/* ---------- Valore con fonte ---------- */

export const Affidabilita = z.enum([
  'ufficiale',
  'ufficiale_gen_prec',
  'piu_fonti',
  'singola_fonte',
  'da_verificare',
]);
export type Affidabilita = z.infer<typeof Affidabilita>;

const Intervallo = z.object({ min: z.number(), max: z.number() });
const Valore = z.union([z.number(), Intervallo, z.string()]);

const Alternativa = z.object({
  valore: Valore,
  unita: z.string().optional(),
  fonti: z.array(id).min(1),
  nota: z.string().optional(),
});

export const ValoreConFonte = z
  .object({
    valore: Valore.nullable(),
    unita: z.string().optional(),
    affidabilita: Affidabilita,
    fonti: z.array(id),
    conflitto: z.array(Alternativa).optional(),
    nota: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.affidabilita === 'da_verificare' && v.valore !== null)
      ctx.addIssue({ code: 'custom', message: 'da_verificare richiede valore: null' });
    if (v.affidabilita !== 'da_verificare' && v.valore === null)
      ctx.addIssue({ code: 'custom', message: 'valore null ammesso solo con da_verificare' });
    if (v.affidabilita !== 'da_verificare' && v.fonti.length === 0)
      ctx.addIssue({ code: 'custom', message: 'serve almeno una fonte' });
    if (v.valore !== null && typeof v.valore !== 'string' && !v.unita)
      ctx.addIssue({ code: 'custom', message: 'un valore numerico richiede unita' });
  });
export type ValoreConFonte = z.infer<typeof ValoreConFonte>;

/** Valore di gioco: stima didattica, non un dato tecnico. Può avere una fonte (es. listino). */
export const Indicativo = z.object({
  valore: z.union([z.number(), Intervallo]),
  unita: z.string(),
  fonti: z.array(id).default([]),
  nota: z.string().optional(),
});
export type Indicativo = z.infer<typeof Indicativo>;

/* ---------- Entità ---------- */

export const Fonte = z.object({
  id,
  titolo: z.string(),
  url: z.string().url(),
  tipo: z.enum([
    'manuale_ford',
    'manuale_ford_gen_prec',
    'haynes',
    'manuale_tecnico',
    'catalogo',
    'costruttore_gpl',
    'forum',
    'articolo',
    'video',
  ]),
  note: z.string().optional(),
});
export type Fonte = z.infer<typeof Fonte>;

export const DatoTecnico = z.object({
  id,
  nome: z.string(),
  dato: ValoreConFonte,
});
export type DatoTecnico = z.infer<typeof DatoTecnico>;

export const Attrezzo = z.object({
  id,
  nome: z.string(),
  aCosaServe: z.string(),
  costo: Indicativo.optional(),
});
export type Attrezzo = z.infer<typeof Attrezzo>;

export const Avviso = z.object({
  id,
  titolo: z.string(),
  testo: z.string(),
  livello: z.enum(['attenzione', 'pericolo']),
});
export type Avviso = z.infer<typeof Avviso>;

export const Termine = z.object({
  id,
  termine: z.string(),
  spiegazione: z.string(),
});
export type Termine = z.infer<typeof Termine>;

export const Sintomo = z.object({
  id,
  descrizione: z.string(),
  spiegazione: z.string(),
});
export type Sintomo = z.infer<typeof Sintomo>;

export const Sistema = z.object({
  id,
  nome: z.string(),
  ordine: z.number(),
  descrizione: z.string(),
  svg: z.string().nullable(),
  componenti: z.array(id),
  avvisi: z.array(id).default([]),
  soloInstallatore: z.boolean().default(false),
  stato: z.enum(['completo', 'parziale', 'in_costruzione']),
});
export type Sistema = z.infer<typeof Sistema>;

export const Componente = z.object({
  id,
  nome: z.string(),
  sistema: id,
  svgId: z.string().nullable(),
  cosaFa: z.string(),
  comeSiRompe: z.string(),
  sintomi: z.array(id).default([]),
  collegatoA: z.array(id).default([]),
  datiTecnici: z.array(id).default([]),
  procedure: z.array(id).default([]),
  soloInstallatore: z.boolean().default(false),
});
export type Componente = z.infer<typeof Componente>;

export const Guasto = z.object({
  id,
  nome: z.string(),
  componente: id,
  spiegazione: z.string(),
  sintomi: z.array(id).default([]),
  riparazione: z.string(),
  procedura: id.nullable().default(null),
  frequenza: z.enum(['documentata', 'possibile']),
  fonti: z.array(id).min(1),
  /** checkId -> esitoId. I controlli non elencati danno il loro esito "normale". */
  osservazioni: z.record(id, id),
});
export type Guasto = z.infer<typeof Guasto>;

export const Esito = z.object({
  id,
  testo: z.string(),
  normale: z.boolean().default(false),
});

export const Controllo = z
  .object({
    id,
    nome: z.string(),
    cosaFai: z.string(),
    costo: Indicativo,
    minuti: z.number().nonnegative(),
    attrezzi: z.array(id).default([]),
    richiedeInstallatore: z.boolean().default(false),
    avvisi: z.array(id).default([]),
    fonti: z.array(id).default([]),
    esiti: z.array(Esito).min(2),
  })
  .superRefine((c, ctx) => {
    if (c.esiti.filter((e) => e.normale).length !== 1)
      ctx.addIssue({ code: 'custom', message: `${c.id}: serve esattamente un esito "normale"` });
  });
export type Controllo = z.infer<typeof Controllo>;

export const Ricambio = z.object({
  id,
  nome: z.string(),
  costo: Indicativo,
  minutiLavoro: z.number().nonnegative(),
  /** guasti risolti sostituendo questo pezzo */
  risolve: z.array(id),
});
export type Ricambio = z.infer<typeof Ricambio>;

export const Caso = z.object({
  id,
  titolo: z.string(),
  difficolta: z.number().int().min(1).max(3),
  racconto: z.string(),
  domandeCliente: z.array(z.object({ domanda: z.string(), risposta: z.string() })).default([]),
  guastiPossibili: z.array(z.object({ guasto: id, peso: z.number().positive() })).min(2),
  controlliDisponibili: z.array(id).min(1),
  sostituzioniPossibili: z.array(id).default([]),
  /** eccezioni specifiche del caso: guastoId -> (controlloId -> esitoId) */
  osservazioniCaso: z.record(id, z.record(id, id)).default({}),
  percorsoConsigliato: z.array(id).default([]),
  ragionamento: z.string(),
  fonti: z.array(id).default([]),
});
export type Caso = z.infer<typeof Caso>;

export const Passo = z.object({
  id,
  testo: z.string(),
  /** testo mostrato nel gioco degli attrezzi, senza nominare l'attrezzo */
  testoGioco: z.string().optional(),
  attrezzo: id.nullable().default(null),
  datoTecnico: id.nullable().default(null),
  avviso: id.nullable().default(null),
});
export type Passo = z.infer<typeof Passo>;

export const Procedura = z.object({
  id,
  titolo: z.string(),
  sistema: id,
  difficolta: z.number().int().min(1).max(3),
  minuti: Indicativo,
  giudizio: z.enum(['fai_da_te', 'fai_da_te_esperto', 'meccanico', 'solo_installatore']),
  giudizioSpiegazione: z.string(),
  introduzione: z.string(),
  attrezzi: z.array(id),
  ricambi: z.array(
    z.object({ nome: z.string(), costo: Indicativo, codici: z.array(z.string()).default([]) }),
  ),
  datiTecnici: z.array(id).default([]),
  avvisi: z.array(id).default([]),
  passi: z.array(Passo).min(1),
  erroriTipici: z.array(z.string()).default([]),
  gioco: z
    .object({ distrattoriAttrezzi: z.array(id).default([]) })
    .nullable()
    .default(null),
  fonti: z.array(id).default([]),
});
export type Procedura = z.infer<typeof Procedura>;

/* ---------- Contenitori dei file ---------- */

export const FileFonti = z.array(Fonte);
export const FileDatiTecnici = z.array(DatoTecnico);
export const FileAttrezzi = z.array(Attrezzo);
export const FileAvvisi = z.array(Avviso);
export const FileGlossario = z.array(Termine);
export const FileSintomi = z.array(Sintomo);
export const FileRicambi = z.array(Ricambio);
export const FileComponenti = z.array(Componente);
export const FileControlli = z.array(Controllo);

export interface Contenuti {
  fonti: Fonte[];
  datiTecnici: DatoTecnico[];
  attrezzi: Attrezzo[];
  avvisi: Avviso[];
  glossario: Termine[];
  sintomi: Sintomo[];
  ricambi: Ricambio[];
  sistemi: Sistema[];
  componenti: Componente[];
  guasti: Guasto[];
  controlli: Controllo[];
  casi: Caso[];
  procedure: Procedura[];
}
