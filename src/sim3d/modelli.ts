/**
 * Modelli 3D low-poly costruiti con primitive di three.js (nessun file esterno).
 * Coordinate dell'auto: x dal muso (0) alla coda (3,95 m), y in alto, z laterale.
 * Disposizione del vano motore semplificata: non fedele al millimetro.
 */
import * as THREE from 'three';
import type { Pezzo } from '../sim/candele';
import { CAPANNONE } from './guida';

export const MAT = {
  argento: () => new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 0.65, roughness: 0.32 }),
  vetro: () => new THREE.MeshStandardMaterial({ color: 0x18222b, metalness: 0.3, roughness: 0.08, transparent: true, opacity: 0.88 }),
  plastica: () => new THREE.MeshStandardMaterial({ color: 0x1f2224, roughness: 0.8 }),
  gomma: () => new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.95 }),
  ruggine: () => new THREE.MeshStandardMaterial({ color: 0x7a4b30, roughness: 0.95, metalness: 0.2 }),
  metallo: () => new THREE.MeshStandardMaterial({ color: 0x8d9296, metalness: 0.7, roughness: 0.45 }),
  scuro: () => new THREE.MeshStandardMaterial({ color: 0x2a2d30, roughness: 0.9 }),
};

/** Segna un oggetto come cliccabile. */
export function cliccabile(o: THREE.Object3D, pezzo: Pezzo, nome: string) {
  o.traverse((m) => {
    m.userData.pezzo = pezzo;
    m.userData.nome = nome;
  });
  return o;
}

function ombre(o: THREE.Object3D) {
  o.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
}

function estrudi(shape: THREE.Shape, profondita: number, bevel = 0.04) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: profondita, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 16,
  });
  g.translate(0, 0, -profondita / 2);
  return g;
}

export function etichetta(testo: string, colore = '#ffd23f', dim = 0.06) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = 'rgba(0,0,0,0.75)';
  x.beginPath();
  x.arc(32, 32, 30, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = colore;
  x.font = 'bold 40px system-ui, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(testo, 32, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(dim, dim, dim);
  s.renderOrder = 10;
  return s;
}

/* ------------------------------------------------------------------ */
/* Auto                                                                */
/* ------------------------------------------------------------------ */

export interface Auto {
  gruppo: THREE.Group;
  cofano: THREE.Group;
  angoloChiuso: number;
  angoloAperto: number;
}

function ruota(x: number, z: number) {
  const g = new THREE.Group();
  const gomma = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.19, 32), MAT.gomma());
  gomma.rotation.x = Math.PI / 2;
  g.add(gomma);
  const cerchio = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.2, 28), MAT.ruggine());
  cerchio.rotation.x = Math.PI / 2;
  g.add(cerchio);
  const lato = Math.sign(z);
  const mozzo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), new THREE.MeshStandardMaterial({ color: 0x5a3b28, roughness: 1 }));
  mozzo.rotation.x = Math.PI / 2;
  mozzo.position.z = lato * 0.1;
  g.add(mozzo);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const foro = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.21, 10), MAT.gomma());
    foro.rotation.x = Math.PI / 2;
    foro.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0);
    g.add(foro);
  }
  g.position.set(x, 0.3, z);
  cliccabile(g, { tipo: 'ruota' }, 'Ruota (cerchio in acciaio senza copricerchio)');
  return g;
}

export function creaAuto(): Auto {
  const auto = new THREE.Group();
  const argento = MAT.argento();

  // abitacolo e coda
  const s = new THREE.Shape();
  s.moveTo(1.02, 0.32);
  s.lineTo(1.02, 0.86);
  s.lineTo(1.08, 0.9);
  s.lineTo(1.66, 1.4);
  s.quadraticCurveTo(1.75, 1.46, 1.95, 1.46);
  s.lineTo(3.25, 1.45);
  s.quadraticCurveTo(3.52, 1.44, 3.72, 1.3);
  s.lineTo(3.9, 1.02);
  s.lineTo(3.95, 0.62);
  s.lineTo(3.93, 0.32);
  s.lineTo(3.62, 0.32);
  s.absarc(3.25, 0.32, 0.37, 0, Math.PI, false);
  s.lineTo(1.02, 0.32);
  const abitacolo = new THREE.Mesh(estrudi(s, 1.62, 0.05), argento);
  cliccabile(abitacolo, { tipo: 'carrozzeria' }, 'Carrozzeria (grigio argento)');
  auto.add(abitacolo);

  // parafanghi anteriori
  const f = new THREE.Shape();
  f.moveTo(0.06, 0.24);
  f.lineTo(0.0, 0.42);
  f.quadraticCurveTo(0.0, 0.62, 0.12, 0.7);
  f.lineTo(1.12, 0.87);
  f.lineTo(1.12, 0.32);
  f.absarc(0.76, 0.32, 0.37, 0, Math.PI, false);
  f.lineTo(0.06, 0.24);
  for (const z of [-0.81, 0.81]) {
    const p = new THREE.Mesh(estrudi(f, 0.06, 0.02), argento);
    p.position.z = z;
    cliccabile(p, { tipo: 'carrozzeria' }, 'Parafango anteriore');
    auto.add(p);
  }

  // frontale: paraurti, muso, fondo vano, paratia
  const paraurti = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 1.68), MAT.plastica());
  paraurti.position.set(0.07, 0.34, 0);
  auto.add(paraurti);
  const muso = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 1.56), argento);
  muso.position.set(0.08, 0.57, 0);
  auto.add(muso);
  const griglia = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.7), MAT.scuro());
  griglia.position.set(0.0, 0.52, 0);
  auto.add(griglia);
  const fondo = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 1.56), MAT.scuro());
  fondo.position.set(0.58, 0.28, 0);
  auto.add(fondo);
  const paratia = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 1.56), MAT.scuro());
  paratia.position.set(1.0, 0.6, 0);
  auto.add(paratia);

  // fari e fanali
  for (const z of [-0.58, 0.58]) {
    const faro = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.32), new THREE.MeshStandardMaterial({ color: 0xe8eef2, emissive: 0x222222, roughness: 0.2 }));
    faro.position.set(0.14, 0.66, z);
    faro.rotation.z = -0.35;
    auto.add(faro);
    const fanale = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.12), new THREE.MeshStandardMaterial({ color: 0xa3221c, roughness: 0.3 }));
    fanale.position.set(3.88, 1.08, z * 1.22);
    auto.add(fanale);
    const specchio = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.12), argento);
    specchio.position.set(1.28, 1.02, z * 1.62);
    auto.add(specchio);
  }

  // vetri
  const v = new THREE.Shape();
  v.moveTo(1.18, 0.98);
  v.lineTo(1.66, 1.37);
  v.lineTo(3.2, 1.39);
  v.lineTo(3.66, 1.26);
  v.lineTo(3.8, 1.02);
  v.lineTo(1.18, 0.98);
  const vetriLaterali = new THREE.Mesh(estrudi(v, 1.74, 0), MAT.vetro());
  auto.add(vetriLaterali);
  for (const x of [2.18, 3.0]) {
    const montante = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 1.76), MAT.plastica());
    montante.position.set(x, 1.18, 0);
    auto.add(montante);
  }
  const quad = (a: THREE.Vector2, b: THREE.Vector2, w: number) => {
    const len = a.distanceTo(b);
    const geo = new THREE.PlaneGeometry(len, w);
    geo.rotateX(-Math.PI / 2);
    geo.rotateZ(Math.atan2(b.y - a.y, b.x - a.x));
    geo.translate((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.012, 0);
    const mat = MAT.vetro();
    mat.side = THREE.DoubleSide;
    return new THREE.Mesh(geo, mat);
  };
  auto.add(quad(new THREE.Vector2(1.1, 0.92), new THREE.Vector2(1.65, 1.39), 1.52));
  auto.add(quad(new THREE.Vector2(3.72, 1.29), new THREE.Vector2(3.89, 1.04), 1.3));

  // ruote
  for (const x of [0.76, 3.25]) for (const z of [-0.76, 0.76]) auto.add(ruota(x, z));

  // cofano incernierato in fondo
  const cofano = new THREE.Group();
  cofano.position.set(1.1, 0.89, 0);
  const lungo = Math.hypot(0.98, 0.17);
  const lastra = new THREE.Mesh(new THREE.BoxGeometry(lungo, 0.03, 1.64), argento);
  lastra.position.set(-lungo / 2, 0, 0);
  const sotto = new THREE.Mesh(new THREE.BoxGeometry(lungo * 0.9, 0.01, 1.4), MAT.scuro());
  sotto.position.set(-lungo / 2, -0.02, 0);
  cofano.add(lastra, sotto);
  const angoloChiuso = Math.atan2(0.17, 0.98);
  cofano.rotation.z = angoloChiuso;
  cliccabile(cofano, { tipo: 'cofano' }, 'Cofano');
  auto.add(cofano);

  ombre(auto);
  auto.position.x = -1.97;
  return { gruppo: auto, cofano, angoloChiuso, angoloAperto: angoloChiuso - 1.4 };
}

/* ------------------------------------------------------------------ */
/* Vano motore                                                         */
/* ------------------------------------------------------------------ */

export const POZZETTI_Z = [0.27, 0.09, -0.09, -0.27]; // cilindri 1..4
export const X_POZZETTI = 0.6;
export const Y_TESTA_CANDELA = 0.8;
export const USCITE_BOBINA = [0, 1, 2, 3].map((i) => new THREE.Vector3(X_POZZETTI - 0.045 + i * 0.03, 0.88, -0.5));

export interface Vano {
  gruppo: THREE.Group;
  candele: THREE.Group[];
  cappucci: THREE.Group[];
  cavi: THREE.Mesh[];
  etichetteCavi: THREE.Sprite[];
  collettore: THREE.Mesh;
}

export function creaCandela(nuova: boolean) {
  const g = new THREE.Group();
  const ceramica = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: nuova ? 0xf6f6f2 : 0xc9b99a, roughness: nuova ? 0.25 : 0.7 }));
  ceramica.position.y = 0.03;
  const esagono = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 6), MAT.metallo());
  esagono.position.y = -0.006;
  const filetto = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.022, 10),
    new THREE.MeshStandardMaterial({ color: nuova ? 0xb8bcc0 : 0x4a4038, metalness: 0.6, roughness: 0.5 }));
  filetto.position.y = -0.025;
  const terminale = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 8), MAT.metallo());
  terminale.position.y = 0.066;
  g.add(ceramica, esagono, filetto, terminale);
  return g;
}

export function creaVano(): Vano {
  const vano = new THREE.Group();
  const blocco = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.74), MAT.metallo());
  blocco.position.set(0.62, 0.48, -0.05);
  const testata = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.72), new THREE.MeshStandardMaterial({ color: 0xa4a8ab, metalness: 0.6, roughness: 0.4 }));
  testata.position.set(0.62, 0.68, -0.05);
  vano.add(blocco, testata);

  // coperchio punterie con 4 pozzetti
  const coperchio = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.68), MAT.plastica());
  coperchio.position.set(0.62, 0.75, -0.05);
  cliccabile(coperchio, { tipo: 'carrozzeria' }, 'Coperchio punterie (testata)');
  vano.add(coperchio);
  POZZETTI_Z.forEach((z, i) => {
    const pozzetto = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.004, 20), new THREE.MeshStandardMaterial({ color: 0x050505 }));
    pozzetto.position.set(X_POZZETTI, 0.782, z);
    cliccabile(pozzetto, { tipo: 'candela', cilindro: i + 1 }, `Pozzetto candela cilindro ${i + 1}`);
    vano.add(pozzetto);
    const n = etichetta(String(i + 1), '#ffffff', 0.035);
    n.position.set(X_POZZETTI - 0.07, 0.8, z);
    vano.add(n);
  });
  const tappoOlio = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.025, 20), new THREE.MeshStandardMaterial({ color: 0xe0b100, roughness: 0.6 }));
  tappoOlio.position.set(0.7, 0.795, 0.0);
  cliccabile(tappoOlio, { tipo: 'tappo-olio' }, "Tappo dell'olio");
  vano.add(tappoOlio);

  // collettore di scarico davanti al motore (brilla se caldo)
  const collettore = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.5), new THREE.MeshStandardMaterial({ color: 0x5b3a2a, roughness: 0.9, emissive: 0x000000 }));
  collettore.position.set(0.42, 0.58, -0.05);
  vano.add(collettore);

  // bobina
  const bobina = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.1), MAT.plastica());
  bobina.position.set(X_POZZETTI, 0.82, -0.5);
  cliccabile(bobina, { tipo: 'bobina' }, 'Bobina di accensione (uscite numerate)');
  vano.add(bobina);
  USCITE_BOBINA.forEach((p, i) => {
    const n = etichetta(String(i + 1), '#ffd23f', 0.03);
    n.position.set(p.x, p.y + 0.05, p.z - 0.04);
    vano.add(n);
  });

  // batteria
  const batteria = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.26), MAT.plastica());
  const coperchioBatt = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.26), new THREE.MeshStandardMaterial({ color: 0x55595d }));
  coperchioBatt.position.y = 0.1;
  const pos = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 12), new THREE.MeshStandardMaterial({ color: 0xc0261e }));
  pos.position.set(0.05, 0.12, 0.08);
  const neg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 12), MAT.gomma());
  neg.position.set(0.05, 0.12, -0.08);
  batteria.add(corpo, coperchioBatt, pos, neg);
  batteria.position.set(0.86, 0.42, 0.52);
  cliccabile(batteria, { tipo: 'batteria' }, 'Batteria');
  vano.add(batteria);

  // scatola filtro aria
  const filtro = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.34), MAT.plastica());
  filtro.position.set(0.3, 0.74, 0.32);
  cliccabile(filtro, { tipo: 'scatola-filtro' }, 'Scatola del filtro aria');
  vano.add(filtro);

  // vaschetta liquido
  const vaschetta = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.14), new THREE.MeshStandardMaterial({ color: 0xf2efe6, transparent: true, opacity: 0.75, roughness: 0.3 }));
  vaschetta.position.set(0.88, 0.62, -0.56);
  cliccabile(vaschetta, { tipo: 'vaschetta' }, 'Vaschetta liquido di raffreddamento');
  vano.add(vaschetta);

  // candele, cappucci, cavi (posizionati poi dalla scena)
  const candele: THREE.Group[] = [];
  const cappucci: THREE.Group[] = [];
  const cavi: THREE.Mesh[] = [];
  const etichetteCavi: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) {
    const c = creaCandela(false);
    cliccabile(c, { tipo: 'candela', cilindro: i + 1 }, `Candela cilindro ${i + 1}`);
    vano.add(c);
    candele.push(c);
    const cap = new THREE.Group();
    const corpoCap = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0x6b1d1d, roughness: 0.6 }));
    corpoCap.position.y = 0.04;
    cap.add(corpoCap);
    cliccabile(cap, { tipo: 'cavo', n: i + 1 }, `Cavo candela n° ${i + 1}`);
    vano.add(cap);
    cappucci.push(cap);
    const cavo = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x7a2020, roughness: 0.6 }));
    cliccabile(cavo, { tipo: 'cavo', n: i + 1 }, `Cavo candela n° ${i + 1}`);
    vano.add(cavo);
    cavi.push(cavo);
    const et = etichetta(String(i + 1), '#ffd23f', 0.03);
    vano.add(et);
    etichetteCavi.push(et);
  }

  ombre(vano);
  vano.position.set(-1.97, -0.11, 0); // abbassato perché stia sotto il cofano chiuso
  return { gruppo: vano, candele, cappucci, cavi, etichetteCavi, collettore };
}

/* ------------------------------------------------------------------ */
/* Officina                                                            */
/* ------------------------------------------------------------------ */

function texturePavimento() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const x = c.getContext('2d')!;
  x.fillStyle = '#7d7f80';
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    const v = 110 + Math.random() * 40;
    x.fillStyle = `rgba(${v},${v},${v},0.25)`;
    x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  x.strokeStyle = 'rgba(40,40,40,0.35)';
  x.lineWidth = 3;
  x.strokeRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set((CAPANNONE.mezzaX * 2) / 3, (CAPANNONE.mezzaZ * 2) / 3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface Officina {
  gruppo: THREE.Group;
  vecchieSulBanco: THREE.Group[];
  nuoveNellaScatola: THREE.Group[];
}

export function creaOfficina(): Officina {
  const g = new THREE.Group();
  // garage enorme: pavimento molto grande, nessun muro; la nebbia della scena sfuma il bordo lontano
  const pav = new THREE.Mesh(new THREE.PlaneGeometry(CAPANNONE.mezzaX * 2, CAPANNONE.mezzaZ * 2), new THREE.MeshStandardMaterial({ map: texturePavimento(), roughness: 0.9 }));
  pav.rotation.x = -Math.PI / 2;
  pav.receiveShadow = true;
  g.add(pav);
  // strisce gialle della postazione
  for (const z of [-1.6, 1.6]) {
    const striscia = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.08), new THREE.MeshStandardMaterial({ color: 0xe0b100 }));
    striscia.rotation.x = -Math.PI / 2;
    striscia.position.set(0, 0.002, z);
    g.add(striscia);
  }

  // banco di lavoro
  const banco = new THREE.Group();
  const piano = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.7), new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.8 }));
  piano.position.y = 0.9;
  banco.add(piano);
  for (const [x, z] of [[-0.75, -0.3], [0.75, -0.3], [-0.75, 0.3], [0.75, 0.3]]) {
    const gamba = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), MAT.scuro());
    gamba.position.set(x, 0.45, z);
    banco.add(gamba);
  }
  banco.position.set(-1.4, 0, 2.6);
  g.add(banco);

  // candele vecchie sul banco
  const vecchieSulBanco: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const c = creaCandela(false);
    c.rotation.z = Math.PI / 2;
    c.position.set(-1.9 + i * 0.07, 0.94, 2.5);
    c.visible = false;
    c.scale.setScalar(1.6);
    cliccabile(c, { tipo: 'candele-vecchie' }, 'Candele vecchie (clicca per guardarle da vicino)');
    g.add(c);
    vecchieSulBanco.push(c);
  }
  const tappetino = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.005, 0.18), new THREE.MeshStandardMaterial({ color: 0x2b4d2b }));
  tappetino.position.set(-1.8, 0.928, 2.5);
  cliccabile(tappetino, { tipo: 'candele-vecchie' }, 'Tappetino per le candele vecchie');
  g.add(tappetino);

  // scatola candele nuove
  const scatola = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.14), new THREE.MeshStandardMaterial({ color: 0x1d4f9c, roughness: 0.6 }));
  scatola.position.set(-1.1, 0.955, 2.5);
  cliccabile(scatola, { tipo: 'candele-nuove' }, 'Scatola candele nuove');
  g.add(scatola);
  const nuoveNellaScatola: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const c = creaCandela(true);
    c.rotation.z = Math.PI / 2;
    c.position.set(-1.21 + i * 0.07, 0.995, 2.5);
    c.scale.setScalar(1.5);
    cliccabile(c, { tipo: 'candele-nuove' }, 'Candela nuova');
    g.add(c);
    nuoveNellaScatola.push(c);
  }

  // carrello attrezzi
  const carrello = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.45), new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 0.5, metalness: 0.3 }));
  carrello.position.set(1.2, 0.45, 2.8);
  g.add(carrello);
  for (let i = 0; i < 4; i++) {
    const cassetto = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.01), MAT.metallo());
    cassetto.position.set(1.2, 0.2 + i * 0.18, 3.03);
    g.add(cassetto);
  }
  ombre(g);
  pav.castShadow = false;
  return { gruppo: g, vecchieSulBanco, nuoveNellaScatola };
}
