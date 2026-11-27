import { useEffect, useReducer, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ATTREZZI, COPPIA_CANDELE, punteggio, riduci, statoIniziale, suggerimento, type Azione, type Pezzo, type StatoSim } from '../../sim/candele';
import { ScenaOfficina, type DatiGuida, type NomeVista } from '../../sim3d/scena';
import { descriviPezzo } from '../../sim3d/schedePezzi';
import { RIPARAZIONI_SIMULATE } from '../riparazioni';
import { indici } from '../../contenuti';
import { AvvisoBox, DatoTecnico } from '../comuni';
import { registraProcedura } from '../../storage/progressi';

function CandelaDisegno({ usurata }: { usurata: boolean }) {
  // Disegno ravvicinato degli elettrodi
  return (
    <svg viewBox="0 0 160 120" className="disegno-candela" role="img" aria-label={usurata ? 'Elettrodi consumati' : 'Elettrodi nuovi'}>
      <rect x="55" y="10" width="50" height="40" rx="6" className="dc-metallo" />
      <rect x="66" y="50" width="28" height="30" className="dc-filetto" />
      <rect x={usurata ? 76 : 77} y="80" width={usurata ? 8 : 6} height="18" rx={usurata ? 4 : 1} className="dc-centrale" />
      <path d={usurata ? 'M94 80 v26 h-14' : 'M94 80 v24 h-14'} className="dc-massa" />
      <text x="80" y="116" textAnchor="middle" className="dc-testo">{usurata ? 'distanza aumentata, spigoli arrotondati' : 'spigoli netti'}</text>
    </svg>
  );
}

const riduciConReset = (s: StatoSim, a: Azione | { tipo: 'ricomincia' }) => (a.tipo === 'ricomincia' ? statoIniziale() : riduci(s, a));
const tempo = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

export function Simulatore() {
  const [cerca] = useSearchParams();
  const naviga = useNavigate();
  const idCaso = cerca.get('ripara');
  const riparazione = idCaso ? RIPARAZIONI_SIMULATE[idCaso] : undefined;
  const inRiparazione = !!riparazione;
  const [stato, invia] = useReducer(riduciConReset, undefined, statoIniziale);
  const [guida, setGuida] = useState<DatiGuida | null>(null);
  const [esitoProva, setEsitoProva] = useState<null | 'completato' | 'interrotto'>(null);
  const provaAttiva = useRef(false);
  const giroFatto = useRef(false);
  const contenitore = useRef<HTMLDivElement>(null);
  const scena = useRef<ScenaOfficina | null>(null);
  const [tooltip, setTooltip] = useState<{ nome: string; x: number; y: number; cosaFa: string | null } | null>(null);
  const [aiuto, setAiuto] = useState(true);
  const [nm, setNm] = useState(10);
  const [webglOk, setWebglOk] = useState(true);
  const diarioRef = useRef<HTMLOListElement>(null);
  const registrato = useRef(false);

  useEffect(() => {
    if (!contenitore.current) return;
    try {
      scena.current = new ScenaOfficina(
        contenitore.current,
        (p: Pezzo) => invia({ tipo: 'clic', pezzo: p }),
        (nome, x, y, pezzo) => setTooltip(nome ? { nome, x, y, cosaFa: descriviPezzo(pezzo) } : null),
        (d) => {
          setGuida(d);
          if (d && provaAttiva.current && d.giri >= 1 && !giroFatto.current) {
            giroFatto.current = true;
            scena.current?.scendi();
          } else if (!d && provaAttiva.current) {
            provaAttiva.current = false;
            setEsitoProva(giroFatto.current ? 'completato' : 'interrotto');
          }
        },
      );
      if (import.meta.env.DEV) Object.assign(window, { __scena: scena.current, __invia: invia });
    } catch {
      setWebglOk(false);
    }
    return () => scena.current?.distruggi();
  }, []);

  // entrando o uscendo da una riparazione si resta nel capannone, con il lavoro azzerato
  useEffect(() => {
    invia({ tipo: 'ricomincia' });
    registrato.current = false;
    provaAttiva.current = false;
    setEsitoProva(null);
    setGuida(null);
    scena.current?.impostaModalita(inRiparazione ? 'riparazione' : 'libera');
  }, [inRiparazione]);

  useEffect(() => {
    scena.current?.aggiorna(stato);
  }, [stato]);

  useEffect(() => {
    diarioRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }, [stato.diario.length]);

  useEffect(() => {
    if (stato.avviato && !registrato.current) {
      registrato.current = true;
      registraProcedura('sostituzione-candele', punteggio(stato));
    }
  }, [stato]);

  // vista automatica sul vano quando si apre il cofano
  const cofanoPrima = useRef(false);
  useEffect(() => {
    if (inRiparazione && stato.cofanoAperto && !cofanoPrima.current) scena.current?.vistaAutomatica('vano');
    cofanoPrima.current = stato.cofanoAperto;
  }, [stato.cofanoAperto, inRiparazione]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'Escape') {
        if (scena.current?.inGuida) scena.current.scendi();
        else if (!inRiparazione) naviga('/');
        return;
      }
      if (!inRiparazione || scena.current?.inGuida) return;
      const a = ATTREZZI.find((x) => x.tasto === e.key);
      if (a) invia({ tipo: 'attrezzo', attrezzo: a.id });
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [inRiparazione, naviga]);

  const vista = (v: NomeVista) => scena.current?.vista(v);
  const r = stato.richiesta;
  const ricomincia = () => {
    invia({ tipo: 'ricomincia' });
    registrato.current = false;
    setEsitoProva(null);
    scena.current?.impostaModalita('riparazione');
  };
  const esciRiparazione = () => naviga('/simulatore', { replace: true });
  const giroDiProva = () => {
    provaAttiva.current = true;
    giroFatto.current = false;
    setEsitoProva(null);
    scena.current?.sali({ difetto: stato.avviato?.esito === 'problemi' });
  };
  const hudLavoro = inRiparazione && !guida;

  return (
    <div className="sim">
      <div className="sim-tela" ref={contenitore} />
      {!webglOk && <div className="sim-errore">Il tuo browser non supporta la grafica 3D (WebGL). Prova con Chrome, Edge o Firefox aggiornati.</div>}
      {tooltip && !guida && (
        <div className="sim-scheda" style={{ left: Math.min(tooltip.x + 14, window.innerWidth - 300), top: Math.min(tooltip.y + 12, window.innerHeight - 100) }}>
          <strong>{tooltip.nome}</strong>
          {tooltip.cosaFa && <span>{tooltip.cosaFa}</span>}
        </div>
      )}
      {guida && (
        <div className="sim-tachimetro">
          <div className="sim-contagiri" aria-hidden><i style={{ width: `${Math.min(100, (guida.giriMotore / 6500) * 100)}%` }} className={guida.giriMotore > 5900 ? 'rosso' : ''} /></div>
          <span className="sim-marcia">{guida.marcia < 0 ? 'R' : guida.marcia === 0 ? 'N' : guida.marcia}{guida.automatico ? ' A' : ''}</span>
          <b>{Math.round(guida.kmh)}</b> km/h
          <small>{guida.prova ? 'Giro di prova · ' : ''}{tempo(guida.tempoGiro)}{guida.ultimoGiro !== null ? ` · ultimo ${tempo(guida.ultimoGiro)}` : ''}</small>
        </div>
      )}
      {hudLavoro && <>

      <header className="sim-testa">
        <button className="sim-esci-rip" onClick={esciRiparazione}>Esci dalla riparazione</button>
        <div>
          <strong>Riparazione · {riparazione?.titolo}</strong>
          <span className="sim-stato">
            Motore: {stato.motoreCaldo ? <b className="caldo">caldo</b> : 'freddo'} · Chiave: {stato.chiaveNelQuadro ? <b className="caldo">nel quadro</b> : 'tolta'} · Candele nuove: {stato.candeleNuoveRimaste}
          </span>
        </div>
        <label className="sim-aiuto"><input type="checkbox" checked={aiuto} onChange={(e) => setAiuto(e.target.checked)} /> Aiuto</label>
      </header>

      {aiuto && <div className="sim-obiettivo">→ {suggerimento(stato)}</div>}

      <aside className="sim-attrezzi" aria-label="Attrezzi">
        <h3>Attrezzo in mano</h3>
        {ATTREZZI.map((a) => (
          <button key={a.id} className={stato.attrezzo === a.id ? 'attivo' : ''} onClick={() => invia({ tipo: 'attrezzo', attrezzo: a.id })} title={indici.attrezzi.get(a.id)?.aCosaServe}>
            <kbd>{a.tasto}</kbd> {a.nome}
          </button>
        ))}
        <p className="sim-nota">Scegli l'attrezzo, poi clicca il pezzo. Trascina per ruotare, rotella per lo zoom, tasto destro per spostarti.</p>
        <p className="sim-nota"><strong>Visuale libera:</strong> <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> per muoverti, <kbd>Q</kbd> giù, <kbd>E</kbd> su, <kbd>Shift</kbd> più veloce. Trascina per guardarti attorno. I pulsanti delle viste riportano alla rotazione normale.</p>
      </aside>

      <aside className="sim-diario" aria-label="Diario di lavoro">
        <h3>Diario</h3>
        <ol ref={diarioRef}>
          {stato.diario.map((v) => <li key={v.t} className={`v-${v.tipo}`}>{v.testo}</li>)}
        </ol>
        <div className="sim-errori-conteggio">Errori: {stato.errori.length} · Punteggio attuale: {punteggio(stato)}/100</div>
      </aside>

      <nav className="sim-comandi">
        <button onClick={() => vista('esterno')}>Vista auto</button>
        <button onClick={() => vista('vano')}>Vano motore</button>
        <button onClick={() => vista('banco')}>Banco</button>
        <span className="sep" />
        <button onClick={() => invia({ tipo: 'chiave' })}>{stato.chiaveNelQuadro ? 'Togli la chiave' : 'Metti la chiave'}</button>
        <button onClick={() => invia({ tipo: 'aspetta' })} disabled={!stato.motoreCaldo}>Aspetta che si raffreddi</button>
        <button className="primario" onClick={() => invia({ tipo: 'avvia' })}>Avvia il motore</button>
      </nav>
      </>}

      {hudLavoro && r?.tipo === 'coppia' && (
        <div className="sim-modale">
          <div className="sim-finestra">
            <h3>Chiave dinamometrica · cilindro {r.cilindro}</h3>
            <p>Imposta la coppia sulla chiave, poi stringi finché fa clic.</p>
            <DatoTecnico id="coppia-candele" />
            <div className="sim-coppia">
              <input type="range" min={5} max={40} value={nm} onChange={(e) => setNm(Number(e.target.value))} aria-label="Coppia in newton-metro" />
              <output>{nm} Nm</output>
            </div>
            <div className="riga-btn">
              <button className="btn btn-secondario" onClick={() => invia({ tipo: 'chiudi-richiesta' })}>Annulla</button>
              <button className="btn btn-primario" onClick={() => invia({ tipo: 'coppia', cilindro: r.cilindro, nm })}>Stringi</button>
            </div>
          </div>
        </div>
      )}

      {hudLavoro && r?.tipo === 'distanza' && (
        <div className="sim-modale">
          <div className="sim-finestra">
            <h3>Spessimetro sulle candele nuove</h3>
            <p>Le candele arrivano pre-regolate: lo spessimetro a filo passa a <strong>1,3 mm</strong>.</p>
            <DatoTecnico id="distanza-elettrodi-candele" />
            <p className="piccolo">Il valore giusto per il tuo motore è in conflitto tra le fonti. Con il GPL i forum consigliano distanze più piccole.</p>
            <div className="riga-btn">
              <button className="btn btn-secondario" onClick={() => invia({ tipo: 'distanza', scelta: 'lascia' })}>Lascia 1,3 mm</button>
              <button className="btn btn-primario" onClick={() => invia({ tipo: 'distanza', scelta: 'regola' })}>Regola a 1,2 mm</button>
            </div>
          </div>
        </div>
      )}

      {hudLavoro && r?.tipo === 'ispezione' && (
        <div className="sim-modale" onClick={() => invia({ tipo: 'chiudi-richiesta' })}>
          <div className="sim-finestra" onClick={(e) => e.stopPropagation()}>
            <h3>Candele vecchie, da vicino</h3>
            <div className="sim-confronto">
              <figure><CandelaDisegno usurata /><figcaption>La tua candela vecchia</figcaption></figure>
              <figure><CandelaDisegno usurata={false} /><figcaption>Una candela nuova</figcaption></figure>
            </div>
            <p>L'elettrodo centrale è arrotondato e la distanza è aumentata: servono più volt per far saltare la scintilla, soprattutto a freddo e con il GPL. Erano proprio da cambiare.</p>
            <div className="riga-btn"><button className="btn btn-primario" onClick={() => invia({ tipo: 'chiudi-richiesta' })}>Chiudi</button></div>
          </div>
        </div>
      )}

      {hudLavoro && stato.avviato && !esitoProva && (
        <div className="sim-modale">
          <div className="sim-finestra sim-risultato">
            <h3>{stato.avviato.esito === 'perfetto' ? 'Il motore gira bene!' : 'Il motore parte, ma…'}</h3>
            <div className="punti">{punteggio(stato)} <span className="piccolo">/ 100</span></div>
            {stato.avviato.descrizione.map((d, i) => <p key={i}>{d}</p>)}
            {stato.errori.length > 0 && (
              <>
                <h4>Errori commessi</h4>
                <ul>{stato.errori.map((e) => <li key={e.id}>{e.testo} <span className="smorzato">(−{e.penalita})</span></li>)}</ul>
              </>
            )}
            <AvvisoBox id="motore-freddo" />
            <p className="piccolo smorzato">Nella realtà verifica sempre le coppie sul manuale d'officina prima di lavorare sull'auto vera.</p>
            <div className="riga-btn">
              <Link className="btn btn-secondario" to="/officina/sostituzione-candele">Scheda della procedura</Link>
              <button className="btn btn-secondario" onClick={ricomincia}>Rifai il lavoro</button>
              <button className="btn btn-primario" onClick={giroDiProva}>Fai il giro di prova</button>
            </div>
          </div>
        </div>
      )}

      {hudLavoro && stato.avviato && esitoProva && (
        <div className="sim-modale">
          <div className="sim-finestra sim-risultato">
            <h3>{esitoProva === 'interrotto' ? 'Giro di prova interrotto' : stato.avviato.esito === 'perfetto' ? 'Prova superata' : 'La prova ha trovato un problema'}</h3>
            {esitoProva === 'interrotto'
              ? <p>Sei sceso prima del traguardo: per controllare il lavoro serve un giro completo.</p>
              : stato.avviato.esito === 'perfetto'
                ? <p>Il motore ha tirato in modo regolare per tutto il giro, senza vuoti né strappi.</p>
                : <><p>In accelerazione il motore perde colpi. Il lavoro va ricontrollato:</p><ul>{stato.avviato.descrizione.map((d, i) => <li key={i}>{d}</li>)}</ul></>}
            <div className="riga-btn">
              <button className="btn btn-secondario" onClick={esitoProva === 'interrotto' ? giroDiProva : ricomincia}>{esitoProva === 'interrotto' ? 'Riprova il giro' : 'Rifai il lavoro'}</button>
              <button className="btn btn-primario" onClick={esciRiparazione}>Torna in officina</button>
            </div>
          </div>
        </div>
      )}
      <span hidden>{COPPIA_CANDELE}</span>
    </div>
  );
}
