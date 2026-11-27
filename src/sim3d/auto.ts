/**
 * Fiesta Mk7 5 porte (2008-2012), modellata con sezioni trasversali raccordate ("loft").
 * Proporzioni: lunghezza 3,95 m, larghezza 1,72 m, altezza 1,48 m, passo 2,49 m.
 * Coordinate: x dal muso (0) alla coda, y in alto, z laterale (+z = lato sinistro dell'auto).
 * Aspetto della tua auto: grigio argento, cerchi in acciaio senza copricerchi (metallo arrugginito).
 */
import * as THREE from 'three';
import { cliccabile } from './modelli';

export const MAT_AUTO = {
  vernice: () => new THREE.MeshPhysicalMaterial({ color: 0xbfc4c8, metalness: 0.75, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }),
  vetro: () => new THREE.MeshPhysicalMaterial({ color: 0x2a3338, metalness: 0.0, roughness: 0.02, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
  nero: () => new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.55 }),
  neroOpaco: () => new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.9 }),
  cromo: () => new THREE.MeshStandardMaterial({ color: 0xdfe3e6, metalness: 1, roughness: 0.12 }),
  gomma: () => new THREE.MeshStandardMaterial({ color: 0x18191a, roughness: 0.92 }),
  ruggine: () => new THREE.MeshStandardMaterial({ color: 0x6e4229, metalness: 0.35, roughness: 0.85 }),
};

/* ------------------------------------------------------------------ */
/* Profili                                                             */
/* ------------------------------------------------------------------ */

const ASSE_ANT = 0.76;
const ASSE_POST = 3.25;
const R_ARCO = 0.385;
const Y_RUOTA = 0.3;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const liscio = (t: number) => t * t * (3 - 2 * t);
/** Interpolazione lineare a tratti su chiavi [x, valore]. */
function chiavi(k: [number, number][], x: number) {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (x <= k[i][0]) {
      const t = (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
      return lerp(k[i - 1][1], k[i][1], liscio(t));
    }
  }
  return k[k.length - 1][1];
}

/** Bordo inferiore della carrozzeria: segue gli archi dei passaruota. */
function sottoporta(x: number) {
  let y = x < 0.25 ? lerp(0.24, 0.2, x / 0.25) : x > 3.75 ? lerp(0.2, 0.28, (x - 3.75) / 0.2) : 0.2;
  for (const ax of [ASSE_ANT, ASSE_POST]) {
    const d = Math.abs(x - ax);
    if (d < R_ARCO) y = Math.max(y, Y_RUOTA + Math.sqrt(R_ARCO * R_ARCO - d * d));
  }
  return y;
}

/** Linea superiore dei parafanghi (= bordo del cofano). */
export function lineaCofano(x: number) {
  return chiavi([[0, 0.56], [0.12, 0.7], [0.6, 0.79], [1.1, 0.885]], x);
}
/** Mezza larghezza del corpo vettura. */
function mezzaLarghezza(x: number) {
  return chiavi([[0, 0.5], [0.06, 0.72], [0.2, 0.83], [0.8, 0.86], [2.5, 0.865], [3.6, 0.84], [3.95, 0.78]], x);
}
/** Linea di cintura (sotto i finestrini): sale verso la coda, stile Fiesta Mk7. */
function cintura(x: number) {
  return chiavi([[1.05, 0.885], [1.3, 0.93], [3.0, 1.0], [3.5, 1.055], [3.92, 1.03]], x);
}
/** Profilo del tetto/parabrezza/lunotto al centro: tetto che scende verso la coda, lunotto inclinato. */
function tetto(x: number) {
  return chiavi([[1.05, 0.885], [1.12, 0.92], [1.74, 1.42], [2.3, 1.47], [3.05, 1.445], [3.5, 1.37], [3.78, 1.22], [3.92, 1.05], [3.95, 1.02]], x);
}
function mezzaLarghezzaTetto(x: number) {
  return chiavi([[1.05, 0.78], [1.15, 0.76], [1.74, 0.6], [2.5, 0.63], [3.4, 0.57], [3.8, 0.6], [3.92, 0.66]], x);
}

type Punto = [number, number]; // [y, mezza larghezza]

function sezioneAbitacolo(x: number): Punto[] {
  const s = sottoporta(x);
  const w = mezzaLarghezza(x);
  const b = Math.min(cintura(x), tetto(x) - 0.004);
  const t = tetto(x);
  const wr = Math.min(mezzaLarghezzaTetto(x), w - 0.05);
  const h = t - b;
  return [
    [s, w - 0.05],
    [s + 0.05, w - 0.005],
    [lerp(s, b, 0.55), w],
    [b - 0.05, w - 0.005],
    [b, w - 0.03],
    [b + h * 0.55, lerp(w - 0.03, wr, 0.62) + 0.01],
    [t - Math.min(0.03, h * 0.2), wr],
    [t - Math.min(0.006, h * 0.05), wr * 0.55],
    [t, 0],
  ];
}

function sezioneAnteriore(x: number): Punto[] {
  const s = sottoporta(x);
  const w = mezzaLarghezza(x);
  const t = lineaCofano(x);
  return [
    [s, w - 0.05],
    [s + 0.05, w - 0.01],
    [lerp(s, t, 0.6), w],
    [t - 0.03, w - 0.015],
    [t, w - 0.055],
    [t - 0.012, w - 0.1],
  ];
}

/* ------------------------------------------------------------------ */
/* Loft                                                                */
/* ------------------------------------------------------------------ */

/**
 * Unisce sezioni (una per x) in una superficie. Ogni sezione è mezzo profilo dal basso all'alto;
 * viene specchiata per avere il lato opposto. `chiudiInizio/Fine` mette un tappo piatto.
 */
function loft(xs: number[], sez: (x: number) => Punto[], opz: { scostamento?: number; chiudiFine?: boolean; chiudiInizio?: boolean; soloLato?: boolean } = {}) {
  const pos: number[] = [];
  const idx: number[] = [];
  const off = opz.scostamento ?? 0;
  let n = 0;
  for (const x of xs) {
    const p = sez(x);
    const lato = p.map(([y, w]) => [x, y + off * 0.3, w + off]);
    const anello = opz.soloLato
      ? lato
      : [...lato, ...lato.slice(0, lato[lato.length - 1][2] <= off + 1e-6 ? -1 : undefined).reverse().map(([a, b, c]) => [a, b, -c])];
    n = anello.length;
    for (const v of anello) pos.push(v[0], v[1], v[2]);
  }
  const anelli = xs.length;
  for (let i = 0; i < anelli - 1; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j;
      const b = (i + 1) * n + j;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    if (opz.soloLato) {
      // specchio del lato: duplica con z negativa più sotto
    }
  }
  const tappo = (i: number) => {
    const base = i * n;
    let cx = 0, cy = 0;
    for (let j = 0; j < n; j++) { cx += pos[(base + j) * 3]; cy += pos[(base + j) * 3 + 1]; }
    const c = pos.length / 3;
    pos.push(cx / n, cy / n, 0);
    for (let j = 0; j < n - 1; j++) idx.push(c, base + j, base + j + 1);
  };
  if (opz.chiudiFine) tappo(anelli - 1);
  if (opz.chiudiInizio) tappo(0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Come loft ma solo per un lato (z>0) e la sua copia specchiata. */
function loftDueLati(xs: number[], sez: (x: number) => Punto[], scostamento: number, mat: THREE.Material) {
  const g = loft(xs, sez, { scostamento, soloLato: true });
  const destra = new THREE.Mesh(g, mat);
  const g2 = g.clone();
  g2.scale(1, 1, -1);
  g2.computeVertexNormals();
  const sinistra = new THREE.Mesh(g2, mat);
  const gr = new THREE.Group();
  gr.add(destra, sinistra);
  return gr;
}

const campioni = (a: number, b: number, passo: number) => {
  const r: number[] = [];
  for (let x = a; x < b; x += passo) r.push(+x.toFixed(4));
  r.push(b);
  return r;
};

/* ------------------------------------------------------------------ */
/* Ruote in acciaio senza copricerchio                                 */
/* ------------------------------------------------------------------ */

function ruota(x: number, z: number) {
  const g = new THREE.Group();
  const lato = Math.sign(z);
  // pneumatico con spalla arrotondata (toro + cilindro)
  const battistrada = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.17, 48, 1, true), MAT_AUTO.gomma());
  battistrada.rotation.x = Math.PI / 2;
  const spalla1 = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.05, 12, 48), MAT_AUTO.gomma());
  spalla1.position.z = 0.07;
  const spalla2 = spalla1.clone();
  spalla2.position.z = -0.07;
  g.add(battistrada, spalla1, spalla2);
  // cerchio in acciaio stampato: canale, disco con asole, mozzo con 4 bulloni
  const canale = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.17, 40, 1, true), MAT_AUTO.ruggine());
  canale.rotation.x = Math.PI / 2;
  canale.material.side = THREE.DoubleSide;
  g.add(canale);
  const disco = new THREE.Shape();
  disco.absarc(0, 0, 0.2, 0, Math.PI * 2, false);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const foro = new THREE.Path();
    foro.absellipse(Math.cos(a) * 0.135, Math.sin(a) * 0.135, 0.022, 0.034, 0, Math.PI * 2, true, a);
    disco.holes.push(foro);
  }
  const mozzoForo = new THREE.Path();
  mozzoForo.absarc(0, 0, 0.03, 0, Math.PI * 2, true);
  disco.holes.push(mozzoForo);
  const discoMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(disco, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 32 }), MAT_AUTO.ruggine());
  discoMesh.position.z = lato * 0.03;
  g.add(discoMesh);
  const coppa = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.03, 32), MAT_AUTO.ruggine());
  coppa.rotation.x = Math.PI / 2;
  coppa.position.z = lato * 0.05;
  g.add(coppa);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bullone = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 6), new THREE.MeshStandardMaterial({ color: 0x3b3430, metalness: 0.6, roughness: 0.6 }));
    bullone.rotation.x = Math.PI / 2;
    bullone.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, lato * 0.07);
    g.add(bullone);
  }
  const disco2 = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.8 }));
  disco2.position.z = -lato * 0.02;
  disco2.rotation.y = lato > 0 ? 0 : Math.PI;
  g.add(disco2);
  g.position.set(x, Y_RUOTA, z);
  if (lato < 0) g.rotation.y = Math.PI;
  return cliccabile(g, { tipo: 'ruota' }, 'Ruota: cerchio in acciaio senza copricerchio');
}

/* ------------------------------------------------------------------ */
/* Fari, fanali, griglie                                                */
/* ------------------------------------------------------------------ */

/** Proietta una forma disegnata di lato (x,y) sulla fiancata/muso della carrozzeria. */
function decalcoLaterale(contorno: [number, number][], lato: 1 | -1, scost: number, mat: THREE.Material) {
  const shape = new THREE.Shape(contorno.map(([x, y]) => new THREE.Vector2(x, y)));
  // triangoli suddivisi finemente, così il decalco segue la curvatura della carrozzeria
  let tri = new THREE.ShapeGeometry(shape, 12).toNonIndexed().attributes.position.array as ArrayLike<number>;
  for (let livello = 0; livello < 4; livello++) {
    const nuovo: number[] = [];
    for (let i = 0; i < tri.length; i += 9) {
      const a = [tri[i], tri[i + 1]], b = [tri[i + 3], tri[i + 4]], c = [tri[i + 6], tri[i + 7]];
      const ab = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bc = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], ca = [(c[0] + a[0]) / 2, (c[1] + a[1]) / 2];
      for (const [p1, p2, p3] of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) nuovo.push(p1[0], p1[1], 0, p2[0], p2[1], 0, p3[0], p3[1], 0);
    }
    tri = nuovo;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from(tri), 3));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const sez = x < 1.08 ? sezioneAnteriore(x) : sezioneAbitacolo(x);
    // mezza larghezza alla quota y lungo il profilo
    let w = sez[0][1];
    for (let k = 1; k < sez.length; k++) {
      const [y0, w0] = sez[k - 1];
      const [y1, w1] = sez[k];
      if ((y >= y0 && y <= y1) || (y <= y0 && y >= y1)) { w = lerp(w0, w1, (y - y0) / ((y1 - y0) || 1)); break; }
      if (y > y1) w = w1;
    }
    p.setZ(i, lato * (w + scost));
  }
  g.computeVertexNormals();
  mat.side = THREE.DoubleSide;
  return new THREE.Mesh(g, mat);
}

function frontale(gruppo: THREE.Group, vernice: THREE.Material) {
  const nero = MAT_AUTO.nero();
  // griglia inferiore trapezoidale a nido d'ape
  const gr = new THREE.Shape();
  gr.moveTo(-0.42, 0.3); gr.lineTo(0.42, 0.3); gr.lineTo(0.36, 0.47); gr.lineTo(-0.36, 0.47); gr.lineTo(-0.42, 0.3);
  const griglia = new THREE.Mesh(new THREE.ShapeGeometry(gr), nero);
  griglia.rotation.y = -Math.PI / 2;
  griglia.position.x = -0.004;
  gruppo.add(griglia);
  for (let i = 0; i < 5; i++) {
    const listello = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.006, 0.78 - i * 0.03), MAT_AUTO.neroOpaco());
    listello.position.set(-0.008, 0.32 + i * 0.033, 0);
    gruppo.add(listello);
  }
  // fendinebbia nelle prese laterali
  for (const z of [-0.6, 0.6]) {
    const sede = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 24), nero);
    sede.rotation.z = Math.PI / 2;
    sede.position.set(-0.005, 0.34, z * 0.62);
    gruppo.add(sede);
  }
  // fessura superiore con ovale blu
  const fessura = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.045, 0.42), nero);
  fessura.position.set(-0.004, 0.5, 0);
  gruppo.add(fessura);
  const geoOvale = new THREE.CylinderGeometry(0.05, 0.05, 0.012, 32);
  geoOvale.rotateZ(Math.PI / 2);
  const ovale = new THREE.Mesh(geoOvale, new THREE.MeshPhysicalMaterial({ color: 0x173a8a, metalness: 0.3, roughness: 0.2, clearcoat: 1 }));
  const anello = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 8, 32), MAT_AUTO.cromo());
  anello.rotation.y = Math.PI / 2;
  const logo = new THREE.Group();
  logo.add(ovale, anello);
  logo.scale.set(1, 0.5, 1);
  logo.position.set(-0.012, 0.5, 0);
  gruppo.add(logo);
  // targa (senza testo)
  const targa = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.11), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 }));
  targa.rotation.y = -Math.PI / 2;
  targa.position.set(-0.006, 0.4, 0);
  gruppo.add(targa);
  const banda = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.11), new THREE.MeshStandardMaterial({ color: 0x1d3f9e }));
  banda.rotation.y = -Math.PI / 2;
  banda.position.set(-0.007, 0.4, 0.237);
  gruppo.add(banda);

  // fari grandi che salgono verso il montante (Mk7)
  const faroMat = new THREE.MeshPhysicalMaterial({ color: 0x23282c, metalness: 0.85, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 });
  // contorno che segue il bordo del cofano: il faro sale lungo il parafango verso il parabrezza
  const lc = lineaCofano;
  const contornoFaro: [number, number][] = [
    ...[0.03, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((x): [number, number] => [x, lc(x) - 0.03]),
    [0.62, lc(0.62) - 0.05], [0.5, lc(0.5) - 0.085], [0.36, 0.64], [0.22, 0.585], [0.1, 0.545], [0.03, 0.535],
  ];
  const lente: [number, number][] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    lente.push([0.15 + Math.cos(a) * 0.045, 0.6 + Math.sin(a) * 0.028]);
  }
  for (const l of [1, -1] as const) {
    gruppo.add(decalcoLaterale(contornoFaro, l, 0.003, faroMat));
    gruppo.add(decalcoLaterale(lente, l, 0.006, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x222222, roughness: 0.15 })));
    const freccia: [number, number][] = [[0.42, lc(0.42) - 0.04], [0.58, lc(0.58) - 0.037], [0.58, lc(0.58) - 0.05], [0.42, lc(0.42) - 0.06]];
    gruppo.add(decalcoLaterale(freccia, l, 0.006, new THREE.MeshStandardMaterial({ color: 0xff9a2a, roughness: 0.3 })));
    // bordo nero del gruppo ottico
    const bordo = decalcoLaterale(contornoFaro.map(([x, y]) => [x, y] as [number, number]), l, 0.0015, MAT_AUTO.nero());
    bordo.scale.set(1.0, 1.0, 1);
    gruppo.add(bordo);
  }
  void vernice;
}

function posteriore(gruppo: THREE.Group) {
  // fanali verticali lungo il montante posteriore
  const rosso = new THREE.MeshPhysicalMaterial({ color: 0xb01712, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.95 });
  const bianco = new THREE.MeshStandardMaterial({ color: 0xe9e9e9, roughness: 0.2 });
  for (const l of [1, -1] as const) {
    gruppo.add(decalcoLaterale([[3.8, 0.8], [3.94, 0.82], [3.93, 1.22], [3.86, 1.24], [3.78, 1.0]], l, 0.004, rosso));
    gruppo.add(decalcoLaterale([[3.84, 0.86], [3.93, 0.87], [3.93, 0.93], [3.83, 0.92]], l, 0.006, bianco));
    // parte del fanale sul retro
    const retro = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.4, 0.13), rosso);
    retro.position.set(3.952, 1.02, l * 0.66);
    gruppo.add(retro);
  }
  const targa = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.11), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 }));
  targa.rotation.y = Math.PI / 2;
  targa.position.set(3.952, 0.62, 0);
  gruppo.add(targa);
  const maniglia = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.16), MAT_AUTO.cromo());
  maniglia.position.set(3.955, 0.72, 0);
  gruppo.add(maniglia);
  const paraurti = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 1.3), MAT_AUTO.neroOpaco());
  paraurti.position.set(3.95, 0.33, 0);
  gruppo.add(paraurti);
}

/* ------------------------------------------------------------------ */
/* Auto completa                                                        */
/* ------------------------------------------------------------------ */

export interface AutoMk7 {
  gruppo: THREE.Group;
  cofano: THREE.Group;
  angoloChiuso: number;
  angoloAperto: number;
}

export function creaFiesta(): AutoMk7 {
  const auto = new THREE.Group();
  const vernice = MAT_AUTO.vernice();
  vernice.side = THREE.DoubleSide;
  const vetro = MAT_AUTO.vetro();
  const nero = MAT_AUTO.nero();

  // carrozzeria: parte anteriore aperta sopra (vano motore) + abitacolo chiuso
  // muso chiuso (fino al bordo anteriore del cofano) e due fiancate aperte sopra: il vano resta libero
  const muso = new THREE.Mesh(loft(campioni(0, 0.12, 0.02), sezioneAnteriore, { chiudiInizio: true }), vernice);
  cliccabile(muso, { tipo: 'carrozzeria' }, 'Carrozzeria (grigio argento)');
  auto.add(muso);
  const fiancate = loftDueLati(campioni(0.1, 1.1, 0.02), sezioneAnteriore, 0, vernice);
  cliccabile(fiancate, { tipo: 'carrozzeria' }, 'Parafango anteriore');
  auto.add(fiancate);
  const abitacolo = new THREE.Mesh(loft(campioni(1.0, 3.95, 0.02), sezioneAbitacolo, { chiudiFine: true }), vernice);
  cliccabile(abitacolo, { tipo: 'carrozzeria' }, 'Carrozzeria (grigio argento)');
  auto.add(abitacolo);

  // vetri: tutta la serra (parabrezza, laterali, lunotto), appena fuori dalla carrozzeria
  const serra = (x: number): Punto[] => sezioneAbitacolo(x).slice(4);
  const vetri = new THREE.Mesh(loft(campioni(1.1, 3.93, 0.02), serra, { scostamento: 0.004 }), vetro);
  auto.add(vetri);
  // tetto in tinta sopra i vetri
  const tettoSez = (x: number): Punto[] => {
    const p = sezioneAbitacolo(x);
    const t = p[8][0];
    const wr = p[6][1];
    return [[t - 0.045, wr + 0.012], [t - 0.012, wr - 0.01], [t - 0.003, wr * 0.55], [t, 0]];
  };
  auto.add(new THREE.Mesh(loft(campioni(1.74, 3.64, 0.02), tettoSez, { scostamento: 0.008 }), vernice));
  // montanti: A in tinta (lungo il bordo del parabrezza), B e C neri, D in tinta
  const fasciaLaterale = (x: number): Punto[] => sezioneAbitacolo(x).slice(4, 7);
  auto.add(loftDueLati(campioni(2.2, 2.3, 0.02), fasciaLaterale, 0.012, nero));
  auto.add(loftDueLati(campioni(3.04, 3.11, 0.02), fasciaLaterale, 0.012, nero));
  auto.add(loftDueLati(campioni(3.44, 3.9, 0.02), fasciaLaterale, 0.012, vernice));
  for (const l of [1, -1]) {
    const punti: THREE.Vector3[] = [];
    for (const x of campioni(1.1, 1.76, 0.06)) {
      const p = sezioneAbitacolo(x);
      const [y, w] = x < 1.7 ? p[5] : p[6];
      punti.push(new THREE.Vector3(x, y + 0.004, l * (w + 0.006)));
    }
    auto.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punti), 24, 0.028, 8), vernice));
    // guarnizioni nere sotto i finestrini
    const cint: THREE.Vector3[] = campioni(1.2, 3.85, 0.1).map((x) => {
      const p = sezioneAbitacolo(x);
      return new THREE.Vector3(x, p[4][0] + 0.004, l * (p[4][1] + 0.006));
    });
    auto.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cint), 60, 0.007, 6), nero));
  }

  // linee delle porte e maniglie
  const fuga = new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.7 });
  for (const l of [1, -1] as const) {
    for (const xp of [1.18, 2.25, 3.08]) {
      const pts: THREE.Vector3[] = [];
      for (const y of [0.3, 0.45, 0.6, 0.75, 0.9, 0.97]) {
        const x = xp + (y - 0.3) * (xp === 3.08 ? 0.18 : 0.02);
        const sez = x < 1.08 ? sezioneAnteriore(x) : sezioneAbitacolo(x);
        if (y > sez[4][0] + 0.005) continue;
        const ss = sottoporta(x);
        if (y < ss + 0.02) continue;
        let w = sez[2][1];
        if (y > sez[3][0]) w = sez[4][1];
        pts.push(new THREE.Vector3(x, y, l * (w + 0.0015)));
      }
      if (pts.length > 1) auto.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.0025, 4), fuga));
    }
    for (const xm of [1.95, 2.95]) {
      const sez = sezioneAbitacolo(xm);
      const yb = sez[3][0] - 0.02;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.028, 0.02), vernice);
      m.position.set(xm, yb, l * (sez[3][1] + 0.006));
      auto.add(m);
    }
    // specchietto
    const specchio = new THREE.Group();
    const guscio = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), vernice);
    guscio.scale.set(0.9, 0.62, 0.95);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.06), nero);
    base.position.set(0.02, -0.04, -l * 0.06);
    specchio.add(guscio, base);
    specchio.position.set(1.32, 1.0, l * 0.96);
    auto.add(specchio);
    // passaruota: rivestimento interno scuro
    for (const ax of [ASSE_ANT, ASSE_POST]) {
      // mezzo cilindro con asse lungo z che copre la metà superiore dell'arco
      const geo = new THREE.CylinderGeometry(R_ARCO - 0.005, R_ARCO - 0.005, 0.28, 32, 1, true, Math.PI / 2, Math.PI);
      geo.rotateX(Math.PI / 2);
      const liner = new THREE.Mesh(geo, MAT_AUTO.neroOpaco());
      liner.material.side = THREE.DoubleSide;
      liner.position.set(ax, Y_RUOTA, l * 0.68);
      auto.add(liner);
    }
  }

  // sottoscocca e interni intravisti dai vetri
  const fondo = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.02, 1.5), MAT_AUTO.neroOpaco());
  fondo.position.set(2.0, 0.22, 0);
  auto.add(fondo);
  const interni = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.95 });
  const plancia = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 1.5), interni);
  plancia.position.set(1.45, 0.86, 0);
  auto.add(plancia);
  for (const [x, z] of [[2.05, 0.38], [2.05, -0.38], [2.95, 0.38], [2.95, -0.38]]) {
    const schienale = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.48), interni);
    schienale.position.set(x + 0.18, 0.85, z * (x > 2.5 ? 1.4 : 1));
    schienale.rotation.z = -0.15;
    if (x > 2.5) schienale.scale.z = 2;
    auto.add(schienale);
  }
  const volante = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 24), interni);
  volante.rotation.y = Math.PI / 2;
  volante.rotation.z = 0.4;
  volante.position.set(1.62, 1.0, 0.37);
  auto.add(volante);

  frontale(auto, vernice);
  posteriore(auto);

  for (const x of [ASSE_ANT, ASSE_POST]) for (const z of [-0.745, 0.745]) auto.add(ruota(x, z));

  // cofano bombato incernierato davanti al parabrezza
  const cofano = new THREE.Group();
  const xc = 1.07;
  const yc = lineaCofano(xc) + 0.01;
  cofano.position.set(xc, yc, 0);
  const nx = 34;
  const nz = 24;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= nx; i++) {
    const x = lerp(0.1, xc, i / nx);
    const wz = mezzaLarghezza(x) - 0.058;
    for (let j = 0; j <= nz; j++) {
      const v = lerp(-1, 1, j / nz);
      const z = v * wz;
      const y = lineaCofano(x) + 0.008 + 0.028 * (1 - v * v) - (x < 0.2 ? (0.2 - x) * 0.25 : 0);
      pos.push(x - xc, y - yc, z);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = i * (nz + 1) + j;
    const b = (i + 1) * (nz + 1) + j;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const gc = new THREE.BufferGeometry();
  gc.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  gc.setIndex(idx);
  gc.computeVertexNormals();
  const lamiera = new THREE.Mesh(gc, vernice);
  const sotto = new THREE.Mesh(gc.clone(), new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: 0.9, side: THREE.BackSide }));
  sotto.position.y = -0.006;
  cofano.add(lamiera, sotto);
  cliccabile(cofano, { tipo: 'cofano' }, 'Cofano');
  auto.add(cofano);

  auto.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  vetri.castShadow = false;
  auto.position.x = -1.97;
  return { gruppo: auto, cofano, angoloChiuso: 0, angoloAperto: -1.25 };
}
