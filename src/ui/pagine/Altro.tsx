import { useState } from 'react';
import { Link } from 'react-router-dom';
import { contenuti } from '../../contenuti';
import { azzeraProgressi } from '../../storage/progressi';
import { DatoTecnico, ElencoFonti, etichettaAffidabilita, Intestazione } from '../comuni';
import type { Affidabilita } from '../../schema';
import { CREDITI_MODELLO } from '../../sim3d/modelloGlb';

export function Altro() {
  const [azzerato, setAzzerato] = useState(false);
  return (
    <main className="pagina">
      <Intestazione titolo="Altro" />
      <ul className="elenco">
        <li><Link className="voce" to="/dati"><strong>Dati tecnici</strong><span aria-hidden>›</span></Link></li>
        <li><Link className="voce" to="/da-verificare"><strong>Da verificare sul manuale d'officina</strong><span aria-hidden>›</span></Link></li>
        <li><Link className="voce" to="/glossario"><strong>Glossario</strong><span aria-hidden>›</span></Link></li>
        <li><Link className="voce" to="/fonti"><strong>Fonti</strong><span aria-hidden>›</span></Link></li>
      </ul>
      <h2>Livelli di affidabilità</h2>
      <ul className="legenda">
        {(Object.keys(etichettaAffidabilita) as Affidabilita[]).map((a) => (
          <li key={a}><span className={`badge aff-${a}`}>{etichettaAffidabilita[a]}</span></li>
        ))}
        <li><span className="badge badge-ind">indicativo</span> stima didattica (costi, tempi): non è un dato tecnico</li>
      </ul>
      <h2>Crediti</h2>
      <p className="piccolo">
        Carrozzeria 3D: «<a href={CREDITI_MODELLO.url} target="_blank" rel="noreferrer">{CREDITI_MODELLO.titolo}</a>» di {CREDITI_MODELLO.autore}, licenza {CREDITI_MODELLO.licenza}, modificata per aprire le portiere. Vano motore: scansione personale.
      </p>
      <h2>Progressi</h2>
      <button
        className="btn btn-secondario"
        onClick={() => {
          if (window.confirm('Azzerare tutti i progressi salvati su questo dispositivo?')) {
            azzeraProgressi();
            setAzzerato(true);
          }
        }}
      >
        Azzera progressi
      </button>
      {azzerato && <p className="piccolo">Progressi azzerati.</p>}
    </main>
  );
}

export function DatiTecnici() {
  return (
    <main className="pagina">
      <Intestazione titolo="Dati tecnici" indietro="/altro" sotto="Tocca un valore per fonti, note e conflitti." />
      {contenuti.datiTecnici.map((d) => <DatoTecnico key={d.id} id={d.id} />)}
    </main>
  );
}

export function DaVerificare() {
  const lista = contenuti.datiTecnici.filter((d) => d.dato.affidabilita === 'da_verificare');
  return (
    <main className="pagina">
      <Intestazione titolo="Da verificare" indietro="/altro" sotto="Valori per cui non abbiamo una fonte affidabile per il tuo motore." />
      {lista.map((d) => <DatoTecnico key={d.id} id={d.id} />)}
    </main>
  );
}

export function Fonti() {
  return (
    <main className="pagina">
      <Intestazione titolo="Fonti" indietro="/altro" />
      <ElencoFonti ids={contenuti.fonti.map((f) => f.id)} />
    </main>
  );
}

export function Glossario() {
  const lista = [...contenuti.glossario].sort((a, b) => a.termine.localeCompare(b.termine, 'it'));
  return (
    <main className="pagina">
      <Intestazione titolo="Glossario" indietro="/altro" />
      <dl className="glossario">
        {lista.map((t) => (
          <div key={t.id}><dt>{t.termine}</dt><dd>{t.spiegazione}</dd></div>
        ))}
      </dl>
    </main>
  );
}
