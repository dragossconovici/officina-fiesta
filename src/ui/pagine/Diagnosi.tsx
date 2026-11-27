import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { contenuti, indici } from '../../contenuti';
import {
  calcolaPunteggio,
  dichiara,
  eseguiControllo,
  faiDomanda,
  nuovaPartita,
  Partita,
  sostituisci,
  spesaEMinuti,
} from '../../engine/diagnosi';
import { leggiProgressi, registraCaso } from '../../storage/progressi';
import { AvvisoBox, ElencoFonti, Foglio, Indicativo, Intestazione, Paragrafi, Puntini, Stelle, Testo } from '../comuni';
import type { Caso } from '../../schema';
import { RIPARAZIONI_SIMULATE } from '../riparazioni';

export function DiagnosiElenco() {
  const prog = leggiProgressi();
  return (
    <main className="pagina">
      <Intestazione titolo="Diagnosi" sotto="Un cliente ti descrive un problema. Scegli i controlli, spendi poco, trova il guasto." />
      <div className="riquadro piccolo">
        <strong>Come si gioca.</strong> A ogni partita il guasto reale è estratto a caso tra quelli possibili. Ogni controllo costa soldi e tempo.
        Puoi cambiare pezzi a tentativi, ma i pezzi sbagliati costano molti punti. Quando sei sicuro, dichiara la diagnosi.
      </div>
      <ul className="elenco">
        {contenuti.casi.map((c) => {
          const p = prog.casi[c.id];
          return (
            <li key={c.id} className={RIPARAZIONI_SIMULATE[c.id] ? 'voce-con-azione' : undefined}>
              <Link to={`/diagnosi/${c.id}`} className="voce">
                <span>
                  <strong>{c.titolo}</strong>
                  <span className="piccolo smorzato">
                    {' '}difficoltà <Puntini n={c.difficolta} su={3} />
                  </span>
                </span>
                <span className="piccolo">
                  {p ? (
                    <>
                      <Stelle n={p.stelle} /> · guasti visti {p.guastiIncontrati.length}/{c.guastiPossibili.length}
                    </>
                  ) : (
                    <span className="smorzato">mai giocato</span>
                  )}
                </span>
              </Link>
              {RIPARAZIONI_SIMULATE[c.id] && (
                <Link to={`/simulatore?ripara=${c.id}`} className="btn btn-primario btn-simula" title={`Simula: ${RIPARAZIONI_SIMULATE[c.id].titolo}`}>Simula</Link>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}

export function PartitaPagina() {
  const { id } = useParams();
  const caso = id ? indici.casi.get(id) : undefined;
  if (!caso) return <main className="pagina"><p>Caso non trovato.</p></main>;
  return <Partita0 key={caso.id} caso={caso} />;
}

function Partita0({ caso }: { caso: Caso }) {
  // Solo in sviluppo: ?guasto=<id> forza il guasto estratto, per il collaudo di ogni guasto.
  const [cerca] = useSearchParams();
  const forzato = import.meta.env.DEV ? cerca.get('guasto') ?? undefined : undefined;
  const guastoForzato = forzato && caso.guastiPossibili.some((g) => g.guasto === forzato) ? forzato : undefined;
  const [p, setP] = useState<Partita>(() => nuovaPartita(caso, guastoForzato));
  const [conferma, setConferma] = useState<null | { tipo: 'controllo' | 'pezzo'; id: string }>(null);
  const [dichiarazione, setDichiarazione] = useState(false);
  const [registrata, setRegistrata] = useState(false);
  const { spesa, minuti } = spesaEMinuti(contenuti, p);

  useEffect(() => {
    if (p.stato === 'finita' && !registrata) {
      const pt = calcolaPunteggio(contenuti, p);
      registraCaso(caso.id, pt.punti, pt.stelle, p.guastoReale);
      setRegistrata(true);
    }
  }, [p, registrata, caso.id]);

  const ricomincia = () => {
    setP(nuovaPartita(caso));
    setRegistrata(false);
    window.scrollTo(0, 0);
  };

  if (p.stato === 'finita') return <FinePartita caso={caso} p={p} onRigioca={ricomincia} />;

  const ultimoPezzoSbagliato = p.sostituzioni.length > 0 && !p.sostituzioni[p.sostituzioni.length - 1].risolto;

  return (
    <main className="pagina partita">
      <Intestazione titolo={caso.titolo} indietro="/diagnosi" />
      <div className="contatori" aria-live="polite">
        <span>Spesa <strong>{Math.round(spesa)} €</strong></span>
        <span>Tempo <strong>{minuti} min</strong></span>
        <span>Controlli <strong>{p.controlli.length}</strong></span>
      </div>

      <section className="cliente">
        <h2>Il cliente dice</h2>
        <blockquote>{caso.racconto}</blockquote>
      </section>

      {caso.domandeCliente.length > 0 && (
        <section>
          <h2>Domande al cliente <span className="piccolo smorzato">(gratis)</span></h2>
          <ul className="domande">
            {caso.domandeCliente.map((d, i) => (
              <li key={i}>
                {p.domande.includes(i) ? (
                  <div className="dom-risposta">
                    <div className="smorzato">{d.domanda}</div>
                    <div>«{d.risposta}»</div>
                  </div>
                ) : (
                  <button className="btn btn-secondario btn-largo" onClick={() => setP(faiDomanda(p, i))}>{d.domanda}</button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.controlli.length > 0 && (
        <section>
          <h2>Diario di lavoro</h2>
          <ol className="diario">
            {p.controlli.map((x) => {
              const k = indici.controlli.get(x.controlloId)!;
              const e = k.esiti.find((y) => y.id === x.esitoId)!;
              return (
                <li key={x.controlloId} className={e.normale ? '' : 'anomalo'}>
                  <div className="piccolo smorzato">{k.nome}</div>
                  <div>{e.testo}</div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {ultimoPezzoSbagliato && (
        <div className="avviso avviso-pericolo" role="status">
          Il cliente torna dopo qualche giorno: «La mattina fa ancora lo stesso.» Il pezzo cambiato non era il problema.
        </div>
      )}

      <section>
        <h2>Controlli disponibili</h2>
        <ul className="controlli">
          {caso.controlliDisponibili
            .filter((cid) => !p.controlli.some((x) => x.controlloId === cid))
            .map((cid) => {
              const k = indici.controlli.get(cid)!;
              return (
                <li key={cid} className="controllo">
                  <div className="controllo-testa">
                    <strong>{k.nome}</strong>
                    {k.richiedeInstallatore && <span className="badge badge-gpl">installatore GPL</span>}
                  </div>
                  <div className="controllo-meta piccolo">
                    <Indicativo x={k.costo} /> · {k.minuti} min
                    {k.attrezzi.length > 0 && <> · {k.attrezzi.map((a) => indici.attrezzi.get(a)?.nome).join(', ')}</>}
                  </div>
                  <button className="btn" onClick={() => setConferma({ tipo: 'controllo', id: cid })}>Fai questo controllo</button>
                </li>
              );
            })}
        </ul>
      </section>

      <section>
        <h2>Cambia un pezzo a tentativi</h2>
        <p className="piccolo smorzato">Se il pezzo non era guasto paghi lo stesso e perdi 250 punti. Se era quello giusto il caso finisce, ma con al massimo 300 punti.</p>
        <div className="chip-riga">
          {caso.sostituzioniPossibili.map((rid) => {
            const r = indici.ricambi.get(rid)!;
            const fatto = p.sostituzioni.some((s) => s.ricambioId === rid);
            return (
              <button key={rid} className="chip" disabled={fatto} onClick={() => setConferma({ tipo: 'pezzo', id: rid })}>
                {r.nome} {fatto && '✓'}
              </button>
            );
          })}
        </div>
      </section>

      <div className="azione-fissa">
        <button className="btn btn-primario btn-largo" onClick={() => setDichiarazione(true)}>Dichiara la diagnosi</button>
      </div>

      {conferma && (
        <ConfermaAzione
          conferma={conferma}
          onAnnulla={() => setConferma(null)}
          onOk={() => {
            setP(conferma.tipo === 'controllo' ? eseguiControllo(contenuti, caso, p, conferma.id) : sostituisci(contenuti, p, conferma.id));
            setConferma(null);
          }}
        />
      )}
      {dichiarazione && (
        <Foglio titolo="Qual è il guasto?" onChiudi={() => setDichiarazione(false)}>
          <p className="piccolo smorzato">Hai una sola possibilità. Se sbagli, il caso finisce con 0 punti e puoi rigiocarlo con un nuovo guasto.</p>
          <ul className="elenco">
            {caso.guastiPossibili.map(({ guasto }) => (
              <li key={guasto}>
                <button className="voce" onClick={() => setP(dichiara(p, guasto))}>
                  <strong>{indici.guasti.get(guasto)?.nome}</strong>
                  <span aria-hidden>›</span>
                </button>
              </li>
            ))}
          </ul>
        </Foglio>
      )}
    </main>
  );
}

function ConfermaAzione({ conferma, onAnnulla, onOk }: { conferma: { tipo: 'controllo' | 'pezzo'; id: string }; onAnnulla: () => void; onOk: () => void }) {
  if (conferma.tipo === 'controllo') {
    const k = indici.controlli.get(conferma.id)!;
    return (
      <Foglio titolo={k.nome} onChiudi={onAnnulla}>
        <p><Testo>{k.cosaFai}</Testo></p>
        {k.richiedeInstallatore && <AvvisoBox id="gpl-installatore" />}
        {k.avvisi.map((a) => <AvvisoBox key={a} id={a} />)}
        <p className="piccolo">
          Costo <Indicativo x={k.costo} /> · {k.minuti} min
        </p>
        {k.attrezzi.length > 0 && (
          <ul className="piccolo">
            {k.attrezzi.map((a) => {
              const t = indici.attrezzi.get(a)!;
              return <li key={a}><strong>{t.nome}</strong>: {t.aCosaServe}</li>;
            })}
          </ul>
        )}
        <ElencoFonti ids={k.fonti} />
        <div className="riga-btn">
          <button className="btn btn-secondario" onClick={onAnnulla}>Annulla</button>
          <button className="btn btn-primario" onClick={onOk}>Fai il controllo</button>
        </div>
      </Foglio>
    );
  }
  const r = indici.ricambi.get(conferma.id)!;
  return (
    <Foglio titolo={`Cambiare: ${r.nome}?`} onChiudi={onAnnulla}>
      <p>Costo del pezzo <Indicativo x={r.costo} /> più {r.minutiLavoro} minuti di lavoro.</p>
      <p className="piccolo smorzato">Cambiare pezzi senza una prova è il modo più caro di fare diagnosi.</p>
      <div className="riga-btn">
        <button className="btn btn-secondario" onClick={onAnnulla}>Annulla</button>
        <button className="btn btn-pericolo" onClick={onOk}>Cambia il pezzo</button>
      </div>
    </Foglio>
  );
}

function FinePartita({ caso, p, onRigioca }: { caso: Caso; p: Partita; onRigioca: () => void }) {
  const pt = useMemo(() => calcolaPunteggio(contenuti, p), [p]);
  const g = indici.guasti.get(p.guastoReale)!;
  const titolo =
    p.esito === 'corretta' ? 'Diagnosi corretta!' : p.esito === 'risolto_tentativi' ? 'Risolto, ma a tentativi' : 'Diagnosi sbagliata';
  const fatti = new Set(p.controlli.map((x) => x.controlloId));
  return (
    <main className="pagina">
      <Intestazione titolo={titolo} indietro="/diagnosi" sotto={caso.titolo} />
      <div className={`riquadro esito-${p.esito}`}>
        <div className="punti">{pt.punti} <span className="piccolo">punti</span></div>
        <Stelle n={pt.stelle} />
        <div className="piccolo">Spesa {pt.spesa} € · {pt.minuti} minuti</div>
      </div>

      {p.esito === 'sbagliata' && p.diagnosi && (
        <p>Hai indicato: <strong>{indici.guasti.get(p.diagnosi)?.nome}</strong>.</p>
      )}

      <h2>Il guasto era: {g.nome}</h2>
      <p><Testo>{g.spiegazione}</Testo></p>
      <p><strong>Riparazione:</strong> <Testo>{g.riparazione}</Testo></p>
      {g.procedura && (
        <p><Link to={`/officina/${g.procedura}`}>Vai alla procedura in Officina ›</Link></p>
      )}
      {indici.componenti.get(g.componente) && (
        <p>
          <Link to={`/atlante/${indici.componenti.get(g.componente)!.sistema}`}>
            Vedi «{indici.componenti.get(g.componente)!.nome}» nell'Atlante ›
          </Link>
        </p>
      )}

      <h2>Punteggio</h2>
      <table className="tabella">
        <tbody>
          {pt.voci.map((v, i) => (
            <tr key={i}><td>{v.voce}</td><td className="num">{v.punti > 0 ? `+${v.punti}` : v.punti}</td></tr>
          ))}
          <tr className="totale"><td>Totale (minimo 0{p.esito === 'risolto_tentativi' ? ', massimo 300 a tentativi' : ''})</td><td className="num">{pt.punti}</td></tr>
        </tbody>
      </table>

      <h2>Il tuo percorso e quello consigliato</h2>
      <ol className="percorso">
        {caso.percorsoConsigliato.map((cid) => {
          const k = indici.controlli.get(cid)!;
          return (
            <li key={cid} className={fatti.has(cid) ? 'fatto' : ''}>
              {k.nome} {fatti.has(cid) && <span className="badge">fatto</span>}
            </li>
          );
        })}
      </ol>
      <p className="piccolo smorzato">Il buon meccanico si ferma quando un controllo indica il guasto e lo conferma, senza fare tutti gli altri.</p>

      <h2>Come avrebbe ragionato un buon meccanico</h2>
      <Paragrafi testo={caso.ragionamento} />
      <h3>Fonti</h3>
      <ElencoFonti ids={[...new Set([...g.fonti, ...caso.fonti])]} />

      <div className="riga-btn">
        <Link className="btn btn-secondario" to="/diagnosi">Elenco casi</Link>
        <button className="btn btn-primario" onClick={onRigioca}>Rigioca (nuovo guasto)</button>
      </div>
    </main>
  );
}
