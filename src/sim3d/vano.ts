/**
 * Vano motore della Fiesta Mk7 1.25 Duratec, disposto come nelle foto del modello:
 * guardando dal davanti, a sinistra (lato destro dell'auto) vaschetta del liquido e alternatore,
 * al centro il coperchio punterie nero con davanti il collettore di aspirazione a 4 condotti,
 * a destra (lato sinistro dell'auto) batteria con coprimorsetto rosso, scatola del filtro aria,
 * serbatoio liquido freni e tappo blu del lavavetri; davanti la traversa con la serratura del cofano,
 * dietro le griglie sotto il parabrezza. Misure realistiche ma non da manuale.
 * Coordinate locali dell'auto (x dal muso, +z = lato sinistro dell'auto).
 */
import * as THREE from 'three';
import { cliccabile, creaCandela, etichetta } from './modelli';
import { lineaCofano, MAT_AUTO } from './auto';

export let X_POZZETTI = 0.74;
export const POZZETTI_Z = [-0.3, -0.18, -0.06, 0.06]; // cilindri 1..4 (cilindro 1 lato distribuzione, a destra dell'auto)
export let Y_TESTA_CANDELA = 0.785;
/** Con la scansione la testa della candela segue la quota reale del motore. */
export function impostaYTesta(y: number) {
  Y_TESTA_CANDELA = y;
}
export function impostaXPozzetti(x: number) {
  X_POZZETTI = x;
}
export const USCITE_BOBINA = [0, 1, 2, 3].map((i) => new THREE.Vector3(X_POZZETTI - 0.045 + i * 0.03, 0.85, -0.47));
export const ABBASSAMENTO_VANO = -0.1;

export interface Vano {
  gruppo: THREE.Group;
  candele: THREE.Group[];
  cappucci: THREE.Group[];
  cavi: THREE.Mesh[];
  etichetteCavi: THREE.Sprite[];
  collettore: THREE.Mesh;
  pozzetti: THREE.Mesh[];
  numeriPozzetti: THREE.Sprite[];
  numeriBobina: THREE.Sprite[];
}

const M = {
  plasticaNera: () => new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.62, metalness: 0.05 }),
  plasticaOpaca: () => new THREE.MeshStandardMaterial({ color: 0x1d1f21, roughness: 0.85 }),
  alluminio: () => new THREE.MeshStandardMaterial({ color: 0x9da2a6, roughness: 0.42, metalness: 0.75 }),
  ghisa: () => new THREE.MeshStandardMaterial({ color: 0x55595c, roughness: 0.7, metalness: 0.5 }),
  gommaTubi: () => new THREE.MeshStandardMaterial({ color: 0x111213, roughness: 0.7 }),
  latteo: () => new THREE.MeshPhysicalMaterial({ color: 0xece6d8, roughness: 0.35, transmission: 0.25, transparent: true, opacity: 0.9 }),
  etichetta: () => new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.6 }),
};

function scatola(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, r = 0.01) {
  // scatola con spigoli smussati (estrusione di un rettangolo arrotondato)
  const s = new THREE.Shape();
  const rr = Math.min(r, w / 2, h / 2);
  s.moveTo(-w / 2 + rr, -h / 2);
  s.lineTo(w / 2 - rr, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rr);
  s.lineTo(w / 2, h / 2 - rr); s.quadraticCurveTo(w / 2, h / 2, w / 2 - rr, h / 2);
  s.lineTo(-w / 2 + rr, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rr);
  s.lineTo(-w / 2, -h / 2 + rr); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * rr, bevelEnabled: true, bevelSize: rr, bevelThickness: rr, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(d - 2 * rr) / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  return m;
}

function tubo(punti: [number, number, number][], r: number, mat: THREE.Material, segmenti = 32) {
  const c = new THREE.CatmullRomCurve3(punti.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(c, segmenti, r, 10), mat);
}

function cilindro(r: number, h: number, mat: THREE.Material, x: number, y: number, z: number, asse: 'x' | 'y' | 'z' = 'y', seg = 24) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  if (asse === 'x') g.rotateZ(Math.PI / 2);
  if (asse === 'z') g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  return m;
}

/** Etichetta adesiva disegnata su canvas (righe di testo finto). */
function adesivo(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = '#f2f2ee';
  x.fillRect(0, 0, 128, 64);
  x.fillStyle = '#e8b400';
  x.fillRect(4, 4, 22, 22);
  x.fillStyle = '#222';
  for (let i = 0; i < 6; i++) x.fillRect(32, 6 + i * 9, 80 - (i % 3) * 12, 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
}

/** Grana della plastica stampata (rumore fine) da usare come rilievo. */
let granaCache: THREE.Texture | null = null;
function grana() {
  if (granaCache) return granaCache;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  const img = x.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + Math.random() * 60;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  granaCache = t;
  return t;
}

function plasticaGranulosa(colore: number, ruvidita = 0.7) {
  return new THREE.MeshStandardMaterial({ color: colore, roughness: ruvidita, metalness: 0.02, bumpMap: grana(), bumpScale: 0.6 });
}

function targhetta(testo: string, w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = '#16181a';
  x.fillRect(0, 0, 256, 64);
  x.fillStyle = '#b9bec2';
  x.font = 'bold 34px system-ui, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(testo, 128, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.3 }));
}

/** Dettagli che rendono il motore credibile: viti, flauto e iniettori, cablaggi, servofreno, tubi, paracalore. */
function dettagliMotore(v: THREE.Group, zMotore: number) {
  const ferro = new THREE.MeshStandardMaterial({ color: 0x8b9096, metalness: 0.85, roughness: 0.35 });
  const zincato = new THREE.MeshStandardMaterial({ color: 0xb7b19a, metalness: 0.8, roughness: 0.4 });
  const plastica = plasticaGranulosa(0x17191b, 0.65);
  const plasticaGrigia = plasticaGranulosa(0x5a5f63, 0.6);
  const gomma = new THREE.MeshStandardMaterial({ color: 0x0e0f10, roughness: 0.75 });
  const corrugato = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.6, bumpMap: grana(), bumpScale: 2 });

  // grana su tutta la plastica nera già presente
  v.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && !Array.isArray(m) && m.color && m.color.getHex() < 0x202020 && !m.map && m.roughness > 0.5) {
      m.bumpMap = grana();
      m.bumpScale = 0.5;
    }
  });

  // viti del coperchio punterie lungo il bordo
  for (const dx of [-0.095, 0.095]) {
    for (let i = 0; i < 5; i++) {
      const vite = cilindro(0.008, 0.012, ferro, 0.74 + dx, 0.765, zMotore - 0.27 + i * 0.135, 'y', 6);
      v.add(vite);
    }
  }
  // targhetta in rilievo sul coperchio
  const plate = targhetta('1.25 16V', 0.11, 0.028);
  plate.rotation.x = -Math.PI / 2;
  plate.position.set(0.79, 0.7635, -0.05);
  v.add(plate);
  // guarnizione nera tra testata e coperchio
  const guarn = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.006, 0.625), gomma);
  guarn.position.set(0.74, 0.69, zMotore);
  v.add(guarn);

  // flauto benzina con 4 iniettori sui condotti di aspirazione
  v.add(tubo([[0.56, 0.765, -0.36], [0.56, 0.765, 0.12]], 0.009, ferro, 8));
  POZZETTI_Z.forEach((z) => {
    v.add(cilindro(0.008, 0.045, plasticaGrigia, 0.56, 0.74, z, 'y', 12));
    const connettore = scatola(0.02, 0.016, 0.024, plasticaGrigia, 0.545, 0.775, z, 0.003);
    v.add(connettore);
  });
  // raccordo della tubazione benzina
  v.add(tubo([[0.56, 0.765, 0.12], [0.55, 0.75, 0.2], [0.5, 0.62, 0.26], [0.45, 0.5, 0.3]], 0.005, zincato, 20));

  // cablaggio motore in guaina corrugata con diramazioni agli iniettori
  v.add(tubo([[0.6, 0.735, -0.42], [0.6, 0.745, -0.2], [0.6, 0.745, 0.05], [0.62, 0.73, 0.2], [0.7, 0.7, 0.3]], 0.011, corrugato, 40));
  POZZETTI_Z.forEach((z) => v.add(tubo([[0.6, 0.745, z + 0.03], [0.575, 0.775, z + 0.015], [0.548, 0.782, z]], 0.004, corrugato, 8)));

  // paracalore sopra il collettore di scarico (lamiera nervata)
  const paracalore = new THREE.Group();
  const lamiera = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.52), zincato);
  paracalore.add(lamiera);
  for (let i = 0; i < 9; i++) {
    const nerv = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.006, 0.01), zincato);
    nerv.position.set(0, 0.008, -0.24 + i * 0.06);
    paracalore.add(nerv);
  }
  paracalore.position.set(0.9, 0.57, zMotore);
  paracalore.rotation.z = -0.4;
  v.add(paracalore);

  // servofreno e pompa freni sulla paratia (lato guida)
  const servo = cilindro(0.1, 0.08, plastica, 0.94, 0.6, 0.21, 'x', 40);
  v.add(servo);
  v.add(cilindro(0.082, 0.082, new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.5 }), 0.94, 0.6, 0.21, 'x', 40));
  v.add(cilindro(0.022, 0.1, ferro, 0.86, 0.62, 0.21, 'x', 16));
  v.add(tubo([[0.82, 0.62, 0.21], [0.76, 0.6, 0.18], [0.7, 0.52, 0.16]], 0.003, zincato, 16));
  v.add(tubo([[0.82, 0.61, 0.23], [0.8, 0.55, 0.3], [0.76, 0.45, 0.32]], 0.003, zincato, 16));

  // centralina motore/scatola fusibili vicino alla batteria
  const fusibili = scatola(0.1, 0.06, 0.13, plastica, 0.36, 0.64, 0.58, 0.01);
  v.add(fusibili);
  v.add(scatola(0.1, 0.012, 0.13, plasticaGrigia, 0.36, 0.676, 0.58, 0.004));

  // tubo superiore del radiatore e tubo del riscaldamento
  v.add(tubo([[0.62, 0.62, -0.45], [0.5, 0.64, -0.5], [0.34, 0.6, -0.52], [0.24, 0.56, -0.5]], 0.022, gomma, 40));
  v.add(cilindro(0.028, 0.02, ferro, 0.62, 0.62, -0.45, 'z', 16)); // fascetta
  v.add(cilindro(0.028, 0.02, ferro, 0.26, 0.565, -0.5, 'x', 16));
  v.add(tubo([[0.82, 0.55, -0.4], [0.9, 0.58, -0.3], [0.96, 0.6, -0.15]], 0.012, gomma, 24));
  v.add(tubo([[0.82, 0.52, -0.36], [0.92, 0.54, -0.25], [0.96, 0.56, -0.1]], 0.012, gomma, 24));

  // supporto motore lato distribuzione
  v.add(scatola(0.12, 0.08, 0.08, plastica, 0.72, 0.62, -0.56, 0.01));
  v.add(cilindro(0.012, 0.03, ferro, 0.72, 0.665, -0.56, 'y', 6));

  // sensore e connettori sul corpo farfallato
  v.add(scatola(0.03, 0.03, 0.02, plasticaGrigia, 0.47, 0.67, 0.21, 0.005));
  v.add(tubo([[0.47, 0.685, 0.21], [0.52, 0.72, 0.22], [0.6, 0.735, 0.22]], 0.004, corrugato, 12));
}

export function creaVanoMk7(): Vano {
  const v = new THREE.Group();
  const nero = M.plasticaNera();
  const opaco = M.plasticaOpaca();
  const tubi = M.gommaTubi();
  const vernice = MAT_AUTO.vernice();
  vernice.side = THREE.DoubleSide;

  /* ---------- struttura del vano ---------- */
  // fondo scuro e ombra
  const fondo = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.02, 1.3), new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 1 }));
  fondo.position.set(0.66, 0.3, 0);
  v.add(fondo);
  // pareti interne dei parafanghi in tinta
  for (const l of [1, -1]) {
    const parete = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.4, 0.015), vernice);
    parete.position.set(0.6, 0.5, l * 0.56);
    parete.userData.soloCarrozzeriaGenerata = true;
    v.add(parete);
    // mensola in tinta sopra il passaruota (copre la ruota vista dall'alto), che segue il bordo del cofano
    const pos: number[] = [];
    const idx: number[] = [];
    const n = 20;
    for (let i = 0; i <= n; i++) {
      const x = 0.18 + (0.98 - 0.18) * (i / n);
      const y = lineaCofano(x) + 0.075; // il vano è abbassato di 0,1 m: in coordinate dell'auto la mensola sta 2,5 cm sotto il cofano
      pos.push(x, y, l * 0.555, x, y + 0.01, l * 0.8);
    }
    for (let i = 0; i < n; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    const gm = new THREE.BufferGeometry();
    gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gm.setIndex(idx);
    gm.computeVertexNormals();
    const mensola = new THREE.Mesh(gm, vernice);
    mensola.userData.soloCarrozzeriaGenerata = true;
    v.add(mensola);
    // duomi degli ammortizzatori
    const duomo = cilindro(0.075, 0.05, vernice, 0.88, lineaCofano(0.88) + 0.09, l * 0.67);
    v.add(duomo);
    const cappellotto = cilindro(0.045, 0.02, opaco, 0.88, lineaCofano(0.88) + 0.12, l * 0.67);
    v.add(cappellotto);
  }
  // traversa anteriore nera con serratura del cofano e adesivi
  v.add(scatola(0.07, 0.07, 1.0, opaco, 0.16, lineaCofano(0.16) - 0.07, 0, 0.01));
  const pannelloAnt = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 1.4), vernice);
  pannelloAnt.position.set(0.12, lineaCofano(0.12) - 0.025, 0);
  pannelloAnt.userData.soloCarrozzeriaGenerata = true;
  v.add(pannelloAnt);
  const serratura = scatola(0.06, 0.05, 0.1, M.alluminio(), 0.17, lineaCofano(0.17) - 0.03, 0, 0.005);
  v.add(serratura);
  const gancio = tubo([[0.15, lineaCofano(0.15) - 0.01, -0.04], [0.13, lineaCofano(0.13) + 0.005, 0], [0.15, lineaCofano(0.15) - 0.01, 0.04]], 0.005, M.alluminio());
  v.add(gancio);
  const ad1 = adesivo(0.09, 0.045);
  ad1.rotation.x = -Math.PI / 2;
  ad1.position.set(0.16, lineaCofano(0.16) - 0.034, -0.25);
  v.add(ad1);
  const ad2 = adesivo(0.07, 0.04);
  ad2.rotation.x = -Math.PI / 2;
  ad2.position.set(0.16, lineaCofano(0.16) - 0.034, 0.3);
  v.add(ad2);
  // radiatore dietro la traversa
  v.add(scatola(0.05, 0.3, 0.95, new THREE.MeshStandardMaterial({ color: 0x26292c, roughness: 0.8, metalness: 0.3 }), 0.23, 0.48, 0, 0.01));
  // paratia e griglie sotto il parabrezza (due prese con feritoie)
  v.add(scatola(0.12, 0.08, 1.44, opaco, 1.02, lineaCofano(1.02) - 0.03, 0, 0.02));
  for (const z of [-0.32, 0.32]) {
    v.add(scatola(0.09, 0.012, 0.42, new THREE.MeshStandardMaterial({ color: 0x0b0c0d }), 1.02, lineaCofano(1.02) + 0.012, z, 0.004));
    for (let i = 0; i < 9; i++) {
      const fer = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.006, 0.006), opaco);
      fer.position.set(1.02, lineaCofano(1.02) + 0.02, z - 0.18 + i * 0.045);
      v.add(fer);
    }
  }
  const paratia = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 1.44), new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.9 }));
  paratia.position.set(0.98, 0.55, 0);
  v.add(paratia);

  /* ---------- motore ---------- */
  const zMotore = -0.12;
  // basamento e testata in alluminio
  v.add(scatola(0.3, 0.32, 0.66, M.alluminio(), 0.7, 0.45, zMotore, 0.02));
  v.add(scatola(0.26, 0.07, 0.64, M.alluminio(), 0.74, 0.65, zMotore, 0.01));
  // coperchio punterie nero con nervature
  const coperchio = scatola(0.24, 0.07, 0.62, nero, 0.74, 0.725, zMotore, 0.02);
  cliccabile(coperchio, { tipo: 'carrozzeria' }, 'Coperchio punterie (motore 1.25 Duratec)');
  v.add(coperchio);
  for (let i = 0; i < 6; i++) {
    const nerv = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.56), opaco);
    nerv.position.set(0.66 + i * 0.03, 0.763, zMotore);
    if (i === 2 || i === 3) continue;
    v.add(nerv);
  }
  const scritta = adesivo(0.08, 0.03);
  scritta.rotation.x = -Math.PI / 2;
  scritta.position.set(0.8, 0.762, 0.12);
  v.add(scritta);
  // pozzetti candele
  const pozzetti: THREE.Mesh[] = [];
  const numeriPozzetti: THREE.Sprite[] = [];
  const numeriBobina: THREE.Sprite[] = [];
  POZZETTI_Z.forEach((z, i) => {
    const pozzetto = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.006, 20), new THREE.MeshStandardMaterial({ color: 0x030303 }));
    pozzetto.position.set(X_POZZETTI, 0.764, z);
    cliccabile(pozzetto, { tipo: 'candela', cilindro: i + 1 }, `Pozzetto candela cilindro ${i + 1}`);
    v.add(pozzetto);
    pozzetti.push(pozzetto);
    const n = etichetta(String(i + 1), '#ffffff', 0.03);
    n.position.set(X_POZZETTI - 0.065, 0.79, z);
    v.add(n);
    numeriPozzetti.push(n);
  });
  // tappo olio (nero con anello giallo)
  const tappo = new THREE.Group();
  tappo.add(cilindro(0.028, 0.02, nero, 0, 0, 0));
  tappo.add(cilindro(0.029, 0.005, new THREE.MeshStandardMaterial({ color: 0xe0b100 }), 0, 0.011, 0));
  tappo.position.set(0.8, 0.77, 0.12);
  cliccabile(tappo, { tipo: 'tappo-olio' }, "Tappo dell'olio");
  v.add(tappo);

  // collettore di aspirazione davanti: polmone + 4 condotti curvi
  const polmone = scatola(0.09, 0.1, 0.6, nero, 0.43, 0.56, zMotore, 0.03);
  v.add(polmone);
  POZZETTI_Z.forEach((z) => {
    v.add(tubo([[0.45, 0.6, z], [0.47, 0.69, z], [0.55, 0.72, z], [0.62, 0.66, z]], 0.026, nero, 24));
  });
  // corpo farfallato e manicotto aspirazione corrugato verso la scatola filtro
  v.add(cilindro(0.04, 0.06, M.alluminio(), 0.47, 0.62, 0.21, 'z'));
  const manicotto = tubo([[0.47, 0.62, 0.24], [0.5, 0.66, 0.3], [0.56, 0.68, 0.36], [0.62, 0.68, 0.4]], 0.045, tubi, 40);
  v.add(manicotto);
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    const anello = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.004, 6, 20), tubi);
    anello.position.set(0.48 + t * 0.12, 0.635 + t * 0.045, 0.26 + t * 0.13);
    anello.lookAt(new THREE.Vector3(0.62, 0.68, 0.42));
    v.add(anello);
  }

  // collettore di scarico dietro il motore (brilla se caldo)
  const collettore = scatola(0.06, 0.1, 0.5, new THREE.MeshStandardMaterial({ color: 0x5b3a2a, roughness: 0.9, emissive: 0x000000 }), 0.9, 0.5, zMotore, 0.01);
  v.add(collettore);

  // alternatore e cinghia (lato distribuzione, davanti a sinistra nella foto)
  const alternatore = new THREE.Group();
  alternatore.add(cilindro(0.065, 0.11, M.alluminio(), 0, 0, 0, 'z', 28));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const aletta = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.02, 0.1), M.ghisa());
    aletta.position.set(Math.cos(a) * 0.068, Math.sin(a) * 0.068, 0);
    aletta.rotation.z = a;
    alternatore.add(aletta);
  }
  alternatore.add(cilindro(0.03, 0.03, M.ghisa(), 0, 0, -0.07, 'z'));
  alternatore.position.set(0.47, 0.44, -0.5);
  v.add(alternatore);
  v.add(tubo([[0.47, 0.44, -0.585], [0.6, 0.38, -0.59], [0.7, 0.44, -0.59], [0.6, 0.5, -0.59], [0.47, 0.44, -0.585]], 0.006, tubi, 40));
  // coperchio cinghia di distribuzione
  v.add(scatola(0.28, 0.36, 0.03, opaco, 0.7, 0.5, -0.46, 0.02));

  // bobina con 4 uscite numerate sul fianco della testata
  const bobina = scatola(0.12, 0.09, 0.08, nero, X_POZZETTI, 0.8, -0.47, 0.01);
  cliccabile(bobina, { tipo: 'bobina' }, 'Bobina di accensione (uscite numerate)');
  v.add(bobina);
  USCITE_BOBINA.forEach((p, i) => {
    v.add(cilindro(0.008, 0.02, nero, p.x, p.y - 0.005, p.z));
    const n = etichetta(String(i + 1), '#ffd23f', 0.026);
    n.position.set(p.x, p.y + 0.04, p.z - 0.04);
    v.add(n);
    numeriBobina.push(n);
  });

  /* ---------- lato sinistro della foto (destra dell'auto) ---------- */
  // vaschetta del liquido di raffreddamento lattea con tappo nero e tubi
  const vaschetta = new THREE.Group();
  vaschetta.add(scatola(0.22, 0.15, 0.17, M.latteo(), 0, 0, 0, 0.035));
  vaschetta.add(cilindro(0.035, 0.035, nero, -0.04, 0.09, 0.02));
  const livello = new THREE.Mesh(new THREE.BoxGeometry(0.222, 0.002, 0.172), new THREE.MeshStandardMaterial({ color: 0xc8a04a, transparent: true, opacity: 0.5 }));
  livello.position.y = 0.01;
  vaschetta.add(livello);
  vaschetta.position.set(0.66, lineaCofano(0.66) + 0.0, -0.64);
  cliccabile(vaschetta, { tipo: 'vaschetta' }, 'Vaschetta liquido di raffreddamento');
  v.add(vaschetta);
  v.add(tubo([[0.84, 0.62, -0.53], [0.8, 0.58, -0.45], [0.82, 0.62, -0.36]], 0.01, tubi));
  v.add(tubo([[0.88, 0.6, -0.62], [0.8, 0.45, -0.6], [0.6, 0.4, -0.55], [0.35, 0.42, -0.45]], 0.018, tubi));

  /* ---------- lato destro della foto (sinistra dell'auto) ---------- */
  // batteria con coprimorsetto rosso
  const batteria = new THREE.Group();
  batteria.add(scatola(0.17, 0.17, 0.24, nero, 0, 0, 0, 0.008));
  const etBatt = adesivo(0.12, 0.06);
  etBatt.rotation.x = -Math.PI / 2;
  etBatt.position.set(0, 0.086, 0.02);
  batteria.add(etBatt);
  batteria.add(scatola(0.07, 0.04, 0.07, new THREE.MeshStandardMaterial({ color: 0xc8211a, roughness: 0.5 }), -0.03, 0.1, -0.08, 0.01));
  batteria.add(cilindro(0.012, 0.025, M.ghisa(), -0.03, 0.095, 0.09));
  batteria.position.set(0.84, 0.56, 0.46);
  cliccabile(batteria, { tipo: 'batteria' }, 'Batteria');
  v.add(batteria);
  v.add(tubo([[0.83, 0.68, 0.34], [0.78, 0.66, 0.28], [0.7, 0.6, 0.25]], 0.009, new THREE.MeshStandardMaterial({ color: 0xa31a14, roughness: 0.6 })));
  // scatola del filtro aria davanti alla batteria
  const filtro = new THREE.Group();
  filtro.add(scatola(0.24, 0.12, 0.26, nero, 0, 0, 0, 0.02));
  filtro.add(scatola(0.22, 0.02, 0.24, opaco, 0, 0.065, 0, 0.01));
  for (const [dx, dz] of [[-0.1, -0.11], [0.1, -0.11], [-0.1, 0.11], [0.1, 0.11]]) filtro.add(cilindro(0.008, 0.01, M.alluminio(), dx, 0.077, dz));
  filtro.position.set(0.6, 0.66, 0.48);
  cliccabile(filtro, { tipo: 'scatola-filtro' }, 'Scatola del filtro aria');
  v.add(filtro);
  // serbatoio liquido freni (angolo verso il parabrezza)
  const freni = new THREE.Group();
  freni.add(scatola(0.08, 0.07, 0.1, M.latteo(), 0, 0, 0, 0.015));
  freni.add(cilindro(0.025, 0.025, new THREE.MeshStandardMaterial({ color: 0x1a1a1a }), 0, 0.045, 0));
  freni.position.set(0.95, lineaCofano(0.95) + 0.03, 0.5);
  v.add(freni);
  // tappo blu del lavavetri
  v.add(cilindro(0.025, 0.02, new THREE.MeshStandardMaterial({ color: 0x2c63c8, roughness: 0.5 }), 0.36, lineaCofano(0.36) - 0.02, 0.52));
  // astina olio gialla
  v.add(tubo([[0.58, 0.55, 0.12], [0.57, 0.66, 0.13], [0.56, 0.72, 0.14]], 0.004, M.alluminio()));
  const maniglia = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 8, 16), new THREE.MeshStandardMaterial({ color: 0xf2c500, roughness: 0.5 }));
  maniglia.position.set(0.56, 0.74, 0.14);
  maniglia.rotation.y = Math.PI / 2;
  v.add(maniglia);
  // cablaggi e tubi vari
  v.add(tubo([[0.95, 0.72, 0.3], [0.9, 0.78, 0.1], [0.88, 0.79, -0.15], [0.9, 0.76, -0.35]], 0.012, tubi));
  v.add(tubo([[0.5, 0.5, 0.0], [0.45, 0.56, 0.15], [0.5, 0.6, 0.3], [0.62, 0.6, 0.38]], 0.008, tubi));

  dettagliMotore(v, zMotore);

  /* ---------- candele, cappucci, cavi (posizionati dalla scena) ---------- */
  const candele: THREE.Group[] = [];
  const cappucci: THREE.Group[] = [];
  const cavi: THREE.Mesh[] = [];
  const etichetteCavi: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) {
    const c = creaCandela(false);
    cliccabile(c, { tipo: 'candela', cilindro: i + 1 }, `Candela cilindro ${i + 1}`);
    v.add(c);
    candele.push(c);
    const cap = new THREE.Group();
    const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.6 }));
    corpo.position.y = 0.04;
    const fascia = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.01, 14), new THREE.MeshStandardMaterial({ color: 0x8a1c1c }));
    fascia.position.y = 0.07;
    cap.add(corpo, fascia);
    cliccabile(cap, { tipo: 'cavo', n: i + 1 }, `Cavo candela n° ${i + 1}`);
    v.add(cap);
    cappucci.push(cap);
    const cavo = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 0.5 }));
    cliccabile(cavo, { tipo: 'cavo', n: i + 1 }, `Cavo candela n° ${i + 1}`);
    v.add(cavo);
    cavi.push(cavo);
    const et = etichetta(String(i + 1), '#ffd23f', 0.026);
    v.add(et);
    etichetteCavi.push(et);
  }

  v.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  v.position.set(-1.97, ABBASSAMENTO_VANO, 0);
  return { gruppo: v, candele, cappucci, cavi, etichetteCavi, collettore, pozzetti, numeriPozzetti, numeriBobina };
}
