/**
 * Portiere, portellone e abitacolo.
 * Il modello ha le fiancate di una 3 porte in un pezzo unico: qui vengono tagliate con piani esatti
 * (nessun bordo a dente di sega) per ottenere le quattro portiere della Fiesta 5 porte dell'utente.
 * Coordinate: quelle del modello (X laterale, + = sinistra; Y dal muso alla coda; Z in alto).
 */
import * as THREE from 'three';

export interface Apertura {
  id: string;
  perno: THREE.Group;
  asse: 'x' | 'z';
  angoloAperto: number;
  aperta: boolean;
}

const fuga = (punti: [number, number][]) => (z: number) => {
  if (z <= punti[0][0]) return punti[0][1];
  for (let i = 1; i < punti.length; i++) {
    if (z <= punti[i][0]) {
      const [z0, y0] = punti[i - 1], [z1, y1] = punti[i];
      return y0 + ((y1 - y0) * (z - z0)) / (z1 - z0);
    }
  }
  return punti[punti.length - 1][1];
};

const FUGA_ANT = fuga([[0.375, -0.955], [0.6, -1.0], [0.8, -1.005], [0.965, -0.985]]);
/** Fuga della 3 porte originale: viene spostata dove sta il montante centrale della 5 porte. */
const FUGA_ORIGINALE = fuga([[0.375, 0.175], [0.425, 0.25], [0.525, 0.3], [0.7, 0.325], [0.9, 0.345], [1.1, 0.338]]);
// proporzioni prese dalla foto laterale della Fiesta 5 porte
const FUGA_CENTRO = (z: number) => 0.1 + 0.05 * (z - 0.375);
const FUGA_POST = fuga([[0.375, 0.74], [0.5, 0.75], [0.6, 0.78], [0.7, 0.83], [0.85, 0.91], [1.0, 0.96], [1.25, 0.985]]);
const Y_VETRO_FISSO = 0.955;
const Y_VETRO_ANT = -0.81;
const Z_BASSO = 0.375;
const cintura = (y: number) => 0.9625 + 0.1134 * (y + 0.985);
const MEZZA_FUGA = 0.0028;
const SPESSORE_PORTA = 0.062;
const QUOTE_FUGHE = [0.5, 0.6, 0.7, 0.8, 0.85, 0.965, 1.0];

type V = number[];

const tratti = (y: number, punti: [number, number][]) => {
  if (y <= punti[0][0] || y >= punti[punti.length - 1][0]) return y;
  for (let i = 1; i < punti.length; i++) {
    if (y <= punti[i][0]) {
      const [a0, b0] = punti[i - 1], [a1, b1] = punti[i];
      return b0 + ((b1 - b0) * (y - a0)) / (a1 - a0);
    }
  }
  return y;
};

/** Sposta fuga, maniglia e montante tenendo dritte la cintura e il bordo dei vetri. I profili del tetto non si toccano. */
function deformaFiancata(geo: THREE.BufferGeometry, alto: (y: number) => number, conVetri: boolean) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (Math.abs(x) < 0.47 || y < -1.03 || y > 0.76 || z < 0.335) continue;
    const c = cintura(y);
    if (z <= c + 0.003) {
      const k = THREE.MathUtils.smoothstep(z, 0.335, 0.385);
      const m = tratti(y, [[FUGA_ANT(z), FUGA_ANT(z)], [FUGA_ORIGINALE(z), FUGA_CENTRO(z)], [0.75, 0.75]]);
      const y2 = y + (m - y) * k;
      const z2 = z < Z_BASSO ? z : Z_BASSO + ((z - Z_BASSO) * (cintura(y2) - Z_BASSO)) / (c - Z_BASSO);
      p.setXYZ(i, x, y2, z2);
    } else if (conVetri && z <= alto(y) + 0.035) {
      const y2 = tratti(y, [[-0.82, -0.82], [0.33, 0.085], [0.37, 0.165], [0.75, 0.75]]);
      const v = (z - c) / Math.max(0.05, alto(y) - c);
      p.setXYZ(i, x, y2, cintura(y2) + v * (alto(y2) - cintura(y2)));
    }
  }
  p.needsUpdate = true;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}

/** Bordo superiore dei finestrini, misurato sui vetri del modello. */
function bordoVetri(nodi: (THREE.Object3D | undefined)[]) {
  const passo = 0.04, inizio = -0.9, celle = new Float32Array(60).fill(-1);
  for (const n of nodi) n?.traverse((o) => {
    const g = (o as THREE.Mesh).geometry;
    if (!g) return;
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = Math.round((p.getY(i) - inizio) / passo);
      if (k >= 0 && k < 60) celle[k] = Math.max(celle[k], p.getZ(i));
    }
  });
  const piene = [...celle].map((v, k) => [inizio + k * passo, v] as [number, number]).filter((c) => c[1] > 0);
  return (y: number) => {
    if (y <= piene[0][0]) return piene[0][1];
    for (let i = 1; i < piene.length; i++) {
      if (y <= piene[i][0]) {
        const [a0, b0] = piene[i - 1], [a1, b1] = piene[i];
        return b0 + ((b1 - b0) * (y - a0)) / (a1 - a0);
      }
    }
    return piene[piene.length - 1][1];
  };
}

interface Geo { nomi: string[]; dim: number[] }

function costruisci(g: Geo, v: V[]) {
  const out = new THREE.BufferGeometry();
  let off = 0;
  g.nomi.forEach((n, k) => {
    const d = g.dim[k], arr = new Float32Array(v.length * d);
    v.forEach((p, i) => { for (let q = 0; q < d; q++) arr[i * d + q] = p[off + q]; });
    out.setAttribute(n, new THREE.BufferAttribute(arr, d));
    off += d;
  });
  return out;
}

function vertici(geo: THREE.BufferGeometry): { g: Geo; v: V[] } {
  const nb = geo.index ? geo.toNonIndexed() : geo;
  const nomi = ['position', 'normal', 'uv'].filter((n) => nb.attributes[n]);
  const dim = nomi.map((n) => nb.attributes[n].itemSize);
  const v: V[] = [];
  for (let i = 0; i < nb.attributes.position.count; i++) {
    const r: number[] = [];
    nomi.forEach((n, k) => {
      const a = nb.attributes[n];
      r.push(a.getX(i));
      if (dim[k] > 1) r.push(a.getY(i));
      if (dim[k] > 2) r.push(a.getZ(i));
    });
    v.push(r);
  }
  return { g: { nomi, dim }, v };
}

/** Divide un poligono convesso con una funzione lineare: esatto, senza denti. */
function taglia(poly: V[], f: (v: V) => number) {
  const neg: V[] = [], pos: V[] = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], da = f(a), db = f(b);
    if (da <= 0) neg.push(a);
    if (da >= 0) pos.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const k = da / (da - db);
      const m = a.map((x, q) => x + (b[q] - x) * k);
      neg.push(m);
      pos.push(m);
    }
  });
  return { neg: neg.length > 2 ? neg : [], pos: pos.length > 2 ? pos : [] };
}

const ventaglio = (p: V[]) => (p.length < 3 ? [] : p.slice(1, -1).flatMap((v, i) => [p[0], v, p[i + 2]]));

/** Assegna ogni parte di un triangolo della fiancata a portiera anteriore, posteriore o scocca. */
function dividi(tri: V[]) {
  const out = { ant: [] as V[], post: [] as V[], resto: [] as V[] };
  const c = taglia(tri, (v) => v[2] - cintura(v[1]));
  out.resto.push(...ventaglio(c.pos));
  if (!c.neg.length) return out;
  const b = taglia(c.neg, (v) => v[2] - Z_BASSO);
  out.resto.push(...ventaglio(b.neg));
  if (!b.pos.length) return out;
  let bande = [b.pos];
  for (const q of QUOTE_FUGHE) {
    bande = bande.flatMap((p) => {
      const t = taglia(p, (v) => v[2] - q);
      return [t.neg, t.pos].filter((x) => x.length);
    });
  }
  for (const p of bande) {
    const a = taglia(p, (v) => v[1] - (FUGA_ANT(v[2]) + MEZZA_FUGA));
    out.resto.push(...ventaglio(a.neg));
    if (!a.pos.length) continue;
    const c1 = taglia(a.pos, (v) => v[1] - (FUGA_CENTRO(v[2]) - MEZZA_FUGA));
    out.ant.push(...ventaglio(c1.neg));
    if (!c1.pos.length) continue;
    const c2 = taglia(c1.pos, (v) => v[1] - (FUGA_CENTRO(v[2]) + MEZZA_FUGA));
    if (!c2.pos.length) continue;
    const e = taglia(c2.pos, (v) => v[1] - (FUGA_POST(v[2]) - MEZZA_FUGA));
    out.post.push(...ventaglio(e.neg));
    if (!e.pos.length) continue;
    const f = taglia(e.pos, (v) => v[1] - (FUGA_POST(v[2]) + MEZZA_FUGA));
    out.resto.push(...ventaglio(f.pos));
  }
  return out;
}

/** Riquadro di ogni isola di triangoli connessi: serve a riconoscere i pezzi veri del modello. */
function isole(geo: THREE.BufferGeometry) {
  const p = geo.attributes.position, ind = geo.index;
  const nTri = (ind ? ind.count : p.count) / 3;
  const idx = (t: number) => (ind ? ind.getX(t) : t);
  const chiavi = new Map<string, number>(), rap = new Int32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
    if (!chiavi.has(k)) chiavi.set(k, i);
    rap[i] = chiavi.get(k)!;
  }
  const u = Int32Array.from({ length: p.count }, (_, i) => i);
  const f = (x: number) => { while (u[x] !== x) { u[x] = u[u[x]]; x = u[x]; } return x; };
  for (let t = 0; t < nTri; t++) {
    const a = f(rap[idx(t * 3)]);
    u[f(rap[idx(t * 3 + 1)])] = a;
    u[f(rap[idx(t * 3 + 2)])] = a;
  }
  const box = new Map<number, THREE.Box3>();
  const q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const r = f(rap[i]);
    if (!box.has(r)) box.set(r, new THREE.Box3());
    box.get(r)!.expandByPoint(q.fromBufferAttribute(p, i));
  }
  return (t: number) => box.get(f(rap[idx(t * 3)]))!;
}

/** Tutto ciò che sta sul portellone: lamiera, lunotto, spoiler, tergilunotto, terzo stop e logo. */
const sulPortellone = (b: THREE.Box3, vernice: boolean) =>
  vernice ? b.min.y > 1.1 && b.max.y > 1.55 : b.min.y > 1.3 && b.min.z > 0.95 && Math.max(Math.abs(b.min.x), Math.abs(b.max.x)) <= 0.6;

const NOMI: Record<string, string> = {
  'ant-s': 'Portiera anteriore sinistra (guidatore)',
  'ant-d': 'Portiera anteriore destra',
  'post-s': 'Portiera posteriore sinistra',
  'post-d': 'Portiera posteriore destra',
  portellone: 'Portellone del bagagliaio',
};

const tag = (o: THREE.Object3D, id: string) => o.traverse((m) => {
  m.userData.pezzo = { tipo: 'apertura', id };
  m.userData.nome = NOMI[id];
});

const vicinoContorno = (y: number, z: number) =>
  Math.abs(y - FUGA_ANT(z)) < 0.012 || Math.abs(y - FUGA_CENTRO(z)) < 0.012 || Math.abs(y - FUGA_POST(z)) < 0.012 ||
  Math.abs(z - Z_BASSO) < 0.008 || Math.abs(z - cintura(y)) < 0.008;

/** Bordi del contorno di una portiera: da qui nascono spessore della porta e battuta sulla scocca. */
function bordi(tri: V[]) {
  const conta = new Map<string, { a: V; b: V; n: number }>();
  const k = (v: V) => `${Math.round(v[0] * 4000)},${Math.round(v[1] * 4000)},${Math.round(v[2] * 4000)}`;
  for (let i = 0; i < tri.length; i += 3) {
    for (let e = 0; e < 3; e++) {
      const a = tri[i + e], b = tri[i + ((e + 1) % 3)], ka = k(a), kb = k(b);
      if (ka === kb) continue;
      const c = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      const r = conta.get(c);
      if (r) r.n++;
      else conta.set(c, { a, b, n: 1 });
    }
  }
  return [...conta.values()].filter((e) => e.n === 1 && vicinoContorno((e.a[1] + e.b[1]) / 2, (e.a[2] + e.b[2]) / 2));
}

function nastroBordo(lati: { a: V; b: V }[], dx: number) {
  const pos: number[] = [];
  for (const { a, b } of lati) {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0] + dx, b[1], b[2]);
    pos.push(a[0], a[1], a[2], b[0] + dx, b[1], b[2], a[0] + dx, a[1], a[2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function creaAperture(modello: THREE.Object3D): Apertura[] {
  const corpo = modello.getObjectByName('fmfiesta_body');
  const radice = corpo?.parent;
  if (!corpo || !radice) return [];

  const perni = new Map<string, THREE.Group>();
  const perno = (id: string, x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.userData.cerniera = new THREE.Vector3(x, y, z);
    radice.add(g);
    perni.set(id, g);
    return g;
  };
  perno('ant-s', 0.8, -0.985, 0.7);
  perno('ant-d', -0.8, -0.985, 0.7);
  perno('post-s', 0.77, 0.125, 0.7);
  perno('post-d', -0.77, 0.125, 0.7);
  perno('portellone', 0, 1.2, 1.5);

  const pannello = new THREE.MeshStandardMaterial({ color: 0x3b3e43, roughness: 0.82, side: THREE.DoubleSide });
  const metti = (id: string, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[]) => {
    geo.computeBoundingSphere();
    const p = perni.get(id)!, c = p.userData.cerniera as THREE.Vector3;
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(c).negate();
    m.castShadow = m.receiveShadow = true;
    tag(m, id);
    p.add(m);
    return m;
  };

  const mesh: THREE.Mesh[] = [];
  corpo.traverse((o) => { if ((o as THREE.Mesh).isMesh) mesh.push(o as THREE.Mesh); });
  const vernicePrincipale = mesh.find((m) => m.userData.materialeOriginale === 'am5eunew1');

  // copia della maniglia vera per le portiere posteriori, presa prima di deformare la fiancata
  const copiaManiglia = new Map<number, V[]>();
  let geoVernice: Geo | null = null;
  if (vernicePrincipale) {
    const { g, v } = vertici(vernicePrincipale.geometry);
    geoVernice = g;
    for (let i = 0; i < v.length; i += 3) {
      const tri = [v[i], v[i + 1], v[i + 2]];
      if (tri.every((q) => Math.abs(q[0]) > 0.805 && q[1] > -0.005 && q[1] < 0.255 && q[2] > 0.925 && q[2] < 1.005)) {
        const l = Math.sign(tri[0][0]);
        copiaManiglia.set(l, [...(copiaManiglia.get(l) ?? []), ...tri.map((q) => [...q])]);
      }
    }
  }

  // i pezzi del portellone si riconoscono prima di deformare
  const isolePrima = new Map(mesh.map((m) => [m, isole(m.geometry)]));
  const portellonePrima = new Map(mesh.map((m) => {
    const b = isolePrima.get(m)!, nTri = (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    const vern = m.userData.materialeOriginale === 'am5eunew1';
    const luce = /rearlights_light|rearlights_glow|reverselights|foglights|indicator/.test(String(m.userData.materialeOriginale));
    const s = new Uint8Array(nTri);
    const cornice = new Uint8Array(nTri);
    if (!luce) for (let t = 0; t < nTri; t++) {
      const bx = b(t);
      if (sulPortellone(bx, vern)) s[t] = 1;
      // solo la cornice dei finestrini di un lato: mai tetto, profili o parabrezza
      const materialeCornice = /raceparts_light|_black$/.test(String(m.userData.materialeOriginale));
      if (materialeCornice && bx.max.y - bx.min.y > 0.5 && bx.max.y < 1.2 && bx.min.x * bx.max.x > 0 && Math.min(Math.abs(bx.min.x), Math.abs(bx.max.x)) > 0.55 && bx.min.z > 0.9) cornice[t] = 1;
    }
    return [m, { s, cornice }] as const;
  }));

  const nodiVetro = ['fmfiesta_doorglass_FL', 'fmfiesta_doorglass_RL', 'fmfiesta_doorglass_FR', 'fmfiesta_doorglass_RR'].map((n) => radice.getObjectByName(n));
  const alto = bordoVetri(nodiVetro.slice(0, 2));
  for (const m of mesh) {
    const nome = String(m.userData.materialeOriginale);
    if (nome === 'am5eunew1' || nome === 'am5eunew1_underbody') deformaFiancata(m.geometry, alto, false);
    else if (nome === 'am5eunew1_raceparts_light' || nome === 'am5eunew1_black') deformaFiancata(m.geometry, alto, true);
  }
  nodiVetro.forEach((n) => n?.traverse((o) => { if ((o as THREE.Mesh).isMesh) deformaFiancata((o as THREE.Mesh).geometry, alto, true); }));

  const pelle = new Map<string, V[]>();
  for (const m of mesh) {
    const nome = String(m.userData.materialeOriginale);
    const vernice = nome === 'am5eunew1', fondo = nome === 'am5eunew1_underbody';
    const { s, cornice } = portellonePrima.get(m)!;
    const { g, v } = vertici(m.geometry);
    const resto: V[] = [];
    const parti = new Map<string, V[]>();
    const add = (k: string, t: V[]) => {
      if (!t.length) return;
      if (!parti.has(k)) parti.set(k, []);
      parti.get(k)!.push(...t);
    };
    for (let i = 0; i < v.length; i += 3) {
      const tri = [v[i], v[i + 1], v[i + 2]];
      const n = i / 3;
      const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3, cz = (tri[0][2] + tri[1][2] + tri[2][2]) / 3;
      const lato = cx > 0 ? 's' : 'd';
      if (s[n]) { add('portellone', tri); continue; }
      if (cornice[n]) {
        // cornice del finestrino: tagliata esattamente dove finisce ogni portiera
        const a = taglia(tri, (q) => q[1] - Y_VETRO_ANT);
        resto.push(...ventaglio(a.neg));
        if (!a.pos.length) continue;
        const c = taglia(a.pos, (q) => q[1] - FUGA_CENTRO(1.1));
        add(`ant-${lato}`, ventaglio(c.neg));
        if (!c.pos.length) continue;
        const f = taglia(c.pos, (q) => q[1] - Y_VETRO_FISSO);
        add(`post-${lato}`, ventaglio(f.neg));
        resto.push(...ventaglio(f.pos));
        continue;
      }
      if (fondo) {
        const specchietto = Math.abs(cx) < 0.13 && cy < -0.45 && cz > 1.3;
        const abitacolo = Math.abs(cx) < 0.74 && cy > -0.98 && cy < 1.16 && cz > 0.39 && cz < 1.52;
        const baule = Math.abs(cx) < 0.66 && cy >= 1.16 && cz > 0.62;
        // fascia scura rimasta dietro il parabrezza, visibile dal posto di guida
        const dietroParabrezza = Math.abs(cx) < 0.7 && cy < -0.3 && Math.max(tri[0][2], tri[1][2], tri[2][2]) > 1.2;
        if (((abitacolo || dietroParabrezza) && !specchietto) || baule) continue;
      }
      if ((vernice || fondo) && Math.abs(cx) >= 0.47 && cy <= 1.25 && cy >= -1.12) {
        const d = dividi(tri);
        resto.push(...d.resto);
        // la vecchia parete interna non segue la porta: chiuderebbe il vano di accesso
        if (vernice) { add(`ant-${lato}`, d.ant); add(`post-${lato}`, d.post); }
        continue;
      }
      resto.push(...tri);
    }
    if (!parti.size && !fondo) continue;
    m.geometry = costruisci(g, resto);
    m.geometry.computeBoundingSphere();
    for (const [id, tri] of parti) {
      metti(id, costruisci(g, tri), m.material);
      if (vernice && id !== 'portellone') pelle.set(id, tri);
      if (vernice && id === 'portellone') {
        // pannello interno con la forma esatta del portellone: niente più buchi
        const interno = costruisci(g, tri);
        interno.translate(0, -0.02, -0.006);
        metti(id, interno, pannello);
      }
    }
  }

  // ogni portiera diventa un pezzo solido: pannello interno, spessore sul contorno e battuta sulla scocca
  const matBattuta = vernicePrincipale?.material as THREE.Material;
  for (const [id, tri] of pelle) {
    const l = id.endsWith('-s') ? 1 : -1;
    const dx = -l * SPESSORE_PORTA;
    if (geoVernice) {
      const interno = costruisci(geoVernice, tri);
      interno.translate(dx, 0, 0);
      metti(id, interno, pannello);
    }
    const contorno = bordi(tri);
    metti(id, nastroBordo(contorno, dx), matBattuta);
    const battuta = new THREE.Mesh(nastroBordo(contorno.filter((e) => Math.abs((e.a[2] + e.b[2]) / 2 - cintura((e.a[1] + e.b[1]) / 2)) > 0.012), dx * 1.25), matBattuta);
    battuta.position.x = -l * 0.004;
    battuta.userData.pezzo = { tipo: 'carrozzeria' };
    battuta.userData.nome = 'Carrozzeria (grigio argento)';
    radice.add(battuta);

    // bracciolo
    const c = perni.get(id)!.userData.cerniera as THREE.Vector3;
    const media = tri.reduce((s, q) => s + q[0], 0) / tri.length;
    const yMedio = id.startsWith('ant') ? -0.42 : 0.45;
    const bracciolo = new THREE.Mesh(new THREE.BoxGeometry(0.07, id.startsWith('ant') ? 0.46 : 0.34, 0.045), new THREE.MeshStandardMaterial({ color: 0x25282c, roughness: 0.7 }));
    bracciolo.position.set(media + dx - l * 0.03 - c.x, yMedio - c.y, 0.72 - c.z);
    tag(bracciolo, id);
    perni.get(id)!.add(bracciolo);
  }

  // montante centrale: resta sulla scocca quando le portiere si aprono
  const nero = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.6, side: THREE.DoubleSide });
  for (const l of [1, -1]) {
    const punti = [...(pelle.get(l > 0 ? 'ant-s' : 'ant-d') ?? []), ...(pelle.get(l > 0 ? 'post-s' : 'post-d') ?? [])];
    if (!punti.length) continue;
    const pos: number[] = [], idx: number[] = [];
    const quote = Array.from({ length: 13 }, (_, i) => 0.38 + (i / 12) * (alto(0.125) + 0.015 - 0.38));
    const vetro: [number, number][] = [];
    radice.getObjectByName(l > 0 ? 'fmfiesta_doorglass_FL' : 'fmfiesta_doorglass_FR')?.traverse((o) => {
      const g = (o as THREE.Mesh).geometry;
      if (!g) return;
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) vetro.push([p.getZ(i), Math.abs(p.getX(i))]);
    });
    const mz = vetro.reduce((s, q) => s + q[0], 0) / Math.max(1, vetro.length), mx = vetro.reduce((s, q) => s + q[1], 0) / Math.max(1, vetro.length);
    const pend = vetro.reduce((s, q) => s + (q[0] - mz) * (q[1] - mx), 0) / Math.max(1e-6, vetro.reduce((s, q) => s + (q[0] - mz) ** 2, 0));
    const pianoVetro = (z: number) => mx + pend * (z - mz);
    quote.forEach((z) => {
      const y = z < 1.1 ? FUGA_CENTRO(z) : FUGA_CENTRO(1.1);
      const zCintura = cintura(y) - 0.03;
      let xS = pianoVetro(z) + 0.012;
      if (z < zCintura) {
        let d = Infinity;
        for (const q of punti) {
          const e = (q[1] - y) ** 2 + (q[2] - z) ** 2;
          if (e < d) { d = e; xS = Math.abs(q[0]); }
        }
      }
      const xo = l * (xS - 0.05), xi = l * (xS - 0.12), w = 0.034; // sta dentro la portiera chiusa
      pos.push(xo, y - w, z, xo, y + w, z, xi, y + w, z, xi, y - w, z);
    });
    for (let i = 0; i < quote.length - 1; i++) for (let f = 0; f < 4; f++) {
      const a = i * 4 + f, b = i * 4 + ((f + 1) % 4), c = a + 4, d = b + 4;
      idx.push(a, b, d, a, d, c);
    }
    const gm = new THREE.BufferGeometry();
    gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gm.setIndex(idx);
    gm.computeVertexNormals();
    const montante = new THREE.Mesh(gm, nero);
    montante.castShadow = true;
    montante.userData.pezzo = { tipo: 'carrozzeria' };
    montante.userData.nome = 'Montante centrale';
    radice.add(montante);
  }

  // vetri e specchietti: si spostano interi con la loro portiera
  const sposta = (nodo: string, id: string) => {
    const o = radice.getObjectByName(nodo);
    const p = perni.get(id);
    if (!o || !p) return;
    p.add(o);
    o.position.sub(p.userData.cerniera as THREE.Vector3);
    tag(o, id);
  };
  // il vetro dietro si divide: la parte mobile va con la portiera, il vetrino resta fisso sulla scocca
  for (const [nodo, id] of [['fmfiesta_doorglass_RL', 'post-s'], ['fmfiesta_doorglass_RR', 'post-d']] as const) {
    const n = radice.getObjectByName(nodo);
    const vetri: THREE.Mesh[] = [];
    n?.traverse((o) => { if ((o as THREE.Mesh).isMesh) vetri.push(o as THREE.Mesh); });
    for (const m of vetri) {
      const { g, v } = vertici(m.geometry);
      const av: V[] = [], fisso: V[] = [];
      for (let i = 0; i < v.length; i += 3) {
        const t = taglia([v[i], v[i + 1], v[i + 2]], (q) => q[1] - Y_VETRO_FISSO);
        av.push(...ventaglio(t.neg));
        fisso.push(...ventaglio(t.pos));
      }
      m.geometry = costruisci(g, av);
      const f = new THREE.Mesh(costruisci(g, fisso), m.material);
      f.userData.pezzo = { tipo: 'esterno', id: 'vetro-fisso' };
      f.userData.nome = 'Vetrino fisso posteriore';
      radice.add(f);
      const sulTaglio = av.filter((q) => Math.abs(q[1] - Y_VETRO_FISSO) < 1e-4).sort((p, q) => p[2] - q[2]);
      if (sulTaglio.length > 1) {
        const a = new THREE.Vector3(sulTaglio[0][0], sulTaglio[0][1], sulTaglio[0][2]);
        const e = sulTaglio[sulTaglio.length - 1];
        const b = new THREE.Vector3(e[0], e[1], e[2]);
        const dir = b.clone().sub(a);
        const c = perni.get(id)!.userData.cerniera as THREE.Vector3;
        const barra = new THREE.Mesh(new THREE.BoxGeometry(0.02, dir.length(), 0.03), new THREE.MeshStandardMaterial({ color: 0x0e0f11, roughness: 0.5 }));
        barra.position.copy(a).add(b).multiplyScalar(0.5).sub(c);
        barra.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        tag(barra, id);
        perni.get(id)!.add(barra);
      }
    }
  }
  sposta('fmfiesta_doorglass_FL', 'ant-s');
  sposta('fmfiesta_doorglass_FR', 'ant-d');
  sposta('fmfiesta_doorglass_RL', 'post-s');
  sposta('fmfiesta_doorglass_RR', 'post-d');
  sposta('fmfiesta_mirror_L', 'ant-s');
  sposta('fmfiesta_mirror_R', 'ant-d');
  sposta('fmfiesta_rearglass', 'portellone');

  // maniglie posteriori: copia di quella vera, appoggiata sulla lamiera della portiera
  if (vernicePrincipale && geoVernice) {
    for (const [l, id] of [[1, 'post-s'], [-1, 'post-d']] as const) {
      const tri = copiaManiglia.get(l), lam = pelle.get(id);
      if (!tri || !lam) continue;
      const yC = 0.83, zC = cintura(yC) - 0.125;
      let d = Infinity, xSup = 0;
      for (const q of lam) {
        const e = (q[1] - yC) ** 2 + (q[2] - zC) ** 2;
        if (e < d) { d = e; xSup = q[0]; }
      }
      const b = tri.reduce((s, q) => [s[0] + q[1] / tri.length, s[1] + q[2] / tri.length], [0, 0]);
      const esterno = tri.reduce((m, q) => (Math.abs(q[0]) > Math.abs(m) ? q[0] : m), 0);
      const dx = xSup + l * 0.034 - esterno;
      const copia = tri.map((q) => { const r = [...q]; r[0] += dx; r[1] += yC - b[0]; r[2] += zC - b[1]; return r; });
      metti(id, costruisci(geoVernice, copia), vernicePrincipale.material);
    }
  }

  return [...perni.entries()].map(([id, p]) => ({
    id,
    perno: p,
    asse: id === 'portellone' ? 'x' : 'z',
    angoloAperto: id === 'portellone' ? 1.2 : id.endsWith('-s') ? -1.05 : 1.05,
    aperta: false,
  }));
}

/** Abitacolo costruito per l'app: il modello scaricato non lo ha. Punto di vista compreso. */
export function creaAbitacolo(modello: THREE.Object3D) {
  const corpo = modello.getObjectByName('fmfiesta_body');
  const radice = corpo?.parent;
  if (!radice) return null;
  const g = new THREE.Group();
  // gli assi del gruppo seguono quelli del modello: (x,y,z) = (X,Y,Z)
  radice.add(g);
  const scuro = new THREE.MeshStandardMaterial({ color: 0x1d2023, roughness: 0.85 });
  const plancia = new THREE.MeshStandardMaterial({ color: 0x2b2e32, roughness: 0.7 });
  const tessuto = new THREE.MeshStandardMaterial({ color: 0x33373c, roughness: 0.98 });
  const cielo = new THREE.MeshStandardMaterial({ color: 0x8e9195, roughness: 0.95, side: THREE.DoubleSide });
  const metallo = new THREE.MeshStandardMaterial({ color: 0x8f9499, metalness: 0.7, roughness: 0.35 });
  const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, m: THREE.Material, rot = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz, 2, 2, 2), m);
    o.position.set(x, y, z);
    o.rotation.x = rot;
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  };

  box(1.34, 2.5, 0.03, 0, 0.18, 0.36, scuro); // pavimento
  // pezzi che la scansione della plancia sostituisce, se disponibile
  const generati: THREE.Object3D[] = [];
  generati.push(box(1.38, 0.42, 0.26, 0, -0.86, 0.9, plancia, 0.28)); // plancia
  // parafiamma e pannello sotto il volante: la scansione non arriva fin qui, quindi ha il colore della sua plastica
  box(1.38, 0.3, 0.42, 0, -1.1, 0.5, new THREE.MeshBasicMaterial({ color: 0x343a40 }));
  generati.push(box(0.24, 0.5, 0.3, 0, -0.68, 0.72, plancia)); // consolle centrale
  generati.push(box(0.17, 0.75, 0.13, 0, -0.08, 0.46, scuro)); // tunnel e leva
  generati.push(box(0.32, 0.12, 0.09, 0.37, -0.66, 1.03, scuro)); // cupolino strumenti
  box(1.02, 1.42, 0.012, 0, 0.36, 1.44, cielo); // cielo del tetto, più stretto della lamiera
  box(1.2, 0.46, 0.025, 0, 1.31, 0.62, scuro); // piano del bagagliaio, tutto dentro la scocca
  for (const l of [1, -1]) box(0.018, 0.46, 0.42, l * 0.6, 1.31, 0.83, scuro); // fianchi del bagagliaio
  box(1.2, 0.018, 0.18, 0, 1.54, 0.71, scuro); // soglia di carico
  box(1.3, 0.03, 0.42, 0, 1.08, 0.82, tessuto); // retro del sedile posteriore
  box(1.08, 0.3, 0.012, 0, 1.26, 1.03, scuro); // cappelliera

  // rivestimento interno dei montanti del parabrezza: dall'abitacolo non si vede la lamiera
  for (const l of [1, -1]) {
    const a = new THREE.Vector3(l * 0.665, -0.98, 0.98), b = new THREE.Vector3(l * 0.545, -0.36, 1.43);
    const d = b.clone().sub(a);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, d.length(), 4, 10), plancia);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    g.add(m);
  }

  const strumenti = new THREE.Mesh(new THREE.CircleGeometry(0.052, 24), new THREE.MeshBasicMaterial({ color: 0xd9e3e8 }));
  strumenti.position.set(0.37, -0.6, 1.0);
  strumenti.rotation.x = Math.PI / 2;
  g.add(strumenti);
  generati.push(strumenti);

  const sedile = new THREE.Group();
  const cuscino = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.52, 0.14, 3, 3, 2), tessuto);
  cuscino.position.set(0, 0, 0.56);
  const schienale = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.13, 0.62, 3, 2, 3), tessuto);
  schienale.position.set(0, 0.28, 0.88);
  schienale.rotation.x = 0.2;
  const poggiatesta = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.18), tessuto);
  poggiatesta.position.set(0, 0.36, 1.3);
  sedile.add(cuscino, schienale, poggiatesta);
  sedile.traverse((m) => { m.castShadow = true; });
  const guidatore = sedile;
  guidatore.position.set(0.37, 0.05, 0);
  const passeggero = sedile.clone();
  passeggero.position.x = -0.37;
  g.add(guidatore, passeggero);
  guidatore.traverse((m) => {
    m.userData.pezzo = { tipo: 'sedile' };
    m.userData.nome = 'Sedile del guidatore';
  });
  passeggero.traverse((m) => {
    m.userData.pezzo = { tipo: 'esterno', id: 'sedile' };
    m.userData.nome = 'Sedile del passeggero';
  });
  const dietro = box(1.26, 0.5, 0.13, 0, 0.82, 0.54, tessuto);
  const schienaleDietro = box(1.26, 0.12, 0.56, 0, 1.03, 0.84, tessuto, 0.16);
  for (const o of [dietro, schienaleDietro]) {
    o.userData.pezzo = { tipo: 'esterno', id: 'sedile' };
    o.userData.nome = 'Sedili posteriori';
  }

  const volante = new THREE.Group();
  volante.add(new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.017, 10, 40), scuro));
  const mozzo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 20), plancia);
  mozzo.rotation.x = Math.PI / 2;
  volante.add(mozzo);
  for (const a of [0, Math.PI * 0.82, Math.PI * 1.18]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.012), metallo);
    r.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0);
    r.rotation.z = a;
    volante.add(r);
  }
  const portaVolante = new THREE.Group();
  portaVolante.position.set(0.37, -0.4, 0.9);
  portaVolante.rotation.x = Math.PI / 2 - 0.42;
  portaVolante.add(volante);
  g.add(portaVolante);
  const piantone = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.32, 12), scuro);
  piantone.position.set(0.37, -0.55, 0.85);
  piantone.rotation.x = 0.42;
  g.add(piantone);
  generati.push(portaVolante, piantone);

  const occhio = new THREE.Object3D();
  occhio.position.set(0.37, 0.16, 1.22);
  g.add(occhio);
  return { gruppo: g, volante: volante as THREE.Object3D, occhio, guidatore, generati };
}

/** Monta la plancia scansionata al posto di quella generata: da qui in poi lo sterzo fa girare il volante vero. */
export function montaPlanciaScan(ab: NonNullable<ReturnType<typeof creaAbitacolo>>, scan: { resto: THREE.Mesh; volante: THREE.Group }) {
  ab.generati.forEach((o) => (o.visible = false));
  ab.gruppo.add(scan.resto, scan.volante);
  // fondo della plancia dove la scansione non è arrivata (estremità verso le portiere): arretrato dietro le superfici vere
  // solo alle estremità: al centro coprirebbe quadro strumenti e bocchette
  const matFondo = new THREE.MeshBasicMaterial({ color: 0x343a40 });
  for (const l of [1, -1]) {
    const fondo = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.3), matFondo);
    fondo.position.set(l * 0.57, -0.98, 0.93);
    ab.gruppo.add(fondo);
  }
  ab.volante = scan.volante.userData.rotante as THREE.Object3D;
  // guidatore e punto di vista centrati sul volante reale
  const x = scan.volante.position.x;
  ab.guidatore.position.x = x;
  ab.occhio.position.x = x;
}
