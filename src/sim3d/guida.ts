/**
 * Fisica di guida della Fiesta: logica pura, senza grafica.
 * Modello a tre gradi di libertà (avanzamento, deriva, imbardata) con gomme per asse, trasferimento
 * di carico, trazione anteriore, motore con curva di coppia e cambio a 5 marce.
 *
 * Dati del veicolo (1.25 Duratec 82 CV): 60 kW, 114 Nm (RICERCA.md); rapporti e coppia finale dalla
 * scheda Ford del 2008; massa, 0-100 (13,3 s) e velocità massima (168 km/h) da banche dati.
 * Gomme, aerodinamica e inerzie sono stime tarate per riprodurre quelle prestazioni.
 */
import * as THREE from 'three';

export const CAPANNONE = { mezzaX: 42, mezzaZ: 27, altezza: 13, mezzaPorta: 8, altezzaPorta: 6.5 };
/** Recinto del terreno esterno. */
export const MONDO = { x0: -272, x1: 72, z0: -108, z1: 108 };
export const LARGHEZZA_PISTA = 11;

/** Linea centrale del circuito all'aperto (x, z): il rettilineo passa davanti al portone del capannone. */
const PUNTI_PISTA: [number, number][] = [
  [-72, 0], [-72, 40], [-86, 66], [-122, 76], [-162, 68], [-202, 76], [-238, 60], [-252, 22],
  [-238, -14], [-206, -26], [-172, -16], [-146, -30], [-150, -62], [-126, -86], [-92, -80], [-73, -50],
];

export const CURVA_PISTA = new THREE.CatmullRomCurve3(
  PUNTI_PISTA.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal',
);

const CAMPIONI = CURVA_PISTA.getSpacedPoints(480).slice(0, -1);

/** Banco, carrello e pareti: l'auto non ci passa attraverso. */
const OSTACOLI: { x0: number; x1: number; z0: number; z1: number }[] = [
  { x0: -2.25, x1: -0.55, z0: 2.2, z1: 3.0 },
  { x0: 0.8, x1: 1.6, z0: 2.5, z1: 3.1 },
  { x0: -CAPANNONE.mezzaX - 0.3, x1: CAPANNONE.mezzaX + 0.3, z0: -CAPANNONE.mezzaZ - 0.3, z1: -CAPANNONE.mezzaZ + 0.3 },
  { x0: -CAPANNONE.mezzaX - 0.3, x1: CAPANNONE.mezzaX + 0.3, z0: CAPANNONE.mezzaZ - 0.3, z1: CAPANNONE.mezzaZ + 0.3 },
  { x0: CAPANNONE.mezzaX - 0.3, x1: CAPANNONE.mezzaX + 0.3, z0: -CAPANNONE.mezzaZ, z1: CAPANNONE.mezzaZ },
  { x0: -CAPANNONE.mezzaX - 0.3, x1: -CAPANNONE.mezzaX + 0.3, z0: -CAPANNONE.mezzaZ, z1: -CAPANNONE.mezzaPorta },
  { x0: -CAPANNONE.mezzaX - 0.3, x1: -CAPANNONE.mezzaX + 0.3, z0: CAPANNONE.mezzaPorta, z1: CAPANNONE.mezzaZ },
];

/* Veicolo */
const MASSA = 1100;
const G = 9.81;
const PASSO = 2.49;
const CG_ANT = 1.0; // baricentro dall'asse anteriore: la trazione anteriore pesa davanti
const CG_POST = PASSO - CG_ANT;
const H_CG = 0.55;
const INERZIA = 1650;
const RAGGIO = 0.29;
const CDA = 0.74;
const ARIA = 1.2;
const CRR = 0.012;
const STERZO_MAX = 0.6;

/* Trasmissione */
const RAPPORTI = [3.583, 1.926, 1.281, 0.951, 0.756];
const RETRO = 3.615;
const FINALE = 4.56;
const RENDIMENTO = 0.92;
const MINIMO = 820;
const LIMITATORE = 6500;
const INERZIA_MOTORE = 0.14;
const DURATA_CAMBIO = 0.28;
const CURVA_COPPIA: [number, number][] = [[800, 62], [1500, 84], [2000, 95], [3000, 106], [4100, 114], [5000, 108], [6000, 95.5], [6500, 84]];

const SOTTOPASSO = 1 / 240;
const META_AUTO = 1.05;

export interface ComandiGuida {
  gas: boolean;
  freno: boolean;
  sinistra: boolean;
  destra: boolean;
  mano: boolean;
}

export interface StatoGuida {
  x: number;
  z: number;
  /** 0 = muso verso -x; positivo = verso sinistra. */
  rotta: number;
  /** Velocità in avanti (m/s). */
  v: number;
  /** Velocità laterale (m/s). */
  vl: number;
  imbardata: number;
  sterzo: number;
  /** -1 retro, 0 folle, 1..5. */
  marcia: number;
  automatico: boolean;
  giriMotore: number;
  farfalla: number;
  pressioneFreno: number;
  cambio: number;
  avviamento: number;
  ax: number;
  ay: number;
  rollio: number;
  vRollio: number;
  beccheggio: number;
  vBeccheggio: number;
  /** 0..1: quanto le gomme stanno slittando. */
  slittamento: number;
  suErba: boolean;
  tempo: number;
  settore: number;
  giri: number;
  tempoGiro: number;
  ultimoGiro: number | null;
  urto: number;
  resto: number;
}

export function statoGuida(x = 0, z = 0, rotta = 0): StatoGuida {
  return {
    x, z, rotta, v: 0, vl: 0, imbardata: 0, sterzo: 0, marcia: 1, automatico: false, giriMotore: 0, farfalla: 0,
    pressioneFreno: 0, cambio: 0, avviamento: 0.95, ax: 0, ay: 0, rollio: 0, vRollio: 0, beccheggio: 0, vBeccheggio: 0,
    slittamento: 0, suErba: false, tempo: 0, settore: 0, giri: 0, tempoGiro: 0, ultimoGiro: null, urto: 0, resto: 0,
  };
}

/** Punto della griglia di partenza. */
export function partenza(): StatoGuida {
  const p = CURVA_PISTA.getPointAt(0.985);
  const t = CURVA_PISTA.getTangentAt(0.985);
  return statoGuida(p.x, p.z, Math.atan2(t.z, -t.x));
}

/** Quanto si è avanti sul giro (0..1) e distanza dalla linea centrale. */
export function suPista(x: number, z: number) {
  let migliore = 0, d2 = Infinity;
  CAMPIONI.forEach((p, i) => {
    const q = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (q < d2) { d2 = q; migliore = i; }
  });
  return { u: migliore / CAMPIONI.length, distanza: Math.sqrt(d2) };
}

/** Riporta l'auto sul punto di pista più vicino, nel verso giusto. */
export function rimettiInPista(s: StatoGuida) {
  const { u } = suPista(s.x, s.z);
  const p = CURVA_PISTA.getPointAt(u);
  const t = CURVA_PISTA.getTangentAt(u);
  s.x = p.x;
  s.z = p.z;
  s.rotta = Math.atan2(t.z, -t.x);
  s.v = s.vl = s.imbardata = s.sterzo = 0;
  s.marcia = 1;
}

const rapporto = (m: number) => (m === 0 ? 0 : m < 0 ? -RETRO * FINALE : RAPPORTI[m - 1] * FINALE);
const giriDa = (v: number, m: number) => (v / RAGGIO) * rapporto(m) * (30 / Math.PI);

function coppiaPiena(rpm: number) {
  const c = CURVA_COPPIA;
  if (rpm <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) {
    if (rpm <= c[i][0]) return c[i - 1][1] + ((c[i][1] - c[i - 1][1]) * (rpm - c[i - 1][0])) / (c[i][0] - c[i - 1][0]);
  }
  return c[c.length - 1][1];
}

/** Cambia marcia di un passo. Rifiuta le scalate che farebbero fuori giri il motore. */
export function cambiaMarcia(s: StatoGuida, verso: 1 | -1) {
  const nuova = s.marcia + verso;
  if (nuova > 5 || nuova < -1) return false;
  if (nuova === -1 && s.v > 1) return false;
  if (nuova > 0 && s.marcia <= 0 && s.v < -1) return false;
  if (nuova > 0 && giriDa(s.v, nuova) > LIMITATORE + 250) return false;
  s.marcia = nuova;
  s.cambio = DURATA_CAMBIO;
  return true;
}

function cambioAutomatico(s: StatoGuida, gas: boolean) {
  if (!s.automatico || s.cambio > 0 || s.marcia < 1) return;
  const sali = gas ? 5900 : 2600;
  const scendi = gas ? 2300 : 1300;
  if (s.giriMotore > sali && s.marcia < 5) cambiaMarcia(s, 1);
  else if (s.giriMotore < scendi && s.marcia > 1 && giriDa(s.v, s.marcia - 1) < 5600) cambiaMarcia(s, -1);
}

/** Forza laterale normalizzata della gomma in funzione dell'angolo di deriva. */
const gomma = (alfa: number) => Math.sin(1.6 * Math.atan(10 * alfa));

function urti(s: StatoGuida) {
  let colpo = false;
  const x = THREE.MathUtils.clamp(s.x, MONDO.x0 + 2, MONDO.x1 - 2), z = THREE.MathUtils.clamp(s.z, MONDO.z0 + 2, MONDO.z1 - 2);
  if (x !== s.x || z !== s.z) { s.x = x; s.z = z; colpo = true; }
  for (const o of OSTACOLI) {
    if (s.x < o.x0 - META_AUTO || s.x > o.x1 + META_AUTO || s.z < o.z0 - META_AUTO || s.z > o.z1 + META_AUTO) continue;
    const spinte = [o.x0 - META_AUTO - s.x, o.x1 + META_AUTO - s.x, o.z0 - META_AUTO - s.z, o.z1 + META_AUTO - s.z];
    let k = 0;
    spinte.forEach((d, i) => { if (Math.abs(d) < Math.abs(spinte[k])) k = i; });
    if (k < 2) s.x += spinte[k]; else s.z += spinte[k];
    colpo = true;
  }
  if (colpo) {
    s.urto = Math.max(s.urto, Math.min(1, Math.hypot(s.v, s.vl) / 12));
    s.v *= -0.22;
    s.vl *= 0.3;
    s.imbardata *= 0.3;
  }
}

/** Dentro la recinzione è tutto asfalto (piazzale e pista): l'erba resta solo fuori, dove l'auto non arriva. */
function superficieDura(s: StatoGuida, _distanza: number) {
  return s.x >= MONDO.x0 && s.x <= MONDO.x1 && s.z >= MONDO.z0 && s.z <= MONDO.z1;
}

function sottopasso(s: StatoGuida, c: ComandiGuida, h: number, difetto: boolean) {
  const mu = s.suErba ? 0.55 : 0.95;
  const velocita = Math.hypot(s.v, s.vl);

  /* sterzo: da tastiera arriva graduale e si riduce con la velocità, come farebbe una mano */
  const limite = Math.min(STERZO_MAX, Math.atan((PASSO * mu * G * 1.12) / Math.max(1, s.v * s.v)) + 0.03);
  const voluto = ((c.sinistra ? 1 : 0) - (c.destra ? 1 : 0)) * limite;
  const rata = voluto === 0 ? 1.5 : 0.95;
  s.sterzo += THREE.MathUtils.clamp(voluto - s.sterzo, -rata * h, rata * h);

  /* pedali */
  s.farfalla += THREE.MathUtils.clamp((c.gas ? 1 : 0) - s.farfalla, -7 * h, 5 * h);
  s.pressioneFreno += THREE.MathUtils.clamp((c.freno ? 1 : 0) - s.pressioneFreno, -7 * h, 4.5 * h);

  /* motore e frizione */
  let coppia = 0;
  if (s.avviamento > 0) {
    s.avviamento -= h;
    s.giriMotore = s.avviamento > 0 ? 240 : MINIMO + 450;
  } else {
    const cambiando = s.cambio > 0;
    if (cambiando) s.cambio -= h;
    const f = cambiando ? 0 : s.farfalla;
    const carburante = difetto ? 0.62 + 0.38 * Math.max(0, Math.sin(s.tempo * 23) * Math.sin(s.tempo * 3.7)) : 1;
    const taglio = s.giriMotore >= LIMITATORE;
    const piena = taglio ? 0 : coppiaPiena(s.giriMotore) * carburante;
    const attrito = 9 + s.giriMotore / 260;
    const minimoAiuto = s.giriMotore < MINIMO ? (MINIMO - s.giriMotore) * 0.14 : 0;
    const motore = piena * f - attrito * (1 - f) + minimoAiuto;
    const cinematici = giriDa(s.v, s.marcia);

    if (s.marcia === 0 || cambiando) {
      const netta = cambiando && s.marcia !== 0 ? (cinematici - s.giriMotore) * 0.09 + motore * 0.3 : motore;
      s.giriMotore += ((netta / INERZIA_MOTORE) * (30 / Math.PI)) * h;
    } else if (cinematici < MINIMO + 380 + f * 900) {
      // la frizione slitta in partenza: il motore sale di giri e passa solo la coppia che produce
      const obiettivo = Math.max(cinematici, MINIMO + f * 1900);
      s.giriMotore += (obiettivo - s.giriMotore) * Math.min(1, h * 9);
      coppia = f > 0.02 ? coppiaPiena(s.giriMotore) * carburante * f : 0;
    } else {
      s.giriMotore = cinematici;
      coppia = motore;
    }
    s.giriMotore = THREE.MathUtils.clamp(s.giriMotore, 500, LIMITATORE + 120);
    if (s.marcia !== 0 && !cambiando && s.giriMotore > LIMITATORE) coppia = Math.min(coppia, -14);
  }

  /* carichi verticali con trasferimento longitudinale */
  const trasferimento = (MASSA * s.ax * H_CG) / PASSO;
  const fzA = Math.max(400, (MASSA * G * CG_POST) / PASSO - trasferimento);
  const fzP = Math.max(400, (MASSA * G * CG_ANT) / PASSO + trasferimento);

  /* trazione e freni: l'ABS non lascia superare l'aderenza */
  const dir = Math.abs(s.v) > 0.05 ? Math.sign(s.v) : 0;
  // le masse rotanti del motore pesano di più nelle marce basse
  const massaRotante = (INERZIA_MOTORE * rapporto(s.marcia) ** 2) / RAGGIO ** 2;
  const trazione = ((coppia * rapporto(s.marcia) * RENDIMENTO) / RAGGIO) * (MASSA / (MASSA + massaRotante));
  const frenoTot = s.pressioneFreno * MASSA * 10.5;
  const frenoA = Math.min(frenoTot * 0.7, mu * fzA * 0.98);
  const frenoP = Math.min(frenoTot * 0.3, mu * fzP * 0.98);
  let fxA = trazione - dir * frenoA;
  let fxP = -dir * frenoP;
  const bloccato = c.mano && Math.abs(s.v) > 0.3;
  if (c.mano) fxP = -dir * mu * fzP * 0.85;
  const limA = mu * fzA;
  const eccesso = Math.max(0, Math.abs(fxA) / limA - 1);
  fxA = THREE.MathUtils.clamp(fxA, -limA, limA);

  /* gomme */
  const cs = Math.cos(s.sterzo), sn = Math.sin(s.sterzo);
  const vyA = s.vl + CG_ANT * s.imbardata;
  const vtL = vyA * cs - s.v * sn;
  const vtX = Math.max(Math.abs(s.v * cs + vyA * sn), 1.2);
  const alfaA = Math.atan2(vtL, vtX);
  const alfaP = Math.atan2(s.vl - CG_POST * s.imbardata, Math.max(Math.abs(s.v), 1.2));
  const resA = Math.sqrt(Math.max(0.04, 1 - (fxA / limA) ** 2));
  const resP = bloccato ? 0.34 : Math.sqrt(Math.max(0.04, 1 - (fxP / (mu * fzP)) ** 2));
  const fyA = -mu * fzA * gomma(alfaA) * resA;
  const fyP = -mu * fzP * gomma(alfaP) * resP;

  /* resistenze */
  const aria = 0.5 * ARIA * CDA * s.v * Math.abs(s.v);
  const rotolamento = (s.suErba ? 0.11 : CRR) * MASSA * G * (Math.abs(s.v) > 0.05 ? Math.sign(s.v) : 0);

  /* equazioni del moto */
  const fx = fxA * cs - fyA * sn + fxP - aria - rotolamento;
  const fy = fxA * sn + fyA * cs + fyP;
  const axCorpo = fx / MASSA, ayCorpo = fy / MASSA;
  const dr = (CG_ANT * (fxA * sn + fyA * cs) - CG_POST * fyP) / INERZIA;
  const prima = s.v;
  s.v += (axCorpo + s.vl * s.imbardata) * h;
  s.vl += (ayCorpo - s.v * s.imbardata) * h;
  s.imbardata += dr * h;
  // freni e rotolamento fermano l'auto, non la fanno ripartire all'indietro
  if (trazione === 0 && prima * s.v < 0) s.v = 0;
  else if (Math.abs(trazione) < frenoA + frenoP && prima * s.v < 0) s.v = 0;

  // a passo d'uomo le gomme seguono la geometria dello sterzo
  if (velocita < 1.4) {
    const k = (1 - velocita / 1.4) * Math.min(1, h * 28);
    s.vl -= s.vl * k;
    s.imbardata += ((s.v * Math.tan(s.sterzo)) / PASSO - s.imbardata) * k;
  }

  s.rotta += s.imbardata * h;
  const cr = Math.cos(s.rotta), sr = Math.sin(s.rotta);
  s.x += (-cr * s.v + sr * s.vl) * h;
  s.z += (sr * s.v + cr * s.vl) * h;

  s.ax += (axCorpo - s.ax) * Math.min(1, h * 12);
  s.ay += (ayCorpo - s.ay) * Math.min(1, h * 12);

  /* sospensioni: molla e ammortizzatore su rollio e beccheggio */
  const K = 95, D = 11;
  s.vRollio += (-K * (s.rollio + s.ay * 0.0042) - D * s.vRollio) * h;
  s.rollio += s.vRollio * h;
  s.vBeccheggio += (-K * (s.beccheggio + s.ax * 0.0034) - D * s.vBeccheggio) * h;
  s.beccheggio += s.vBeccheggio * h;

  const deriva = velocita > 3 ? Math.max(Math.abs(alfaA), Math.abs(alfaP)) : 0;
  const freniAlLimite = s.pressioneFreno > 0.9 && velocita > 4 ? 0.45 : 0;
  const manoSlitta = bloccato ? 0.8 : 0;
  const obiettivo = Math.min(1, Math.max((deriva - 0.09) * 6, eccesso * 1.4, freniAlLimite, manoSlitta));
  s.slittamento += (Math.max(0, obiettivo) - s.slittamento) * Math.min(1, h * 10);
}

/** Avanza la simulazione. Con `difetto` il motore perde colpi a intermittenza. */
export function passoGuida(s: StatoGuida, c: ComandiGuida, dt: number, difetto = false) {
  s.tempo += dt;
  s.tempoGiro += dt;
  s.urto = Math.max(0, s.urto - dt * 2);
  const { u, distanza } = suPista(s.x, s.z);
  s.suErba = !superficieDura(s, distanza);
  cambioAutomatico(s, c.gas);

  s.resto += dt;
  while (s.resto >= SOTTOPASSO) {
    sottopasso(s, c, SOTTOPASSO, difetto);
    s.resto -= SOTTOPASSO;
  }
  urti(s);

  // giri: i quattro settori vanno attraversati in ordine, tagliare il prato non vale
  if (distanza < LARGHEZZA_PISTA) {
    const settore = Math.floor(u * 4) % 4;
    if (settore === (s.settore + 1) % 4) {
      s.settore = settore;
      if (settore === 0) {
        s.giri++;
        s.ultimoGiro = s.tempoGiro;
        s.tempoGiro = 0;
      }
    }
  }
}
