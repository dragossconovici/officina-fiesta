import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { contenuti, indici, svg } from '../../contenuti';
import { AvvisoBox, DatoTecnico, Foglio, Intestazione, Testo } from '../comuni';
import type { Componente } from '../../schema';

const statoTesto = { completo: '', parziale: 'in parte', in_costruzione: 'in arrivo' } as const;

export function Atlante() {
  return (
    <main className="pagina">
      <Intestazione titolo="Atlante" sotto="I sistemi della tua Fiesta. Tocca un sistema e poi i suoi componenti." />
      <ul className="elenco">
        {contenuti.sistemi.map((s) => (
          <li key={s.id}>
            <Link to={`/atlante/${s.id}`} className={`voce ${s.stato === 'in_costruzione' ? 'voce-spenta' : ''}`}>
              <span>
                <strong>{s.nome}</strong>
                {s.soloInstallatore && <span className="badge badge-gpl">solo installatore</span>}
              </span>
              <span className="smorzato piccolo">
                {s.componenti.length ? `${s.componenti.length} componenti` : ''} {statoTesto[s.stato]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

function SchedaComponente({ k, onApri }: { k: Componente; onApri: (id: string) => void }) {
  const casi = contenuti.casi.filter((c) =>
    c.guastiPossibili.some((g) => indici.guasti.get(g.guasto)?.componente === k.id),
  );
  return (
    <div className="scheda">
      {k.soloInstallatore && <AvvisoBox id="gpl-installatore" />}
      <h4>Cosa fa</h4>
      <p><Testo>{k.cosaFa}</Testo></p>
      <h4>Come si rompe</h4>
      <p><Testo>{k.comeSiRompe}</Testo></p>
      {k.sintomi.length > 0 && (
        <>
          <h4>Sintomi che può dare</h4>
          <ul>{k.sintomi.map((s) => <li key={s}>{indici.sintomi.get(s)?.descrizione}</li>)}</ul>
        </>
      )}
      {k.collegatoA.length > 0 && (
        <>
          <h4>Collegato a</h4>
          <div className="chip-riga">
            {k.collegatoA.map((id) => (
              <button key={id} className="chip" onClick={() => onApri(id)}>{indici.componenti.get(id)?.nome}</button>
            ))}
          </div>
        </>
      )}
      {k.datiTecnici.length > 0 && (
        <>
          <h4>Dati tecnici</h4>
          {k.datiTecnici.map((d) => <DatoTecnico key={d} id={d} />)}
        </>
      )}
      {(k.procedure.length > 0 || casi.length > 0) && (
        <>
          <h4>Vai a</h4>
          <div className="chip-riga">
            {k.procedure.map((p) => (
              <Link key={p} className="chip chip-link" to={`/officina/${p}`}>Officina: {indici.procedure.get(p)?.titolo}</Link>
            ))}
            {casi.map((c) => (
              <Link key={c.id} className="chip chip-link" to={`/diagnosi/${c.id}`}>Diagnosi: {c.titolo}</Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function SistemaPagina() {
  const { id } = useParams();
  const s = id ? indici.sistemi.get(id) : undefined;
  const [aperto, setAperto] = useState<string | null>(null);
  const contenitore = useRef<HTMLDivElement>(null);

  // rende cliccabili/raggiungibili da tastiera i gruppi dell'SVG che corrispondono a componenti
  useEffect(() => {
    const el = contenitore.current;
    if (!el || !s) return;
    for (const k of s.componenti) {
      const comp = indici.componenti.get(k);
      const g = comp?.svgId ? el.querySelector<SVGGElement>(`#${CSS.escape(comp.svgId)}`) : null;
      if (g) {
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', comp!.nome);
        g.dataset.comp = comp!.id;
      }
    }
  }, [s]);

  if (!s) return <main className="pagina"><p>Sistema non trovato.</p></main>;
  const k = aperto ? indici.componenti.get(aperto) : undefined;
  const apriDaEvento = (t: EventTarget | null) => {
    const g = (t as Element | null)?.closest?.('[data-comp]') as HTMLElement | null;
    if (g?.dataset.comp) setAperto(g.dataset.comp);
  };

  return (
    <main className="pagina">
      <Intestazione titolo={s.nome} indietro="/atlante" />
      <p><Testo>{s.descrizione}</Testo></p>
      {s.avvisi.length === 1 && <AvvisoBox id={s.avvisi[0]} />}
      {s.avvisi.length > 1 && (
        <details className="avvisi-gruppo">
          <summary>⚠ Sicurezza: {s.avvisi.length} avvisi da leggere prima di lavorare</summary>
          {s.avvisi.map((a) => <AvvisoBox key={a} id={a} />)}
        </details>
      )}
      {s.svg && svg[s.svg] && (
        <>
          <div
            ref={contenitore}
            className="schema"
            onClick={(e) => apriDaEvento(e.target)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && apriDaEvento(e.target)}
            dangerouslySetInnerHTML={{ __html: svg[s.svg] }}
          />
          <p className="piccolo smorzato">Schema semplificato, non in scala. Tocca un componente.</p>
        </>
      )}
      {s.componenti.length > 0 ? (
        <>
          <h2>Componenti</h2>
          <ul className="elenco">
            {s.componenti.map((cid) => (
              <li key={cid}>
                <button className="voce" onClick={() => setAperto(cid)}>
                  <strong>{indici.componenti.get(cid)?.nome}</strong>
                  <span aria-hidden>›</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="smorzato">Questo sistema arriverà nella prossima versione.</p>
      )}
      {s.stato === 'parziale' && <p className="piccolo smorzato">Sistema descritto solo in parte: per ora ci sono i componenti che servono ai casi di diagnosi.</p>}
      {k && (
        <Foglio titolo={k.nome} onChiudi={() => setAperto(null)}>
          <SchedaComponente k={k} onApri={setAperto} />
        </Foglio>
      )}
    </main>
  );
}
