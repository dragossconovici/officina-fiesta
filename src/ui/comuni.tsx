/** Componenti riusati in tutta l'app. */
import { Fragment, ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Affidabilita, Indicativo as TIndicativo, ValoreConFonte } from '../schema';
import { indici } from '../contenuti';

/* ---------- Finestra modale (foglio dal basso su telefono) ---------- */

export function Foglio({ titolo, onChiudi, children }: { titolo: string; onChiudi: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onChiudi();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onChiudi]);
  return (
    <div className="velo" onClick={onChiudi}>
      <div className="foglio" role="dialog" aria-modal="true" aria-label={titolo} onClick={(e) => e.stopPropagation()}>
        <div className="foglio-testa">
          <h3>{titolo}</h3>
          <button className="btn-icona" onClick={onChiudi} aria-label="Chiudi">✕</button>
        </div>
        <div className="foglio-corpo">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Testo con termini del glossario: [[id]] o [[id|testo mostrato]] ---------- */

export function Testo({ children }: { children: string }) {
  const [aperto, setAperto] = useState<string | null>(null);
  const parti = children.split(/(\[\[[^\]]+\]\])/g);
  const termine = aperto ? indici.glossario.get(aperto) : undefined;
  return (
    <>
      {parti.map((p, i) => {
        const m = p.match(/^\[\[([^|\]]+)(?:\|([^\]]+))?\]\]$/);
        if (!m) return <Fragment key={i}>{p}</Fragment>;
        const t = indici.glossario.get(m[1]);
        const mostrato = m[2] ?? t?.termine ?? m[1];
        return t ? (
          <button key={i} className="termine" onClick={() => setAperto(m[1])}>{mostrato}</button>
        ) : (
          <Fragment key={i}>{mostrato}</Fragment>
        );
      })}
      {termine && (
        <Foglio titolo={termine.termine} onChiudi={() => setAperto(null)}>
          <p>{termine.spiegazione}</p>
        </Foglio>
      )}
    </>
  );
}

export function Paragrafi({ testo }: { testo: string }) {
  return (
    <>
      {testo.split('\n\n').map((t, i) => (
        <p key={i}><Testo>{t}</Testo></p>
      ))}
    </>
  );
}

/* ---------- Valori con fonte ---------- */

export const etichettaAffidabilita: Record<Affidabilita, string> = {
  ufficiale: 'ufficiale',
  ufficiale_gen_prec: 'ufficiale (gen. precedente)',
  piu_fonti: 'confermato da più fonti',
  singola_fonte: 'singola fonte/forum',
  da_verificare: "da verificare sul manuale d'officina",
};

function formatta(v: number | { min: number; max: number } | string, unita?: string) {
  const n = (x: number) => x.toLocaleString('it-IT');
  const s = typeof v === 'string' ? v : typeof v === 'number' ? n(v) : `${n(v.min)}–${n(v.max)}`;
  return unita ? `${s} ${unita}` : s;
}

export function ElencoFonti({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return (
    <ul className="fonti">
      {ids.map((id) => {
        const f = indici.fonti.get(id);
        return (
          <li key={id}>
            {f ? (
              <a href={f.url} target="_blank" rel="noreferrer">{f.titolo}</a>
            ) : (
              id
            )}
            {f?.note && <div className="piccolo smorzato">{f.note}</div>}
          </li>
        );
      })}
    </ul>
  );
}

/** Valore tecnico con badge di affidabilità; tocca per fonti e conflitti. */
export function Valore({ dato, nome }: { dato: ValoreConFonte; nome: string }) {
  const [aperto, setAperto] = useState(false);
  const daVer = dato.affidabilita === 'da_verificare';
  return (
    <>
      <button className={`valore aff-${dato.affidabilita}`} onClick={() => setAperto(true)} aria-label={`${nome}: dettagli e fonti`}>
        <span className="valore-num">{daVer ? 'da verificare' : formatta(dato.valore!, dato.unita)}</span>
        <span className="badge">{daVer ? 'manuale d’officina' : etichettaAffidabilita[dato.affidabilita]}</span>
        {dato.conflitto && <span className="badge badge-conflitto">fonti in conflitto</span>}
      </button>
      {aperto && (
        <Foglio titolo={nome} onChiudi={() => setAperto(false)}>
          {daVer ? (
            <p><strong>Da verificare sul manuale d'officina.</strong> Non abbiamo un valore affidabile per il tuo motore.</p>
          ) : (
            <p className="grande"><strong>{formatta(dato.valore!, dato.unita)}</strong></p>
          )}
          <p><span className={`badge aff-${dato.affidabilita}`}>{etichettaAffidabilita[dato.affidabilita]}</span></p>
          {dato.nota && <p>{dato.nota}</p>}
          <ElencoFonti ids={dato.fonti} />
          {dato.conflitto && (
            <>
              <h4>Valori diversi trovati nelle fonti</h4>
              <ul className="conflitti">
                {dato.conflitto.map((a, i) => (
                  <li key={i}>
                    <strong>{formatta(a.valore, a.unita)}</strong>
                    {a.nota && <> — {a.nota}</>}
                    <ElencoFonti ids={a.fonti} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Foglio>
      )}
    </>
  );
}

export function DatoTecnico({ id }: { id: string }) {
  const d = indici.dati.get(id);
  if (!d) return null;
  return (
    <div className="riga-dato">
      <span className="riga-dato-nome">{d.nome}</span>
      <Valore dato={d.dato} nome={d.nome} />
    </div>
  );
}

export function costoTesto(x: TIndicativo) {
  const v = typeof x.valore === 'number' ? (x.valore === 0 ? 'gratis' : `${x.valore} ${x.unita}`) : `${x.valore.min}–${x.valore.max} ${x.unita}`;
  return v;
}

export function Indicativo({ x }: { x: TIndicativo }) {
  return (
    <span className="indicativo" title={x.nota}>
      {costoTesto(x)} <span className="badge badge-ind">indicativo</span>
    </span>
  );
}

/* ---------- Avvisi di sicurezza ---------- */

export function AvvisoBox({ id }: { id: string }) {
  const a = indici.avvisi.get(id);
  if (!a) return null;
  return (
    <div className={`avviso avviso-${a.livello}`} role="note">
      <strong>{a.livello === 'pericolo' ? '⚠ ' : '! '}{a.titolo}.</strong> {a.testo}
    </div>
  );
}

export function AvvisoCoppie() {
  return (
    <div className="avviso avviso-attenzione" role="note">
      <strong>! Verifica le coppie sul manuale d'officina prima di lavorare sull'auto vera.</strong>
    </div>
  );
}

export function Stelle({ n, su = 3 }: { n: number; su?: number }) {
  return (
    <span className="stelle" aria-label={`${n} stelle su ${su}`}>
      {'★'.repeat(n)}
      <span className="smorzato">{'★'.repeat(su - n)}</span>
    </span>
  );
}

export function Intestazione({ titolo, indietro, sotto }: { titolo: string; indietro?: string; sotto?: ReactNode }) {
  return (
    <header className="intestazione">
      {indietro && <Link className="indietro" to={indietro} aria-label="Indietro">‹</Link>}
      <div>
        <h1>{titolo}</h1>
        {sotto && <div className="sotto">{sotto}</div>}
      </div>
    </header>
  );
}

export function Puntini({ n, su }: { n: number; su: number }) {
  return (
    <span className="puntini" aria-label={`Difficoltà ${n} su ${su}`}>
      {Array.from({ length: su }, (_, i) => (
        <span key={i} className={i < n ? 'pieno' : ''} />
      ))}
    </span>
  );
}
