/**
 * Scansione 3D del vano motore dell'auto dell'utente (Scaniverse).
 * La porta nelle coordinate del vano, la ritaglia sull'apertura del cofano
 * e offre l'altezza della superficie per appoggiarci sopra i pezzi interattivi.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const URL_SCAN = `${import.meta.env.BASE_URL}modelli/vano-motore.glb`;

// allineamento misurato confrontando la scansione con il cofano del modello
const SCALA = 1.07;
const X0 = 0.65; // x del vano che corrisponde a z = 0 della scansione
const Y0 = 0.73; // y del vano che corrisponde a y = 0 della scansione

/** Da coordinate della scansione (x verso il lato sinistro dell'auto, z verso il muso) a coordinate del vano. */
export function daScan(xs: number, ys: number, zs: number) {
  return raccorda(new THREE.Vector3(X0 - SCALA * zs, Y0 + SCALA * ys, SCALA * xs));
}

/* La scansione finisce prima della carrozzeria: il suo bordo viene allungato fino all'apertura del cofano.
   Motore, candele e bobina stanno nella parte centrale e posteriore, che resta indeformata. */
const X_BORDO_SCAN = 0.235; // da qui verso il muso la scansione contiene già il paraurti
const X_INIZIO_RACCORDO = 0.5;
const Z_INTERNA = 0.2;

function interpola(tabella: [number, number][], x: number) {
  if (x <= tabella[0][0]) return tabella[0][1];
  for (let i = 1; i < tabella.length; i++) {
    const [xb, yb] = tabella[i];
    if (x <= xb) {
      const [xa, ya] = tabella[i - 1];
      return ya + ((yb - ya) * (x - xa)) / (xb - xa);
    }
  }
  return tabella[tabella.length - 1][1];
}

// misure del cofano del modello e del contorno della scansione
const FRONTE_COFANO: [number, number][] = [[0, 0.082], [0.1, 0.073], [0.2, 0.081], [0.3, 0.102], [0.4, 0.116], [0.5, 0.18], [0.6, 0.338], [0.7, 0.49]];
const LARGHEZZA_COFANO: [number, number][] = [[0.1, 0.434], [0.2, 0.487], [0.3, 0.558], [0.4, 0.625], [0.5, 0.668], [0.6, 0.702], [0.7, 0.719], [0.8, 0.739], [1.1, 0.742]];
const SCAN_DESTRA: [number, number][] = [[0.235, 0.295], [0.3, 0.418], [0.4, 0.492], [0.5, 0.578], [0.6, 0.65], [0.7, 0.707], [0.8, 0.719]];
const SCAN_SINISTRA: [number, number][] = [[0.235, 0.431], [0.3, 0.505], [0.4, 0.578], [0.5, 0.59], [0.6, 0.62], [0.7, 0.691], [0.8, 0.72]];

function raccorda(p: THREE.Vector3) {
  const xb = p.x, zb = p.z;
  const t = THREE.MathUtils.clamp((X_INIZIO_RACCORDO - xb) / (X_INIZIO_RACCORDO - X_BORDO_SCAN), 0, 1);
  const xStima = THREE.MathUtils.lerp(X_INIZIO_RACCORDO, 0.1, t);
  const xPerLarghezza = xb > X_INIZIO_RACCORDO ? xb : xStima;
  const bordoScan = interpola(zb < 0 ? SCAN_DESTRA : SCAN_SINISTRA, Math.max(xb, X_BORDO_SCAN));
  const bersaglio = interpola(LARGHEZZA_COFANO, xPerLarghezza) - 0.012;
  const a = Math.abs(zb);
  let z = a;
  if (a > Z_INTERNA && bersaglio > bordoScan) z = Z_INTERNA + ((a - Z_INTERNA) * (bersaglio - Z_INTERNA)) / (bordoScan - Z_INTERNA);
  p.z = Math.sign(zb) * z;
  if (t > 0) {
    p.x = THREE.MathUtils.lerp(X_INIZIO_RACCORDO, interpola(FRONTE_COFANO, z) + 0.022, t);
    p.y = Math.min(p.y, sottoCofano(p.x, p.z) - 0.004);
  }
  return p;
}

// profilo del cofano chiuso lungo la mezzeria, in coordinate del vano (l'auto sta 0,1 m sopra il vano)
const PROFILO: [number, number][] = [
  [0.1, 0.897], [0.2, 0.944], [0.3, 0.981], [0.4, 1.012], [0.5, 1.039], [0.6, 1.068],
  [0.7, 1.091], [0.8, 1.115], [0.9, 1.135], [1.0, 1.15], [1.1, 1.16],
];

function sottoCofano(x: number, z: number) {
  const px = THREE.MathUtils.clamp(x, 0.1, 1.0999);
  const i = Math.min(PROFILO.length - 2, Math.floor((px - 0.1) * 10));
  const [xa, ya] = PROFILO[i];
  const [xb, yb] = PROFILO[i + 1];
  const y = ya + ((yb - ya) * (px - xa)) / (xb - xa);
  return y - 0.1 * (z / 0.75) ** 2 - 0.018; // il cofano è bombato: ai lati è più basso
}

export interface ScanVano {
  mesh: THREE.Mesh;
  /** Quota della superficie scansionata nel punto (x, z) del vano. */
  altezza: (x: number, z: number, predefinita: number, daY?: number) => number;
}

export async function caricaScanVano(): Promise<ScanVano> {
  const gltf = await new GLTFLoader().loadAsync(URL_SCAN);
  let sorgente: THREE.Mesh | null = null;
  gltf.scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !sorgente) sorgente = o as THREE.Mesh;
  });
  if (!sorgente) throw new Error('scansione senza mesh');
  const m = sorgente as THREE.Mesh;
  const geo = m.geometry as THREE.BufferGeometry;
  const pos = geo.attributes.position as THREE.BufferAttribute;

  // la rotazione di 90° più la scala positiva mantiene il verso dei triangoli
  const v = new THREE.Vector3();
  const nelVano = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const xb = X0 - SCALA * pos.getZ(i);
    const zb = SCALA * pos.getX(i);
    const yb = Y0 + SCALA * pos.getY(i);
    const fondoVano = xb >= 1.08 && xb < 1.24 && yb < 0.95; // paracalore e paratia, sotto la base del parabrezza
    nelVano[i] = xb > X_BORDO_SCAN && (xb < 1.08 || fondoVano) && Math.abs(zb) < 0.72 ? 1 : 0;
    v.copy(daScan(pos.getX(i), pos.getY(i), pos.getZ(i)));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;

  // ritaglio: resta solo ciò che sta nell'apertura del cofano e sotto il cofano chiuso
  const idx = geo.index!.array;
  const dentro = (i: number) => {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    return nelVano[i] === 1 && y < sottoCofano(x, z);
  };
  const tenuti: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    if (dentro(idx[i]) && dentro(idx[i + 1]) && dentro(idx[i + 2])) tenuti.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(tenuti);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  // la luce è già "cotta" nella foto della scansione: niente illuminazione aggiuntiva
  const mappa = (m.material as THREE.MeshStandardMaterial).map;
  if (mappa) mappa.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: mappa, color: 0xa8a8a8, side: THREE.DoubleSide }));
  mesh.name = 'scansione-vano';
  mesh.updateMatrixWorld(true);

  const ray = new THREE.Raycaster();
  const giu = new THREE.Vector3(0, -1, 0);
  const altezza = (x: number, z: number, predefinita: number, daY = 2) => {
    ray.set(new THREE.Vector3(x, daY, z), giu);
    const h = ray.intersectObject(mesh, false)[0];
    return h ? h.point.y : predefinita;
  };
  return { mesh, altezza };
}

/* ---------- cavi candela veri, ritagliati dalla scansione ---------- */

/** Percorso di ogni cavo (coordinate della scansione), dalla fascetta verso il cappuccio sulla candela. */
const PERCORSI_CAVI: [number, number, number][][] = [
  [[0.056, 0.171, -0.187], [0.017, 0.165, -0.188], [-0.027, 0.161, -0.179], [-0.071, 0.154, -0.173], [-0.103, 0.143, -0.176], [-0.129, 0.143, -0.174], [-0.17, 0.143, -0.175], [-0.205, 0.144, -0.179], [-0.228, 0.146, -0.177]],
  [[0.056, 0.169, -0.214], [0.031, 0.16, -0.224], [-0.032, 0.161, -0.205], [-0.085, 0.162, -0.189], [-0.115, 0.151, -0.184], [-0.14, 0.143, -0.189]],
  [[0.056, 0.172, -0.203], [0.011, 0.16, -0.209], [-0.023, 0.155, -0.199], [-0.034, 0.153, -0.192], [-0.052, 0.149, -0.194]],
  [[0.058, 0.168, -0.191], [0.05, 0.165, -0.188], [0.041, 0.161, -0.186]],
];
/** Pozzetti delle candele misurati sulla scansione (x, z), cilindro 1 lato distribuzione. */
export const POZZETTI_SCAN: [number, number, number][] = PERCORSI_CAVI.map((c) => c[c.length - 1]);

const RAGGIO_CAVO = 0.0085;
const RAGGIO_CAPPUCCIO = 0.019;
const LUNGHEZZA_CAPPUCCIO = 0.03;

export interface CavoScan {
  /** Perno sulla fascetta: ruotandolo, il cappuccio si stacca dalla candela. */
  perno: THREE.Group;
  mesh: THREE.Mesh;
  /** Superficie ricostruita che si vede sotto il cavo quando viene staccato. */
  fondo: THREE.Mesh;
}

/** Grana leggera di polvere, condivisa dalle superfici ricostruite. */
let tramaCache: THREE.Texture | null = null;
function tramaPolvere() {
  if (tramaCache) return tramaCache;
  const grana = document.createElement('canvas');
  grana.width = grana.height = 256;
  const gc = grana.getContext('2d')!;
  const img = gc.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 205 + Math.random() * 50;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
    img.data[i + 3] = 255;
  }
  gc.putImageData(img, 0, 0);
  tramaCache = new THREE.CanvasTexture(grana);
  tramaCache.wrapS = tramaCache.wrapT = THREE.RepeatWrapping;
  tramaCache.colorSpace = THREE.SRGBColorSpace;
  return tramaCache;
}

/** Legge il colore della texture della scansione nel vertice indicato. */
function lettoreColori(sc: ScanVano) {
  const uv = sc.mesh.geometry.attributes.uv as THREE.BufferAttribute;
  const mappa = (sc.mesh.material as THREE.MeshBasicMaterial).map;
  const tela = document.createElement('canvas');
  tela.width = tela.height = 512;
  const ctx = tela.getContext('2d', { willReadFrequently: true })!;
  if (mappa?.image) ctx.drawImage(mappa.image as CanvasImageSource, 0, 0, 512, 512);
  const dati = ctx.getImageData(0, 0, 512, 512).data;
  return (k: number): [number, number, number] => {
    const px = THREE.MathUtils.clamp(Math.floor(uv.getX(k) * 512), 0, 511);
    const py = THREE.MathUtils.clamp(Math.floor(uv.getY(k) * 512), 0, 511);
    const o = (py * 512 + px) * 4;
    return [dati[o] / 255, dati[o + 1] / 255, dati[o + 2] / 255];
  };
}

/** Striscia sotto il percorso del cavo, con i colori del coperchio vero che ha accanto. */
function creaFondo(linea: THREE.Vector3[], vicini: number[], pos: THREE.BufferAttribute, colore: (k: number) => [number, number, number]) {
  const curva = new THREE.CatmullRomCurve3(linea);
  const N = Math.max(10, Math.round(curva.getLength() / 0.008));
  const campioni: [number, number, number][] = [];
  const punti: THREE.Vector3[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const p = curva.getPoint(i / N);
    punti.push(p);
    let k = -1, min = Infinity;
    for (const c of vicini) {
      v.fromBufferAttribute(pos, c);
      const d = v.distanceToSquared(p);
      if (d < min) { min = d; k = c; }
    }
    campioni.push(k >= 0 ? colore(k) : [0.22, 0.22, 0.22]);
  }
  const posizioni: number[] = [], coordinate: number[] = [], colori: number[] = [], indice: number[] = [];
  const c = new THREE.Color();
  const lato = new THREE.Vector3(), dir = new THREE.Vector3(), su = new THREE.Vector3(0, 1, 0);
  punti.forEach((p, i) => {
    dir.subVectors(punti[Math.min(N, i + 1)], punti[Math.max(0, i - 1)]).normalize();
    lato.crossVectors(dir, su).normalize();
    const finale = punti[N].distanceTo(p) < LUNGHEZZA_CAPPUCCIO;
    const l = finale ? 0.02 : 0.0095;
    const m = (a: number) => {
      const f = campioni.slice(Math.max(0, i - 3), i + 4).map((x) => x[a]).sort((x, y) => x - y);
      return f[Math.floor(f.length / 2)];
    };
    c.setRGB(m(0), m(1), m(2), THREE.SRGBColorSpace).multiplyScalar(0.32);
    for (const s of [-1, 1]) {
      posizioni.push(p.x + lato.x * l * s, p.y - 0.009, p.z + lato.z * l * s);
      coordinate.push((i / N) * 3, s > 0 ? 0.25 : 0);
      colori.push(c.r, c.g, c.b);
    }
    if (i < N) {
      const a = i * 2;
      indice.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(posizioni, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(coordinate, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colori, 3));
  g.setIndex(indice);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tramaPolvere(), vertexColors: true, side: THREE.DoubleSide }));
  m.raycast = () => {};
  m.visible = false;
  return m;
}

/** Cappuccio del cilindro 1: nella scansione è nascosto dal filtro GPL, forma ripresa dai video. */
function creaCappuccioCil1(fine: THREE.Vector3, prima: THREE.Vector3) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x5f5a53, roughness: 0.88, map: tramaPolvere() });
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0105, 0.05, 18), mat);
  corpo.position.y = -0.002;
  const cima = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  cima.position.y = 0.023;
  cima.scale.y = 0.55;
  const dir = new THREE.Vector3(prima.x - fine.x, 0, prima.z - fine.z).normalize();
  const braccio = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0095, 0.03, 14), mat);
  braccio.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  braccio.position.copy(dir).multiplyScalar(0.018).setY(0.012);
  g.add(corpo, cima, braccio);
  return g;
}

/** Foro del pozzetto come nei video: bordo in rilievo e interno nero. */
export function creaTexturaPozzetto() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  const sfumo = x.createRadialGradient(128, 128, 62, 128, 128, 128);
  sfumo.addColorStop(0, 'rgba(58,56,52,1)');
  sfumo.addColorStop(0.62, 'rgba(66,63,58,0.85)');
  sfumo.addColorStop(1, 'rgba(66,63,58,0)');
  x.fillStyle = sfumo;
  x.fillRect(0, 0, 256, 256);
  x.beginPath();
  x.arc(128, 128, 78, 0, Math.PI * 2);
  x.fillStyle = '#23211f';
  x.fill();
  const bordo = x.createLinearGradient(60, 60, 196, 196);
  bordo.addColorStop(0, '#77736b');
  bordo.addColorStop(1, '#2f2d2a');
  x.lineWidth = 8;
  x.strokeStyle = bordo;
  x.stroke();
  const foro = x.createRadialGradient(128, 128, 18, 128, 128, 72);
  foro.addColorStop(0, '#000');
  foro.addColorStop(0.75, '#050505');
  foro.addColorStop(1, '#191816');
  x.beginPath();
  x.arc(128, 128, 72, 0, Math.PI * 2);
  x.fillStyle = foro;
  x.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function ritagliaCavi(sc: ScanVano): CavoScan[] {
  const geo = sc.mesh.geometry as THREE.BufferGeometry;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const percorsi = PERCORSI_CAVI.map((c) => c.map(([x, y, z]) => daScan(x, y, z)));
  const riquadro = new THREE.Box3();
  percorsi.flat().forEach((p) => riquadro.expandByPoint(p));
  riquadro.expandByScalar(RAGGIO_CAPPUCCIO + 0.002);

  const seg = new THREE.Line3();
  const c = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Vector3();
  const distanza = (linea: THREE.Vector3[]) => {
    let min = Infinity;
    const fine = linea[linea.length - 1];
    for (let i = 0; i < linea.length - 1; i++) {
      seg.set(linea[i], linea[i + 1]);
      seg.closestPointToPoint(c, true, q);
      const r = q.distanceTo(fine) < LUNGHEZZA_CAPPUCCIO ? RAGGIO_CAPPUCCIO : RAGGIO_CAVO;
      min = Math.min(min, c.distanceTo(q) / r); // distanza relativa al raggio del tratto
    }
    return min;
  };
  const idx = geo.index!.array;
  const tenuti: number[] = [];
  const pezzi: number[][] = percorsi.map(() => []);
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(pos, idx[i]);
    b.fromBufferAttribute(pos, idx[i + 1]);
    v.fromBufferAttribute(pos, idx[i + 2]);
    c.copy(a).add(b).add(v).divideScalar(3);
    let scelto = -1;
    if (riquadro.containsPoint(c)) {
      let meglio = 1;
      percorsi.forEach((l, k) => {
        const d = distanza(l);
        if (d < meglio) { meglio = d; scelto = k; }
      });
    }
    (scelto >= 0 ? pezzi[scelto] : tenuti).push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(tenuti);

  // vertici del coperchio rimasti attorno ai cavi: danno il colore alle superfici ricostruite
  const attorno = riquadro.clone().expandByScalar(0.03);
  const visti = new Set<number>();
  for (let i = 0; i < tenuti.length; i++) {
    if (visti.has(tenuti[i])) continue;
    a.fromBufferAttribute(pos, tenuti[i]);
    if (attorno.containsPoint(a)) visti.add(tenuti[i]);
  }
  const vicini = [...visti].filter((_, i) => i % 3 === 0);
  const colore = lettoreColori(sc);

  return percorsi.map((linea, k) => {
    // geometria propria con i soli vertici del cavo (riquadri e clic restano precisi)
    const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
    const nuovi = new Map<number, number>();
    const posizioni: number[] = [];
    const coordinate: number[] = [];
    const indice = pezzi[k].map((o) => {
      let n = nuovi.get(o);
      if (n === undefined) {
        n = nuovi.size;
        nuovi.set(o, n);
        posizioni.push(pos.getX(o), pos.getY(o), pos.getZ(o));
        if (uv) coordinate.push(uv.getX(o), uv.getY(o));
      }
      return n;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(posizioni, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(coordinate, 2));
    g.setIndex(indice);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, sc.mesh.material);
    const perno = new THREE.Group();
    perno.position.copy(linea[0]);
    mesh.position.copy(linea[0]).negate();
    perno.add(mesh);
    if (k === 0) {
      const cappuccio = creaCappuccioCil1(linea[linea.length - 1], linea[linea.length - 2]);
      cappuccio.position.subVectors(linea[linea.length - 1], linea[0]);
      perno.add(cappuccio);
    }
    return { perno, mesh, fondo: creaFondo(linea, vicini, pos, colore) };
  });
}

/* ---------- raccordo tra il bordo della scansione e la carrozzeria ---------- */

const mediana = (v: number[], i: number, r = 3) => {
  const f = v.slice(Math.max(0, i - r), i + r + 1).filter(Number.isFinite).sort((a, b) => a - b);
  return f.length ? f[Math.floor(f.length / 2)] : NaN;
};

/**
 * Chiude lo spazio tra il bordo anteriore della scansione e il paraurti con una fascia
 * che parte da sotto la scansione e prende il colore reale del suo bordo, sfumando verso il buio del vano.
 */
export function creaRaccordo(sc: ScanVano, corpo: THREE.Object3D, cofano: THREE.Object3D, vano: THREE.Object3D): THREE.Mesh {
  const geo = sc.mesh.geometry as THREE.BufferGeometry;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const idx = geo.index!.array;
  const N = 72, Z = 0.72;
  const bin = (z: number) => Math.floor(((z + Z) / (2 * Z)) * N);
  const usati = new Uint8Array(pos.count);
  for (let i = 0; i < idx.length; i++) usati[idx[i]] = 1;

  // bordo anteriore della scansione, colonna per colonna
  const bordo = new Int32Array(N).fill(-1);
  for (let i = 0; i < pos.count; i++) {
    if (!usati[i] || pos.getX(i) > 0.55) continue;
    const b = bin(pos.getZ(i));
    if (b < 0 || b >= N) continue;
    if (bordo[b] < 0 || pos.getX(i) < pos.getX(bordo[b])) bordo[b] = i;
  }
  const interno = new Int32Array(N).fill(-1);
  for (let i = 0; i < pos.count; i++) {
    if (!usati[i] || pos.getX(i) > 0.6) continue;
    const b = bin(pos.getZ(i));
    if (b < 0 || b >= N || bordo[b] < 0) continue;
    const meta = pos.getX(bordo[b]) + 0.06;
    if (interno[b] < 0 || Math.abs(pos.getX(i) - meta) < Math.abs(pos.getX(interno[b]) - meta)) interno[b] = i;
  }

  // punto della carrozzeria più vicino al bordo, cercato con raggi dall'alto
  corpo.updateWorldMatrix(true, true);
  vano.updateWorldMatrix(true, false);
  const ray = new THREE.Raycaster();
  const giu = new THREE.Vector3(0, -1, 0);
  const nelCofano = (o: THREE.Object3D) => {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === cofano) return true;
    return false;
  };
  const visibile = (o: THREE.Object3D) => {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  };
  const inv = vano.matrixWorld.clone().invert();
  const bx: number[] = [], by: number[] = [], tx: number[] = [], ty: number[] = [];
  for (let b = 0; b < N; b++) {
    const k = bordo[b];
    if (k < 0) { bx.push(NaN); by.push(NaN); tx.push(NaN); ty.push(NaN); continue; }
    const x0 = pos.getX(k), y0 = pos.getY(k), z = -Z + ((b + 0.5) / N) * 2 * Z;
    bx.push(x0); by.push(y0);
    let trovato: THREE.Vector3 | null = null;
    for (let x = x0 - 0.004; x > 0.0 && !trovato; x -= 0.012) {
      const o = new THREE.Vector3(x, 2.2, z).applyMatrix4(vano.matrixWorld);
      ray.set(o, giu);
      const h = ray.intersectObject(corpo, true).find((c) => visibile(c.object) && !nelCofano(c.object));
      if (!h) continue;
      const p = h.point.clone().applyMatrix4(inv);
      if (p.y > y0 - 0.24 && p.y < y0 + 0.06) trovato = p;
    }
    tx.push(trovato ? trovato.x : NaN);
    ty.push(trovato ? trovato.y : NaN);
  }

  // colore reale del bordo: la texture è un atlante a isole, quindi si campiona invece di stirarla
  const mappa = (sc.mesh.material as THREE.MeshBasicMaterial).map;
  const tela = document.createElement('canvas');
  tela.width = tela.height = 512;
  const ctx = tela.getContext('2d', { willReadFrequently: true })!;
  if (mappa?.image) ctx.drawImage(mappa.image as CanvasImageSource, 0, 0, 512, 512);
  const dati = ctx.getImageData(0, 0, 512, 512).data;
  const canale = (k: number, c: number) => {
    const px = THREE.MathUtils.clamp(Math.floor(uv.getX(k) * 512), 0, 511);
    const py = THREE.MathUtils.clamp(Math.floor(uv.getY(k) * 512), 0, 511); // glTF: v parte dall'alto
    return dati[(py * 512 + px) * 4 + c] / 255;
  };
  const rossi: number[] = [], verdi: number[] = [], blu: number[] = [];
  for (let b = 0; b < N; b++) {
    const k = interno[b];
    rossi.push(k < 0 ? NaN : canale(k, 0));
    verdi.push(k < 0 ? NaN : canale(k, 1));
    blu.push(k < 0 ? NaN : canale(k, 2));
  }
  const colore = new THREE.Color();
  const colori: number[] = [];

  const posizioni: number[] = [], coordinate: number[] = [], indice: number[] = [];
  const RIGHE = 6;
  const colonne: number[] = [];
  for (let b = 0; b < N; b++) {
    const k = bordo[b], m = interno[b];
    const ux = mediana(bx, b), uy = mediana(by, b);
    if (k < 0 || m < 0 || !Number.isFinite(ux)) continue;
    const fx = mediana(tx, b), fy = mediana(ty, b);
    const fineX = (Number.isFinite(fx) ? fx : ux - 0.07) - 0.008;
    const fineY = (Number.isFinite(fy) ? fy : uy - 0.07) - 0.012;
    const inizioX = ux + 0.035, inizioY = uy - 0.012; // parte sotto la scansione: il bordo frastagliato resta sopra
    const z = -Z + ((b + 0.5) / N) * 2 * Z;
    colonne.push(b);
    for (let r = 0; r <= RIGHE; r++) {
      const s = r / RIGHE;
      posizioni.push(THREE.MathUtils.lerp(inizioX, fineX, s), THREE.MathUtils.lerp(inizioY, fineY, s) - 0.012 * Math.sin(Math.PI * s), z);
      coordinate.push(z * 5, s * 0.9);
      const luce = THREE.MathUtils.lerp(0.62, 0.2, s); // verso il paraurti il vano è in ombra
      colore.setRGB(mediana(rossi, b, 5), mediana(verdi, b, 5), mediana(blu, b, 5), THREE.SRGBColorSpace).multiplyScalar(luce);
      colori.push(colore.r, colore.g, colore.b);
    }
  }
  for (let c = 0; c < colonne.length - 1; c++) {
    if (colonne[c + 1] !== colonne[c] + 1) continue;
    for (let r = 0; r < RIGHE; r++) {
      const a = c * (RIGHE + 1) + r, b2 = a + RIGHE + 1;
      indice.push(a, b2, a + 1, a + 1, b2, b2 + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(posizioni, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(coordinate, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colori, 3));
  g.setIndex(indice);
  g.computeBoundingSphere();
  const raccordo = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tramaPolvere(), vertexColors: true, side: THREE.DoubleSide }));
  raccordo.name = 'raccordo-scansione';
  raccordo.userData.occlusore = true; // i clic non devono attraversarlo
  return raccordo;
}

/* ---------- pezzi veri ritagliati dalla scansione ---------- */

/**
 * Contorni tracciati sulla vista dall'alto della scansione (x, z).
 * `profondita`: quanto scende il pezzo dalla sua cima, per non prendere ciò che ha sotto.
 */
const ovale = (x: number, z: number, rx: number, rz: number): [number, number][] =>
  Array.from({ length: 14 }, (_, i) => [x + Math.cos((i / 14) * Math.PI * 2) * rx, z + Math.sin((i / 14) * Math.PI * 2) * rz]);

const PEZZI_SCAN: { tipo: string; id?: string; nome: string; profondita: number; yMax?: number; contorno: [number, number][] }[] = [
  {
    tipo: 'componente', id: 'centralina-batteria', nome: 'Coprimorsetto e fusibili della batteria', profondita: 0.05,
    contorno: [[0.284, -0.092], [0.322, -0.071], [0.389, -0.079], [0.39, -0.036], [0.329, -0.03], [0.304, -0.018], [0.284, -0.032]],
  },
  {
    tipo: 'vaschetta', nome: 'Vaschetta liquido di raffreddamento', profondita: 0.1,
    contorno: [[-0.612, -0.18], [-0.556, -0.187], [-0.518, -0.192], [-0.492, -0.196], [-0.473, -0.18], [-0.442, -0.146], [-0.421, -0.13], [-0.426, -0.092], [-0.432, -0.045], [-0.42, -0.026], [-0.442, -0.013], [-0.486, -0.026], [-0.527, -0.045], [-0.559, -0.054], [-0.587, -0.089], [-0.605, -0.133]],
  },
  {
    tipo: 'batteria', nome: 'Batteria', profondita: 0.11,
    contorno: [[0.316, -0.225], [0.493, -0.225], [0.504, -0.149], [0.502, -0.044], [0.396, -0.036], [0.323, -0.023], [0.288, -0.025], [0.283, -0.098], [0.32, -0.105]],
  },
  {
    tipo: 'scatola-filtro', nome: 'Scatola del filtro aria', profondita: 0.13,
    contorno: [[0.345, -0.012], [0.471, -0.016], [0.482, 0.051], [0.475, 0.129], [0.356, 0.135], [0.32, 0.107], [0.313, 0.04], [0.309, -0.001]],
  },
  {
    tipo: 'tappo-olio', nome: "Tappo dell'olio", profondita: 0.03,
    contorno: [[-0.21, -0.14], [-0.207, -0.152], [-0.196, -0.159], [-0.181, -0.16], [-0.168, -0.155], [-0.16, -0.144], [-0.162, -0.134], [-0.17, -0.125], [-0.181, -0.12], [-0.195, -0.12], [-0.205, -0.127]],
  },
  {
    tipo: 'bobina', nome: 'Bobina di accensione (uscite numerate)', profondita: 0.09, yMax: 0.205,
    contorno: [[0.123, -0.167], [0.128, -0.18], [0.112, -0.207], [0.168, -0.21], [0.176, -0.184], [0.182, -0.165], [0.188, -0.145], [0.192, -0.118], [0.133, -0.115], [0.126, -0.133], [0.128, -0.152]],
  },
  // componenti riconosciuti confrontando la scansione con le figure di ubicazione del manuale
  ...[-0.19, -0.115, -0.058, 0].map((x) => ({
    tipo: 'componente', id: 'iniettori', nome: 'Iniettori benzina', profondita: 0.05, contorno: ovale(x, -0.085, 0.02, 0.036),
  })),
  {
    tipo: 'componente', id: 'coperchio-punterie', nome: 'Coperchio punterie', profondita: 0.04,
    contorno: [[-0.26, -0.16], [0.085, -0.175], [0.09, -0.1], [-0.26, -0.095]],
  },
  {
    tipo: 'componente', id: 'alternatore', nome: 'Alternatore', profondita: 0.09,
    contorno: [[-0.327, 0.082], [-0.329, 0.015], [-0.259, 0.001], [-0.219, 0.037], [-0.213, 0.132], [-0.295, 0.141], [-0.32, 0.123]],
  },
  {
    tipo: 'componente', id: 'collettore-aspirazione', nome: 'Collettore di aspirazione', profondita: 0.13,
    contorno: [[-0.21, 0.033], [-0.133, 0.042], [-0.06, 0.02], [0.019, 0.006], [0.075, 0.015], [0.085, 0.125], [0.03, 0.16], [-0.196, 0.15]],
  },
  {
    tipo: 'componente', id: 'manicotto-aria', nome: 'Manicotto di aspirazione', profondita: 0.07,
    contorno: [[0.148, 0.076], [0.184, 0.044], [0.269, 0.044], [0.296, 0.071], [0.287, 0.116], [0.207, 0.125], [0.157, 0.112]],
  },
  {
    tipo: 'componente', id: 'centralina-motore', nome: 'Centralina motore (sotto il carter)', profondita: 0.05,
    contorno: [[0.534, -0.237], [0.66, -0.24], [0.665, -0.172], [0.66, -0.115], [0.642, -0.086], [0.577, -0.075], [0.548, -0.064], [0.536, -0.136]],
  },
  {
    tipo: 'componente', id: 'serbatoio-freni', nome: 'Serbatoio liquido freni', profondita: 0.05,
    contorno: [[0.565, -0.27], [0.63, -0.27], [0.63, -0.243], [0.6, -0.241], [0.565, -0.243]],
  },
  { tipo: 'componente', id: 'tappo-lavavetri', nome: 'Tappo del lavavetri', profondita: 0.025, contorno: ovale(0.538, 0.02, 0.03, 0.03) },
  {
    tipo: 'componente', id: 'riduttore-gpl', nome: 'Riduttore GPL (solo installatore)', profondita: 0.08,
    contorno: [[-0.412, -0.205], [-0.362, -0.217], [-0.337, -0.198], [-0.333, -0.158], [-0.365, -0.088], [-0.387, -0.091], [-0.415, -0.151]],
  },
  {
    tipo: 'componente', id: 'filtro-gpl', nome: 'Filtro GPL (solo installatore)', profondita: 0.09, yMax: 0.215,
    contorno: [[-0.285, -0.268], [-0.192, -0.268], [-0.2, -0.205], [-0.215, -0.176], [-0.265, -0.176], [-0.282, -0.215]],
  },
  {
    tipo: 'componente', id: 'paracalore', nome: 'Paracalore del collettore di scarico', profondita: 0.12, yMax: 0.06,
    contorno: [[-0.24, -0.5], [0.04, -0.51], [0.03, -0.38], [-0.23, -0.38]],
  },
  {
    tipo: 'componente', id: 'corpo-farfallato', nome: 'Corpo farfallato', profondita: 0.15, yMax: 0.2,
    contorno: [[0.104, 0.06], [0.15, 0.06], [0.165, 0.12], [0.115, 0.125], [0.1, 0.09]],
  },
  {
    tipo: 'componente', id: 'fascetta-cavi', nome: 'Fascetta dei cavi candela', profondita: 0.03, yMax: 0.2,
    contorno: [[0.064, -0.24], [0.104, -0.245], [0.094, -0.18], [0.064, -0.18]],
  },
  {
    tipo: 'componente', id: 'manicotto-liquido', nome: 'Manicotto del liquido di raffreddamento', profondita: 0.05,
    contorno: [[-0.42, -0.06], [-0.385, -0.065], [-0.365, -0.04], [-0.378, 0.095], [-0.41, 0.095], [-0.41, -0.02]],
  },
  {
    tipo: 'componente', id: 'serratura-cofano', nome: 'Serratura del cofano', profondita: 0.06,
    contorno: [[0.012, 0.305], [0.09, 0.298], [0.108, 0.34], [0.098, 0.375], [0.025, 0.375], [0.012, 0.35]],
  },
  {
    tipo: 'componente', id: 'traversa-anteriore', nome: 'Traversa anteriore', profondita: 0.07,
    contorno: [[-0.24, 0.235], [0.015, 0.235], [0.02, 0.3], [-0.035, 0.31], [-0.04, 0.37], [-0.24, 0.37]],
  },
];

function dentroPoligono(x: number, z: number, p: [number, number][]) {
  let dentro = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) dentro = !dentro;
  }
  return dentro;
}

/** Stacca dalla scansione i triangoli di ogni pezzo: clic e contorno seguono la sua forma vera. */
export function ritagliaPezzi(sc: ScanVano): THREE.Mesh[] {
  const geo = sc.mesh.geometry as THREE.BufferGeometry;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
  const idx = geo.index!.array;
  const forme = PEZZI_SCAN.map((d) => {
    const poligono = d.contorno.map(([x, z]) => {
      const p = daScan(x, 0, z);
      return [p.x, p.z] as [number, number];
    });
    const xs = poligono.map((p) => p[0]), zs = poligono.map((p) => p[1]);
    return { d, poligono, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), candidati: [] as number[], quote: [] as number[] };
  });
  const yLimite = (d: (typeof PEZZI_SCAN)[number]) => (d.yMax === undefined ? Infinity : daScan(0, d.yMax, 0).y);
  const centro = (i: number) => ({
    x: (pos.getX(idx[i]) + pos.getX(idx[i + 1]) + pos.getX(idx[i + 2])) / 3,
    y: (pos.getY(idx[i]) + pos.getY(idx[i + 1]) + pos.getY(idx[i + 2])) / 3,
    z: (pos.getZ(idx[i]) + pos.getZ(idx[i + 1]) + pos.getZ(idx[i + 2])) / 3,
  });
  const assegnati = new Int8Array(idx.length / 3).fill(-1);
  for (let i = 0; i < idx.length; i += 3) {
    const c = centro(i);
    for (let k = 0; k < forme.length; k++) {
      const f = forme[k];
      if (c.x < f.x0 || c.x > f.x1 || c.z < f.z0 || c.z > f.z1 || c.y > yLimite(f.d)) continue;
      if (dentroPoligono(c.x, c.z, f.poligono)) {
        f.candidati.push(i);
        f.quote.push(c.y);
        break;
      }
    }
  }
  // la cima si misura al 97° percentile, così un filo isolato non la falsa
  forme.forEach((f, k) => {
    const ordinate = [...f.quote].sort((a, b) => a - b);
    const cima = ordinate[Math.floor(ordinate.length * 0.97)] ?? 0;
    f.candidati.forEach((i, n) => {
      if (f.quote[n] > cima - f.d.profondita) assegnati[i / 3] = k;
    });
  });
  const tenuti: number[] = [];
  const pezzi: number[][] = forme.map(() => []);
  for (let i = 0; i < idx.length; i += 3) {
    const k = assegnati[i / 3];
    (k >= 0 ? pezzi[k] : tenuti).push(idx[i], idx[i + 1], idx[i + 2]);
  }
  const risultato = forme.map((f, k) => {
    const nuovi = new Map<number, number>();
    const posizioni: number[] = [], coordinate: number[] = [];
    const indice = pezzi[k].map((o) => {
      let n = nuovi.get(o);
      if (n === undefined) {
        n = nuovi.size;
        nuovi.set(o, n);
        posizioni.push(pos.getX(o), pos.getY(o), pos.getZ(o));
        if (uv) coordinate.push(uv.getX(o), uv.getY(o));
      }
      return n;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(posizioni, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(coordinate, 2));
    g.setIndex(indice);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, sc.mesh.material);
    m.userData.pezzo = f.d.id ? { tipo: f.d.tipo, id: f.d.id } : { tipo: f.d.tipo };
    m.userData.nome = f.d.nome;
    return m;
  });
  geo.setIndex(tenuti);
  return risultato;
}

/**
 * Raggio veloce sulla scansione: con 400 mila triangoli quello normale rallenterebbe ogni
 * movimento del mouse, quindi i triangoli vengono divisi in celle e si controllano solo quelle attraversate.
 */
export function creaOcclusore(mesh: THREE.Mesh) {
  const CELLA = 0.03;
  const geo = mesh.geometry as THREE.BufferGeometry;
  geo.computeBoundingBox();
  const box = geo.boundingBox!.clone().expandByScalar(0.001);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const idx = geo.index!.array;
  const dim = box.getSize(new THREE.Vector3());
  const nx = Math.ceil(dim.x / CELLA) + 1, ny = Math.ceil(dim.y / CELLA) + 1, nz = Math.ceil(dim.z / CELLA) + 1;
  const cx = (x: number) => THREE.MathUtils.clamp(Math.floor((x - box.min.x) / CELLA), 0, nx - 1);
  const cy = (y: number) => THREE.MathUtils.clamp(Math.floor((y - box.min.y) / CELLA), 0, ny - 1);
  const cz = (z: number) => THREE.MathUtils.clamp(Math.floor((z - box.min.z) / CELLA), 0, nz - 1);
  const celle = new Map<number, number[]>();
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const x0 = cx(Math.min(pos.getX(a), pos.getX(b), pos.getX(c))), x1 = cx(Math.max(pos.getX(a), pos.getX(b), pos.getX(c)));
    const y0 = cy(Math.min(pos.getY(a), pos.getY(b), pos.getY(c))), y1 = cy(Math.max(pos.getY(a), pos.getY(b), pos.getY(c)));
    const z0 = cz(Math.min(pos.getZ(a), pos.getZ(b), pos.getZ(c))), z1 = cz(Math.max(pos.getZ(a), pos.getZ(b), pos.getZ(c)));
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const k = x + y * nx + z * nx * ny;
      const l = celle.get(k);
      if (l) l.push(i);
      else celle.set(k, [i]);
    }
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const punto = new THREE.Vector3(), colpo = new THREE.Vector3();
  /** Distanza del primo punto della scansione lungo il raggio (in coordinate della scansione). */
  return (raggio: THREE.Ray): number => {
    let t = 0;
    if (!box.containsPoint(raggio.origin)) {
      if (!raggio.intersectBox(box, punto)) return Infinity;
      t = punto.distanceTo(raggio.origin);
    }
    const fine = (() => {
      // uscita dal riquadro: si cerca partendo dal fondo del raggio
      const lontano = raggio.at(t + box.getSize(punto).length() + 0.1, new THREE.Vector3());
      const inverso = new THREE.Ray(lontano, raggio.direction.clone().negate());
      const u = inverso.intersectBox(box, punto);
      return u ? u.distanceTo(raggio.origin) : t;
    })();
    const visti = new Set<number>();
    let migliore = Infinity;
    for (; t <= fine + CELLA; t += CELLA * 0.45) {
      if (migliore < t - CELLA) break;
      raggio.at(t, punto);
      const k = cx(punto.x) + cy(punto.y) * nx + cz(punto.z) * nx * ny;
      if (visti.has(k)) continue;
      visti.add(k);
      const l = celle.get(k);
      if (!l) continue;
      for (const i of l) {
        a.fromBufferAttribute(pos, idx[i]);
        b.fromBufferAttribute(pos, idx[i + 1]);
        c.fromBufferAttribute(pos, idx[i + 2]);
        if (raggio.intersectTriangle(a, b, c, false, colpo)) migliore = Math.min(migliore, colpo.distanceTo(raggio.origin));
      }
    }
    return migliore;
  };
}
