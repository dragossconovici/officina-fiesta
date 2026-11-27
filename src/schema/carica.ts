/**
 * Caricamento e controllo dei contenuti, condiviso tra browser (import.meta.glob)
 * e script Node (scripts/validate.ts). Riceve una mappa percorso -> JSON già letto.
 */
import { z } from 'zod';
import {
  Caso,
  Contenuti,
  FileAttrezzi,
  FileAvvisi,
  FileComponenti,
  FileControlli,
  FileDatiTecnici,
  FileFonti,
  FileGlossario,
  FileRicambi,
  FileSintomi,
  Guasto,
  Procedura,
  Sistema,
} from './index';

export interface EsitoCaricamento {
  contenuti: Contenuti;
  errori: string[];
  avvisi: string[];
}

function nomeFile(p: string) {
  return p.replace(/\\/g, '/').replace(/^.*\/content\//, 'content/');
}

function analizza<T>(schema: z.ZodType<T>, dato: unknown, file: string, errori: string[]): T | null {
  const r = schema.safeParse(dato);
  if (r.success) return r.data;
  for (const i of r.error.issues) errori.push(`${file}: ${i.path.join('.') || '(radice)'} → ${i.message}`);
  return null;
}

/** Sceglie lo schema in base alla posizione del file. */
export function caricaContenuti(files: Record<string, unknown>): EsitoCaricamento {
  const errori: string[] = [];
  const c: Contenuti = {
    fonti: [], datiTecnici: [], attrezzi: [], avvisi: [], glossario: [], sintomi: [], ricambi: [],
    sistemi: [], componenti: [], guasti: [], controlli: [], casi: [], procedure: [],
  };

  const singoli: Record<string, [z.ZodTypeAny, keyof Contenuti]> = {
    'content/fonti.json': [FileFonti, 'fonti'],
    'content/dati-tecnici.json': [FileDatiTecnici, 'datiTecnici'],
    'content/attrezzi.json': [FileAttrezzi, 'attrezzi'],
    'content/avvisi.json': [FileAvvisi, 'avvisi'],
    'content/glossario.json': [FileGlossario, 'glossario'],
    'content/sintomi.json': [FileSintomi, 'sintomi'],
    'content/ricambi.json': [FileRicambi, 'ricambi'],
  };
  const cartelle: Record<string, [z.ZodTypeAny, keyof Contenuti, boolean]> = {
    'content/sistemi/': [Sistema, 'sistemi', false],
    'content/componenti/': [FileComponenti, 'componenti', true],
    'content/guasti/': [Guasto, 'guasti', false],
    'content/controlli/': [FileControlli, 'controlli', true],
    'content/casi/': [Caso, 'casi', false],
    'content/procedure/': [Procedura, 'procedure', false],
  };

  for (const [percorso, dato] of Object.entries(files)) {
    const f = nomeFile(percorso);
    const s = singoli[f];
    if (s) {
      const v = analizza(s[0], dato, f, errori);
      if (v) (c[s[1]] as unknown[]).push(...(v as unknown[]));
      continue;
    }
    const cart = Object.keys(cartelle).find((k) => f.startsWith(k));
    if (cart) {
      const [schema, chiave, lista] = cartelle[cart];
      const v = analizza(schema, dato, f, errori);
      if (v) (c[chiave] as unknown[]).push(...(lista ? (v as unknown[]) : [v]));
      continue;
    }
    errori.push(`${f}: file non riconosciuto (posizione sconosciuta)`);
  }

  c.sistemi.sort((a, b) => a.ordine - b.ordine);
  const { errori: e2, avvisi } = controllaIntegrita(c);
  return { contenuti: c, errori: [...errori, ...e2], avvisi };
}

/** Collegamenti tra id, coerenza dei casi, regole di sicurezza. */
export function controllaIntegrita(c: Contenuti): { errori: string[]; avvisi: string[] } {
  const errori: string[] = [];
  const avvisi: string[] = [];

  const indice = <T extends { id: string }>(lista: T[], nome: string) => {
    const m = new Map<string, T>();
    for (const x of lista) {
      if (m.has(x.id)) errori.push(`${nome}: id duplicato "${x.id}"`);
      m.set(x.id, x);
    }
    return m;
  };
  const fonti = indice(c.fonti, 'fonti');
  const dati = indice(c.datiTecnici, 'dati tecnici');
  const attrezzi = indice(c.attrezzi, 'attrezzi');
  const avv = indice(c.avvisi, 'avvisi');
  indice(c.glossario, 'glossario');
  const sintomi = indice(c.sintomi, 'sintomi');
  const ricambi = indice(c.ricambi, 'ricambi');
  const sistemi = indice(c.sistemi, 'sistemi');
  const comp = indice(c.componenti, 'componenti');
  const guasti = indice(c.guasti, 'guasti');
  const controlli = indice(c.controlli, 'controlli');
  indice(c.casi, 'casi');
  const proc = indice(c.procedure, 'procedure');

  const rif = (m: Map<string, unknown>, idv: string | null | undefined, dove: string, cosa: string) => {
    if (idv && !m.has(idv)) errori.push(`${dove}: ${cosa} "${idv}" non esiste`);
  };

  for (const d of c.datiTecnici) {
    d.dato.fonti.forEach((f) => rif(fonti, f, `dato ${d.id}`, 'fonte'));
    d.dato.conflitto?.forEach((a) => a.fonti.forEach((f) => rif(fonti, f, `dato ${d.id} (conflitto)`, 'fonte')));
  }
  const fontiIndicativo = (x: { fonti: string[] } | undefined, dove: string) =>
    x?.fonti.forEach((f) => rif(fonti, f, dove, 'fonte'));
  c.attrezzi.forEach((a) => fontiIndicativo(a.costo, `attrezzo ${a.id}`));
  c.ricambi.forEach((r) => {
    fontiIndicativo(r.costo, `ricambio ${r.id}`);
    r.risolve.forEach((g) => rif(guasti, g, `ricambio ${r.id}`, 'guasto'));
  });

  for (const s of c.sistemi) {
    s.componenti.forEach((x) => rif(comp, x, `sistema ${s.id}`, 'componente'));
    s.avvisi.forEach((x) => rif(avv, x, `sistema ${s.id}`, 'avviso'));
  }
  for (const k of c.componenti) {
    rif(sistemi, k.sistema, `componente ${k.id}`, 'sistema');
    k.sintomi.forEach((x) => rif(sintomi, x, `componente ${k.id}`, 'sintomo'));
    k.collegatoA.forEach((x) => rif(comp, x, `componente ${k.id}`, 'componente collegato'));
    k.datiTecnici.forEach((x) => rif(dati, x, `componente ${k.id}`, 'dato tecnico'));
    k.procedure.forEach((x) => rif(proc, x, `componente ${k.id}`, 'procedura'));
    const sis = sistemi.get(k.sistema);
    if (sis && !sis.componenti.includes(k.id)) errori.push(`componente ${k.id}: non elencato nel sistema ${k.sistema}`);
    if (sis?.soloInstallatore && !k.soloInstallatore)
      errori.push(`componente ${k.id}: appartiene a un sistema GPL, deve avere soloInstallatore: true`);
  }

  const esitiDi = (cid: string) => controlli.get(cid)?.esiti ?? [];
  for (const g of c.guasti) {
    rif(comp, g.componente, `guasto ${g.id}`, 'componente');
    g.sintomi.forEach((x) => rif(sintomi, x, `guasto ${g.id}`, 'sintomo'));
    g.fonti.forEach((x) => rif(fonti, x, `guasto ${g.id}`, 'fonte'));
    rif(proc, g.procedura, `guasto ${g.id}`, 'procedura');
    for (const [cid, eid] of Object.entries(g.osservazioni)) {
      if (!controlli.has(cid)) errori.push(`guasto ${g.id}: controllo "${cid}" non esiste`);
      else if (!esitiDi(cid).some((e) => e.id === eid))
        errori.push(`guasto ${g.id}: il controllo ${cid} non ha l'esito "${eid}"`);
    }
  }
  for (const k of c.controlli) {
    k.attrezzi.forEach((x) => rif(attrezzi, x, `controllo ${k.id}`, 'attrezzo'));
    k.avvisi.forEach((x) => rif(avv, x, `controllo ${k.id}`, 'avviso'));
    k.fonti.forEach((x) => rif(fonti, x, `controllo ${k.id}`, 'fonte'));
    fontiIndicativo(k.costo, `controllo ${k.id}`);
  }

  for (const caso of c.casi) {
    const dove = `caso ${caso.id}`;
    caso.guastiPossibili.forEach((x) => rif(guasti, x.guasto, dove, 'guasto'));
    caso.controlliDisponibili.forEach((x) => rif(controlli, x, dove, 'controllo'));
    caso.sostituzioniPossibili.forEach((x) => rif(ricambi, x, dove, 'ricambio'));
    caso.percorsoConsigliato.forEach((x) => {
      if (!caso.controlliDisponibili.includes(x)) errori.push(`${dove}: percorso consigliato usa "${x}" non disponibile`);
    });
    caso.fonti.forEach((x) => rif(fonti, x, dove, 'fonte'));
    for (const [gid, oss] of Object.entries(caso.osservazioniCaso)) {
      if (!caso.guastiPossibili.some((x) => x.guasto === gid)) errori.push(`${dove}: osservazioniCaso per guasto non previsto "${gid}"`);
      for (const [cid, eid] of Object.entries(oss))
        if (!esitiDi(cid).some((e) => e.id === eid)) errori.push(`${dove}: esito "${eid}" non esiste nel controllo ${cid}`);
    }
    // ogni guasto del caso deve essere risolvibile da almeno un ricambio o essere "non sostituibile"
    // distinguibilità: due guasti con tutte le osservazioni identiche non si possono distinguere
    const firme = caso.guastiPossibili.map(({ guasto }) => ({
      guasto,
      firma: caso.controlliDisponibili.map((cid) => esitoControllo(c, caso, guasto, cid)).join('|'),
    }));
    for (let i = 0; i < firme.length; i++)
      for (let j = i + 1; j < firme.length; j++)
        if (firme[i].firma === firme[j].firma)
          errori.push(`${dove}: i guasti "${firme[i].guasto}" e "${firme[j].guasto}" danno gli stessi esiti a tutti i controlli`);
    for (const { guasto } of caso.guastiPossibili) {
      const tuttiNormali = caso.controlliDisponibili.every(
        (cid) => esitiDi(cid).find((e) => e.id === esitoControllo(c, caso, guasto, cid))?.normale,
      );
      if (tuttiNormali) errori.push(`${dove}: il guasto "${guasto}" dà esito normale a tutti i controlli`);
    }
  }

  for (const p of c.procedure) {
    const dove = `procedura ${p.id}`;
    rif(sistemi, p.sistema, dove, 'sistema');
    p.attrezzi.forEach((x) => rif(attrezzi, x, dove, 'attrezzo'));
    p.datiTecnici.forEach((x) => rif(dati, x, dove, 'dato tecnico'));
    p.avvisi.forEach((x) => rif(avv, x, dove, 'avviso'));
    p.fonti.forEach((x) => rif(fonti, x, dove, 'fonte'));
    p.ricambi.forEach((r) => fontiIndicativo(r.costo, dove));
    fontiIndicativo(p.minuti, dove);
    p.gioco?.distrattoriAttrezzi.forEach((x) => rif(attrezzi, x, `${dove} (gioco)`, 'attrezzo'));
    for (const s of p.passi) {
      rif(attrezzi, s.attrezzo, `${dove} passo ${s.id}`, 'attrezzo');
      rif(dati, s.datoTecnico, `${dove} passo ${s.id}`, 'dato tecnico');
      rif(avv, s.avviso, `${dove} passo ${s.id}`, 'avviso');
      if (s.attrezzo && !p.attrezzi.includes(s.attrezzo))
        errori.push(`${dove} passo ${s.id}: attrezzo "${s.attrezzo}" non è nell'elenco attrezzi`);
    }
    if (p.giudizio === 'solo_installatore' && p.gioco) errori.push(`${dove}: le procedure solo_installatore non hanno gioco`);
    const sis = sistemi.get(p.sistema);
    if (sis?.soloInstallatore && p.giudizio !== 'solo_installatore')
      errori.push(`${dove}: procedura su impianto GPL deve essere solo_installatore`);
    if (p.giudizio !== 'solo_installatore' && !p.gioco) avvisi.push(`${dove}: nessun gioco definito`);
  }

  for (const s of c.sistemi) if (s.stato !== 'completo') avvisi.push(`sistema ${s.id}: ${s.stato}`);
  return { errori, avvisi };
}

/** Esito di un controllo dato il guasto reale: eccezione del caso > osservazione del guasto > esito normale. */
export function esitoControllo(c: Contenuti, caso: Caso, guastoId: string, controlloId: string): string {
  const eccezione = caso.osservazioniCaso[guastoId]?.[controlloId];
  if (eccezione) return eccezione;
  const g = c.guasti.find((x) => x.id === guastoId);
  const daGuasto = g?.osservazioni[controlloId];
  if (daGuasto) return daGuasto;
  const k = c.controlli.find((x) => x.id === controlloId);
  return k?.esiti.find((e) => e.normale)?.id ?? 'normale';
}
