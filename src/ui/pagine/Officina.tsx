import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { contenuti, indici } from '../../contenuti';
import { domandeAttrezzi, erroriOrdine, ordineIniziale, punteggioProcedura } from '../../engine/procedura';
import { leggiProgressi, registraProcedura } from '../../storage/progressi';
import { AvvisoBox, AvvisoCoppie, DatoTecnico, ElencoFonti, Indicativo, Intestazione, Puntini, Testo } from '../comuni';
import type { Procedura } from '../../schema';

const giudizioTesto: Record<Procedura['giudizio'], string> = {
  fai_da_te: 'Fai da te',
  fai_da_te_esperto: 'Fai da te, se hai già esperienza',
  meccanico: 'Meglio il meccanico',
  solo_installatore: 'Solo installatore autorizzato',
};

export function OfficinaElenco() {
  const prog = leggiProgressi();
  return (
    <main className="pagina">
      <Intestazione titolo="Officina" sotto="Procedure di sostituzione passo per passo, con il gioco dei passaggi." />
      <ul className="elenco">
        {contenuti.procedure.map((p) => (
          <li key={p.id}>
            <Link to={`/officina/${p.id}`} className="voce">
              <span>
                <strong>{p.titolo}</strong>
                <span className={`badge giudizio-${p.giudizio}`}>{giudizioTesto[p.giudizio]}</span>
              </span>
              <span className="piccolo smorzato">
                {prog.procedure[p.id] ? `gioco: ${prog.procedure[p.id].migliorPunteggio}/100` : ''}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export function ProceduraPagina() {
  const { id } = useParams();
  const p = id ? indici.procedure.get(id) : undefined;
  const [scheda, setScheda] = useState<'leggi' | 'gioca'>('leggi');
  if (!p) return <main className="pagina"><p>Procedura non trovata.</p></main>;
  const giocabile = p.giudizio !== 'solo_installatore' && !!p.gioco;
  return (
    <main className="pagina">
      <Intestazione titolo={p.titolo} indietro="/officina" sotto={indici.sistemi.get(p.sistema)?.nome} />
      <AvvisoCoppie />
      {giocabile && (
        <div className="schede" role="tablist">
          <button role="tab" aria-selected={scheda === 'leggi'} onClick={() => setScheda('leggi')}>Leggi</button>
          <button role="tab" aria-selected={scheda === 'gioca'} onClick={() => setScheda('gioca')}>Gioca</button>
        </div>
      )}
      {scheda === 'leggi' || !giocabile ? <Leggi p={p} /> : <Gioca key={p.id} p={p} />}
    </main>
  );
}

function Leggi({ p }: { p: Procedura }) {
  return (
    <>
      <div className={`riquadro giudizio-box giudizio-${p.giudizio}`}>
        <strong>{giudizioTesto[p.giudizio]}</strong>
        <p>{p.giudizioSpiegazione}</p>
      </div>
      <dl className="sintesi">
        <div><dt>Difficoltà</dt><dd><Puntini n={p.difficolta} su={3} /></dd></div>
        <div><dt>Tempo</dt><dd><Indicativo x={p.minuti} /></dd></div>
      </dl>
      <p><Testo>{p.introduzione}</Testo></p>
      {p.avvisi.map((a) => <AvvisoBox key={a} id={a} />)}

      <h2>Attrezzi</h2>
      <ul>
        {p.attrezzi.map((a) => {
          const t = indici.attrezzi.get(a)!;
          return <li key={a}><strong>{t.nome}</strong> — {t.aCosaServe}</li>;
        })}
      </ul>

      <h2>Ricambi</h2>
      <ul>
        {p.ricambi.map((r, i) => (
          <li key={i}>
            <strong>{r.nome}</strong> · <Indicativo x={r.costo} />
            {r.codici.length > 0 && <div className="piccolo smorzato">Codici: {r.codici.join(' · ')}</div>}
          </li>
        ))}
      </ul>

      {p.datiTecnici.length > 0 && (
        <>
          <h2>Dati tecnici</h2>
          <p className="piccolo smorzato">Tocca un valore per vedere fonti e conflitti.</p>
          {p.datiTecnici.map((d) => <DatoTecnico key={d} id={d} />)}
        </>
      )}

      <h2>Passaggi</h2>
      <ol className="passi">
        {p.passi.map((s) => (
          <li key={s.id}>
            <Testo>{s.testo}</Testo>
            {s.attrezzo && <div className="piccolo smorzato">Attrezzo: {indici.attrezzi.get(s.attrezzo)?.nome}</div>}
            {s.datoTecnico && <DatoTecnico id={s.datoTecnico} />}
            {s.avviso && <AvvisoBox id={s.avviso} />}
          </li>
        ))}
      </ol>

      {p.erroriTipici.length > 0 && (
        <>
          <h2>Errori tipici</h2>
          <ul className="errori-tipici">{p.erroriTipici.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </>
      )}
      <h2>Fonti</h2>
      <ElencoFonti ids={p.fonti} />
    </>
  );
}

function Gioca({ p }: { p: Procedura }) {
  const [fase, setFase] = useState<'ordine' | 'attrezzi' | 'fine'>('ordine');
  const [ordine, setOrdine] = useState<string[]>(() => ordineIniziale(p));
  const [errOrd, setErrOrd] = useState<string[] | null>(null);
  const domande = useMemo(() => domandeAttrezzi(p), [p]);
  const [risposte, setRisposte] = useState<Record<string, string>>({});
  const [indice, setIndice] = useState(0);
  const passo = (id: string) => p.passi.find((s) => s.id === id)!;

  const sposta = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= ordine.length) return;
    const n = [...ordine];
    [n[i], n[j]] = [n[j], n[i]];
    setOrdine(n);
  };

  if (fase === 'ordine') {
    return (
      <section>
        <h2>1. Rimetti i passaggi in ordine</h2>
        <p className="piccolo smorzato">Usa le frecce per spostare i passaggi. Poi controlla.</p>
        <ol className="riordina">
          {ordine.map((id, i) => {
            const sbagliato = errOrd?.includes(id);
            return (
              <li key={id} className={errOrd ? (sbagliato ? 'sbagliato' : 'giusto') : ''}>
                <span className="riordina-testo"><Testo>{passo(id).testo}</Testo></span>
                {!errOrd && (
                  <span className="riordina-frecce">
                    <button className="btn-icona" onClick={() => sposta(i, -1)} disabled={i === 0} aria-label="Sposta su">▲</button>
                    <button className="btn-icona" onClick={() => sposta(i, 1)} disabled={i === ordine.length - 1} aria-label="Sposta giù">▼</button>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {!errOrd ? (
          <button className="btn btn-primario btn-largo" onClick={() => setErrOrd(erroriOrdine(p, ordine))}>Controlla l'ordine</button>
        ) : (
          <>
            <p>{errOrd.length === 0 ? 'Ordine perfetto!' : `${errOrd.length} passaggi fuori posto (in rosso). L'ordine giusto è nella scheda Leggi e nel riepilogo finale.`}</p>
            <button className="btn btn-primario btn-largo" onClick={() => setFase(domande.length ? 'attrezzi' : 'fine')}>Avanti: gli attrezzi</button>
          </>
        )}
      </section>
    );
  }

  if (fase === 'attrezzi') {
    const d = domande[indice];
    const scelto = risposte[d.passoId];
    return (
      <section>
        <h2>2. Scegli l'attrezzo giusto ({indice + 1}/{domande.length})</h2>
        <div className="riquadro"><Testo>{passo(d.passoId).testoGioco ?? passo(d.passoId).testo}</Testo></div>
        <div className="opzioni">
          {d.opzioni.map((o) => {
            const cls = scelto ? (o === d.giusto ? 'giusto' : o === scelto ? 'sbagliato' : '') : '';
            return (
              <button key={o} className={`opzione ${cls}`} disabled={!!scelto} onClick={() => setRisposte({ ...risposte, [d.passoId]: o })}>
                {indici.attrezzi.get(o)?.nome}
              </button>
            );
          })}
        </div>
        {scelto && (
          <>
            <p className="piccolo">{indici.attrezzi.get(d.giusto)?.aCosaServe}</p>
            {scelto !== d.giusto && <p className="piccolo smorzato">{indici.attrezzi.get(scelto)?.nome}: {indici.attrezzi.get(scelto)?.aCosaServe}</p>}
            <button
              className="btn btn-primario btn-largo"
              onClick={() => {
                if (indice + 1 < domande.length) setIndice(indice + 1);
                else {
                  const errA = domande.filter((x) => risposte[x.passoId] !== x.giusto).length;
                  registraProcedura(p.id, punteggioProcedura(p.passi.length, errOrd?.length ?? 0, domande.length, errA).punti);
                  setFase('fine');
                }
              }}
            >
              {indice + 1 < domande.length ? 'Prossimo' : 'Vedi il risultato'}
            </button>
          </>
        )}
      </section>
    );
  }

  const errA = domande.filter((x) => risposte[x.passoId] !== x.giusto);
  const pt = punteggioProcedura(p.passi.length, errOrd?.length ?? 0, domande.length, errA.length);
  return (
    <section>
      <div className="riquadro">
        <div className="punti">{pt.punti} <span className="piccolo">/ 100</span></div>
        <div className="piccolo">Passaggi fuori posto: {errOrd?.length ?? 0} · Attrezzi sbagliati: {errA.length}</div>
      </div>
      <h2>Ordine giusto</h2>
      <ol className="passi">{p.passi.map((s) => <li key={s.id} className={errOrd?.includes(s.id) ? 'evidenzia' : ''}><Testo>{s.testo}</Testo></li>)}</ol>
      {errA.length > 0 && (
        <>
          <h2>Attrezzi da ripassare</h2>
          <ul>{errA.map((x) => <li key={x.passoId}><strong>{indici.attrezzi.get(x.giusto)?.nome}</strong> invece di {indici.attrezzi.get(risposte[x.passoId])?.nome}</li>)}</ul>
        </>
      )}
      <h2>Errori tipici da evitare</h2>
      <ul className="errori-tipici">{p.erroriTipici.map((e, i) => <li key={i}>{e}</li>)}</ul>
      <button
        className="btn btn-primario btn-largo"
        onClick={() => {
          setOrdine(ordineIniziale(p));
          setErrOrd(null);
          setRisposte({});
          setIndice(0);
          setFase('ordine');
        }}
      >
        Rigioca
      </button>
    </section>
  );
}
