/**
 * Scansione 3D della plancia dell'auto dell'utente (Scaniverse, 24/11/2026).
 * Sostituisce plancia, consolle e volante generati. Il volante viene staccato dal resto
 * e montato sul suo asse reale, così gira quando si sterza.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const URL_PLANCIA = `${import.meta.env.BASE_URL}modelli/plancia.glb`;

/* Allineamento misurato (scala reale, 1:1): il centro della corona del volante coincide con il volante
   del modello e la base del parabrezza scansionata cade sul vetro del modello entro 1 cm.
   Scansione: x verso destra dell'auto, y in alto, z verso il guidatore (indietro).
   Abitacolo: X verso sinistra, Y verso la coda, Z in alto. */
const X_MEZZO = 0.016;
const Y0 = -0.821;
const Z0 = 0.408;
const daScan = (xs: number, ys: number, zs: number) => new THREE.Vector3(-(xs - X_MEZZO), Y0 + zs, Z0 + ys);

/** Corona del volante nella scansione: centro e asse (verso il guidatore) misurati con un cerchio sui punti del bordo. */
const CENTRO_VOLANTE: [number, number, number] = [-0.308, 0.602, 0.301];
const ASSE_VOLANTE = new THREE.Vector3(-0.03, 0.32, 0.947).normalize();
const RAGGIO_VOLANTE = 0.205;

/** Superficie interna del parabrezza del modello lungo la mezzeria. */
const quotaParabrezza = (y: number) => 1.04 + (y + 1.34) * 0.457;

export interface PlanciaScan {
  resto: THREE.Mesh;
  volante: THREE.Group;
}

export async function caricaScanPlancia(): Promise<PlanciaScan> {
  const gltf = await new GLTFLoader().loadAsync(URL_PLANCIA);
  let sorgente: THREE.Mesh | null = null;
  gltf.scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !sorgente) sorgente = o as THREE.Mesh;
  });
  if (!sorgente) throw new Error('scansione della plancia senza mesh');
  const m = sorgente as THREE.Mesh;
  const geo = m.geometry as THREE.BufferGeometry;
  const pos = geo.attributes.position as THREE.BufferAttribute;

  const c = new THREE.Vector3(...CENTRO_VOLANTE);
  const d = new THREE.Vector3();
  const tieni = new Uint8Array(pos.count);
  const delVolante = new Uint8Array(pos.count);
  const v = new THREE.Vector3();
  // il piano superiore della plancia ha preso i riflessi del cielo dal parabrezza: lì la texture viene scurita
  const colori = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    d.set(pos.getX(i), pos.getY(i), pos.getZ(i)).sub(c);
    const lungoAsse = d.dot(ASSE_VOLANTE);
    const raggio = Math.sqrt(Math.max(0, d.lengthSq() - lungoAsse * lungoAsse));
    delVolante[i] = raggio < RAGGIO_VOLANTE && lungoAsse > -0.06 && lungoAsse < 0.09 ? 1 : 0;
    v.copy(daScan(pos.getX(i), pos.getY(i), pos.getZ(i)));
    pos.setXYZ(i, v.x, v.y, v.z);
    // fuori restano parabrezza (con il paesaggio riflesso), portiere e pezzi staccati
    tieni[i] = v.z < quotaParabrezza(v.y) - 0.015 && Math.abs(v.x) < (v.z > 0.95 ? 0.6 : 0.665) && v.z > 0.37 && v.y > -1.25 ? 1 : 0;
    const riflesso = delVolante[i] ? 0 : THREE.MathUtils.clamp((v.z - 0.97) / 0.08, 0, 1) * THREE.MathUtils.clamp((-0.78 - v.y) / 0.08, 0, 1);
    const k = 1 - 0.45 * riflesso;
    colori[i * 3] = k; // il riflesso è azzurro: si toglie anche un po' di blu
    colori[i * 3 + 1] = k * (1 - 0.06 * riflesso);
    colori[i * 3 + 2] = k * (1 - 0.22 * riflesso);
  }
  pos.needsUpdate = true;
  geo.setAttribute('color', new THREE.BufferAttribute(colori, 3));

  const idx = geo.index!.array;
  const resto: number[] = [];
  const volante: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], e = idx[i + 2];
    if (!tieni[a] || !tieni[b] || !tieni[e]) continue;
    (delVolante[a] && delVolante[b] && delVolante[e] ? volante : resto).push(a, b, e);
  }

  const mappa = (m.material as THREE.MeshStandardMaterial).map;
  if (mappa) mappa.anisotropy = 8;
  const materiale = new THREE.MeshBasicMaterial({ map: mappa, color: 0xb4b4b4, vertexColors: true, side: THREE.DoubleSide });

  const geoResto = geo.clone();
  geoResto.setIndex(resto);
  geoResto.computeBoundingSphere();
  const meshResto = new THREE.Mesh(geoResto, materiale);
  meshResto.name = 'plancia-scansionata';

  // il volante ruota attorno al suo asse: l'asse z locale punta verso il parabrezza, come nel volante generato
  const perno = new THREE.Group();
  perno.position.copy(daScan(...CENTRO_VOLANTE));
  const asseAuto = new THREE.Vector3(-ASSE_VOLANTE.x, ASSE_VOLANTE.z, ASSE_VOLANTE.y);
  perno.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), asseAuto.clone().negate());
  perno.updateMatrix();
  const rotante = new THREE.Group();
  perno.add(rotante);
  const geoVolante = geo.clone();
  geoVolante.setIndex(volante);
  geoVolante.applyMatrix4(perno.matrix.clone().invert());
  geoVolante.computeBoundingSphere();
  const meshVolante = new THREE.Mesh(geoVolante, materiale);
  meshVolante.name = 'volante-scansionato';
  rotante.add(meshVolante);
  meshVolante.userData.nome = 'Volante';
  perno.userData.rotante = rotante;
  return { resto: meshResto, volante: perno };
}
