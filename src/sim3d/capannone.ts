/** Capannone enorme con il circuito disegnato sul pavimento. Solo grafica, generata dal codice. */
import * as THREE from 'three';
import { CAPANNONE, CURVA_PISTA, LARGHEZZA_PISTA, MONDO } from './guida';

function nastro(mezza: number, scosta: number, y: number, n = 900) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let lung = 0;
  let prec: THREE.Vector3 | null = null;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const p = CURVA_PISTA.getPointAt(u % 1);
    const t = CURVA_PISTA.getTangentAt(u % 1);
    const lato = new THREE.Vector3(-t.z, 0, t.x).normalize();
    if (prec) lung += p.distanceTo(prec);
    prec = p;
    const a = p.clone().addScaledVector(lato, scosta - mezza);
    const b = p.clone().addScaledVector(lato, scosta + mezza);
    pos.push(a.x, y, a.z, b.x, y, b.z);
    uv.push(0, lung, 1, lung);
    if (i < n) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    g.setIndex(idx.map((_, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]]));
    g.computeVertexNormals();
  }
  return g;
}

function tela(l: number, a: number, disegna: (c: CanvasRenderingContext2D) => void, rx: number, ry: number) {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = a;
  disegna(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function istanze(geo: THREE.BufferGeometry, mat: THREE.Material, punti: THREE.Matrix4[]) {
  const m = new THREE.InstancedMesh(geo, mat, punti.length);
  punti.forEach((p, i) => m.setMatrixAt(i, p));
  m.instanceMatrix.needsUpdate = true;
  return m;
}

const pos = (x: number, y: number, z: number, ry = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1));

const sopra = (livello: number, o: THREE.MeshStandardMaterialParameters) =>
  new THREE.MeshStandardMaterial({ ...o, polygonOffset: true, polygonOffsetFactor: -livello, polygonOffsetUnits: -livello * 2 });

export function creaCapannone() {
  const g = new THREE.Group();
  const { mezzaX: X, mezzaZ: Z, altezza: H, mezzaPorta: P, altezzaPorta: HP } = CAPANNONE;

  /* cielo e prato */
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const x = c.getContext('2d')!;
  const sf = x.createLinearGradient(0, 0, 0, 256);
  sf.addColorStop(0, '#4f93cf');
  sf.addColorStop(0.46, '#a9d2ec');
  sf.addColorStop(0.52, '#e6eff2');
  sf.addColorStop(1, '#e6eff2');
  x.fillStyle = sf;
  x.fillRect(0, 0, 4, 256);
  const texCielo = new THREE.CanvasTexture(c);
  texCielo.colorSpace = THREE.SRGBColorSpace;
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.MeshBasicMaterial({ map: texCielo, side: THREE.BackSide, fog: false }));
  cielo.position.x = -100;
  g.add(cielo);

  const erba = tela(256, 256, (q) => {
    q.fillStyle = '#5f8444';
    q.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      const v = Math.random() * 34;
      q.fillStyle = `rgb(${74 + v},${108 + v},${50 + v * 0.6})`;
      q.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
  }, 160, 160);
  const prato = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: erba, roughness: 1 }));
  prato.rotation.x = -Math.PI / 2;
  prato.position.set(-100, -0.04, 0);
  prato.receiveShadow = true;
  g.add(prato);

  /* pista */
  const asfalto = tela(256, 256, (q) => {
    q.fillStyle = '#34373a';
    q.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      const v = 38 + Math.random() * 34;
      q.fillStyle = `rgb(${v},${v},${v + 2})`;
      q.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
    }
  }, 3, 0.25);
  const matAsfalto = sopra(1, { map: asfalto, roughness: 0.92 });
  const pista = new THREE.Mesh(nastro(LARGHEZZA_PISTA / 2, 0, 0.012), matAsfalto);
  pista.receiveShadow = true;
  g.add(pista);

  // piazzale d'asfalto su tutta l'area recintata: si può seguire la pista o andare dove si vuole.
  // È un po' più chiaro e consumato della pista, che resta riconoscibile con i cordoli
  const lxP = MONDO.x1 - MONDO.x0, lzP = MONDO.z1 - MONDO.z0;
  const texPiazzale = tela(256, 256, (q) => {
    q.fillStyle = '#4a4d50';
    q.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6000; i++) {
      const v = 58 + Math.random() * 30;
      q.fillStyle = `rgb(${v},${v},${v + 2})`;
      q.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
    }
    for (let i = 0; i < 14; i++) {
      // rattoppi e macchie, per non far vedere la ripetizione
      q.fillStyle = `rgba(30,32,34,${0.08 + Math.random() * 0.1})`;
      q.beginPath();
      q.ellipse(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 30, 6 + Math.random() * 18, Math.random() * 3, 0, Math.PI * 2);
      q.fill();
    }
  }, lxP / 9, lzP / 9);
  const piazzale = new THREE.Mesh(new THREE.PlaneGeometry(lxP, lzP), new THREE.MeshStandardMaterial({ map: texPiazzale, roughness: 0.95 }));
  piazzale.rotation.x = -Math.PI / 2;
  piazzale.position.set((MONDO.x0 + MONDO.x1) / 2, 0.004, (MONDO.z0 + MONDO.z1) / 2);
  piazzale.receiveShadow = true;
  g.add(piazzale);

  const cordolo = tela(4, 64, (q) => {
    q.fillStyle = '#d8d8d4';
    q.fillRect(0, 0, 4, 32);
    q.fillStyle = '#b52a22';
    q.fillRect(0, 32, 4, 32);
  }, 1, 0.33);
  const matCordolo = sopra(2, { map: cordolo, roughness: 0.7 });
  for (const l of [-1, 1]) {
    const m = new THREE.Mesh(nastro(0.32, l * (LARGHEZZA_PISTA / 2 + 0.24), 0.018), matCordolo);
    m.receiveShadow = true;
    g.add(m);
  }
  const mezzeria = tela(4, 64, (q) => {
    q.clearRect(0, 0, 4, 64);
    q.fillStyle = '#e6e6e0';
    q.fillRect(0, 0, 4, 26);
  }, 1, 0.16);
  g.add(new THREE.Mesh(nastro(0.07, 0, 0.022), new THREE.MeshBasicMaterial({ map: mezzeria, transparent: true, color: 0xb9b9b4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })));

  /* traguardo a scacchi */
  const scacchi = tela(128, 32, (q) => {
    for (let a = 0; a < 16; a++) for (let b = 0; b < 4; b++) {
      q.fillStyle = (a + b) % 2 ? '#111' : '#eee';
      q.fillRect(a * 8, b * 8, 8, 8);
    }
  }, 1, 1);
  const traguardo = new THREE.Mesh(new THREE.PlaneGeometry(1.6, LARGHEZZA_PISTA), sopra(4, { map: scacchi, roughness: 0.7 }));
  const inizio = CURVA_PISTA.getPointAt(0);
  const dir = CURVA_PISTA.getTangentAt(0);
  traguardo.rotation.set(-Math.PI / 2, 0, Math.atan2(dir.z, -dir.x));
  traguardo.position.set(inizio.x, 0.026, inizio.z);
  g.add(traguardo);

  /* capannone */
  const pannelli = (l: number, h: number) => {
    const t = tela(256, 256, (q) => {
      q.fillStyle = '#c4c9cb';
      q.fillRect(0, 0, 256, 256);
      q.fillStyle = '#aab0b3';
      for (let a = 0; a < 256; a += 32) q.fillRect(a, 0, 3, 256);
      q.fillStyle = '#6d7880';
      q.fillRect(0, 214, 256, 42);
    }, l / 14, h / H);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0.15 });
  };
  const blocco = (sx: number, sy: number, sz: number, px: number, py: number, pz: number, m: THREE.Material) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
    o.position.set(px, py, pz);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  blocco(X * 2, H, 0.6, 0, H / 2, -Z, pannelli(X * 2, H));
  blocco(X * 2, H, 0.6, 0, H / 2, Z, pannelli(X * 2, H));
  blocco(0.6, H, Z * 2, X, H / 2, 0, pannelli(Z * 2, H));
  const fascia = Z - P;
  blocco(0.6, H, fascia, -X, H / 2, -(P + fascia / 2), pannelli(fascia, H));
  blocco(0.6, H, fascia, -X, H / 2, P + fascia / 2, pannelli(fascia, H));
  blocco(0.6, H - HP, P * 2, -X, (H + HP) / 2, 0, new THREE.MeshStandardMaterial({ color: 0xbfc4c6, roughness: 0.75, metalness: 0.15 }));

  // portone sollevato con telaio a strisce
  const strisce = tela(64, 64, (q) => {
    q.fillStyle = '#e8bc12';
    q.fillRect(0, 0, 64, 64);
    q.strokeStyle = '#161616';
    q.lineWidth = 14;
    for (let a = -64; a < 128; a += 32) { q.beginPath(); q.moveTo(a, 64); q.lineTo(a + 64, 0); q.stroke(); }
  }, 1, 5);
  const matTelaio = new THREE.MeshStandardMaterial({ map: strisce, roughness: 0.6 });
  blocco(0.8, HP, 0.35, -X, HP / 2, -P, matTelaio);
  blocco(0.8, HP, 0.35, -X, HP / 2, P, matTelaio);
  const rullo = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, P * 2 + 0.5, 20), new THREE.MeshStandardMaterial({ color: 0x59636a, roughness: 0.5, metalness: 0.5 }));
  rullo.rotation.x = Math.PI / 2;
  rullo.position.set(-X + 0.6, HP + 0.2, 0);
  g.add(rullo);

  /* tetto, capriate, pilastri e lampade */
  const tetto = new THREE.Mesh(new THREE.BoxGeometry(X * 2 + 1.6, 0.3, Z * 2 + 1.6), new THREE.MeshStandardMaterial({ color: 0x70777b, roughness: 0.85 }));
  tetto.position.y = H + 0.15;
  tetto.castShadow = false;
  g.add(tetto);

  const acciaio = new THREE.MeshStandardMaterial({ color: 0x3f6f8d, roughness: 0.5, metalness: 0.5 });
  const pil: THREE.Matrix4[] = [], cap: THREE.Matrix4[] = [];
  for (let a = -X + 7; a < X; a += 14) {
    pil.push(pos(a, H / 2, -Z + 0.7), pos(a, H / 2, Z - 0.7));
    cap.push(pos(a, H - 0.75, 0));
  }
  g.add(istanze(new THREE.BoxGeometry(0.7, H, 0.7), acciaio, pil));
  g.add(istanze(new THREE.BoxGeometry(0.36, 1.2, Z * 2), acciaio, cap));

  const lampade: THREE.Matrix4[] = [];
  for (let a = -X + 14; a < X - 4; a += 14) for (let b = -Z + 9; b < Z - 4; b += 12) lampade.push(pos(a, H - 1.55, b));
  g.add(istanze(new THREE.BoxGeometry(5, 0.14, 0.55), new THREE.MeshBasicMaterial({ color: 0xfdfcf2 }), lampade));

  /* area officina */
  const riga = new THREE.MeshStandardMaterial({ color: 0xe0b100, roughness: 0.7 });
  for (const [l, a, px, pz] of [[17, 0.14, 0, -7], [17, 0.14, 0, 7], [0.14, 14, -8.5, 0], [0.14, 14, 8.5, 0]] as const) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), riga);
    m.rotation.x = -Math.PI / 2;
    m.position.set(px, 0.006, pz);
    g.add(m);
  }

  /* recinzione e alberi */
  const paletti: THREE.Matrix4[] = [];
  for (let a = MONDO.x0; a <= MONDO.x1; a += 8) paletti.push(pos(a, 0.7, MONDO.z0), pos(a, 0.7, MONDO.z1));
  for (let b = MONDO.z0; b <= MONDO.z1; b += 8) paletti.push(pos(MONDO.x0, 0.7, b), pos(MONDO.x1, 0.7, b));
  const grigio = new THREE.MeshStandardMaterial({ color: 0x8b9195, roughness: 0.6, metalness: 0.4 });
  g.add(istanze(new THREE.BoxGeometry(0.1, 1.4, 0.1), grigio, paletti));
  const lx = MONDO.x1 - MONDO.x0, lz = MONDO.z1 - MONDO.z0, cx = (MONDO.x0 + MONDO.x1) / 2;
  for (const pz of [MONDO.z0, MONDO.z1]) blocco(lx, 0.07, 0.05, cx, 1.25, pz, grigio).castShadow = false;
  for (const px of [MONDO.x0, MONDO.x1]) blocco(0.05, 0.07, lz, px, 1.25, 0, grigio).castShadow = false;

  const tronchi: THREE.Matrix4[] = [], chiome: THREE.Matrix4[] = [];
  let seme = 7;
  const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 170; i++) {
    const a = caso() * Math.PI * 2, r = 1 + caso() * 0.7;
    const px = cx + Math.cos(a) * (lx / 2 + 14) * r, pz = Math.sin(a) * (lz / 2 + 14) * r;
    if (px > MONDO.x0 - 3 && px < MONDO.x1 + 3 && Math.abs(pz) < MONDO.z1 + 3) continue;
    const k = 0.8 + caso() * 0.9;
    tronchi.push(new THREE.Matrix4().compose(new THREE.Vector3(px, 1.6 * k, pz), new THREE.Quaternion(), new THREE.Vector3(k, k, k)));
    chiome.push(new THREE.Matrix4().compose(new THREE.Vector3(px, 6 * k, pz), new THREE.Quaternion(), new THREE.Vector3(k, k * 1.25, k)));
  }
  g.add(istanze(new THREE.CylinderGeometry(0.28, 0.4, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x5a4332, roughness: 1 }), tronchi));
  g.add(istanze(new THREE.IcosahedronGeometry(3.4, 1), new THREE.MeshStandardMaterial({ color: 0x3f6b35, roughness: 1, flatShading: true }), chiome));
  return g;
}
