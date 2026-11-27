/**
 * Carica il modello 3D della Fiesta Mk7 (GLB scaricato da Sketchfab) e lo prepara per la scena:
 * orientamento nelle coordinate dell'auto (x dal muso alla coda, y in alto, +z lato sinistro),
 * materiali realistici assegnati in base al nome, cofano incernierato apribile.
 *
 * Modello: "Ford Fiesta MK6 2008-2019" di Merc_TV, licenza CC BY 4.0
 * https://sketchfab.com/3d-models/ford-fiesta-mk6-2008-2019-b57e5114d605433abf6c6b9f7749b473
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { cliccabile } from './modelli';
import { MAT_AUTO } from './auto';

export const CREDITI_MODELLO = {
  titolo: 'Ford Fiesta MK6 2008-2019',
  autore: 'Merc_TV',
  licenza: 'CC BY 4.0',
  url: 'https://sketchfab.com/3d-models/ford-fiesta-mk6-2008-2019-b57e5114d605433abf6c6b9f7749b473',
};

export const URL_MODELLO = `${import.meta.env.BASE_URL}modelli/ford_fiesta_mk6_2008-2019.glb`;

export interface FiestaGlb {
  modello: THREE.Group;
  cofano: THREE.Group;
  angoloChiuso: number;
  angoloAperto: number;
  lunghezza: number;
  /** centri ruota (x in coordinate dell'auto) misurati sui passaruota del modello */
  assi: [number, number];
}

function materialePer(nome: string): THREE.Material | null {
  const n = nome.toLowerCase();
  const m = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
  if (n === 'am5eunew1') {
    const v = MAT_AUTO.vernice();
    v.side = THREE.DoubleSide;
    return v;
  }
  if (n.includes('glass')) return MAT_AUTO.vetro();
  if (n.includes('mirror')) return m({ color: 0xdfe6ea, metalness: 1, roughness: 0.02 });
  if (n.includes('chrome')) return MAT_AUTO.cromo();
  if (n.includes('badges')) return m({ color: 0x1b3e8f, metalness: 0.4, roughness: 0.2, clearcoat: 1 });
  // fanali posteriori: lenti rosse opache (visibili da entrambi i lati), parabola interna rosso scuro
  if (n.includes('rearlights_light') || n.includes('foglights_red'))
    return m({ color: 0xb3150f, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide });
  if (n.includes('rearlights_glow')) return m({ color: 0xd0201a, emissive: 0x3a0503, roughness: 0.2, side: THREE.DoubleSide });
  if (n === 'am5eunew1_rearlights') return m({ color: 0xa8201a, metalness: 0.2, roughness: 0.3, side: THREE.DoubleSide });
  if (n.includes('reverselights')) return m({ color: 0xf2f2f2, roughness: 0.1, clearcoat: 1, side: THREE.DoubleSide });
  if (n.includes('orange')) return m({ color: 0xff8c1a, roughness: 0.15, clearcoat: 1 });
  if (n.includes('indicator')) return m({ color: 0xe6e8ea, metalness: 0.35, roughness: 0.22, clearcoat: 1 }); // parabola chiara, non specchio scuro
  if (n.includes('frontlights2_grey')) return m({ color: 0x3a3f44, metalness: 0.8, roughness: 0.2 });
  if (n.includes('frontlights2')) return m({ color: 0xdfe4e8, metalness: 0.9, roughness: 0.06, clearcoat: 1 });
  if (n.includes('frontlights') || n.includes('foglights')) return m({ color: 0xf6f8fa, emissive: 0x202020, roughness: 0.1, clearcoat: 1 });
  if (n.includes('underbody')) return new THREE.MeshStandardMaterial({ color: 0x1b1d1f, roughness: 0.95, side: THREE.DoubleSide });
  if (n.includes('raceparts_light')) return new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: 0.8, side: THREE.DoubleSide });
  if (n.includes('raceparts')) return new THREE.MeshStandardMaterial({ color: 0x161719, roughness: 0.7, side: THREE.DoubleSide });
  if (n.includes('black')) return new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: 0.55 });
  if (n.includes('grey')) return new THREE.MeshStandardMaterial({ color: 0x2d3033, roughness: 0.6, metalness: 0.2 });
  return null;
}

export async function caricaFiestaGlb(): Promise<FiestaGlb> {
  const gltf = await new GLTFLoader().loadAsync(URL_MODELLO);
  const radice = gltf.scene;
  radice.updateMatrixWorld(true);

  // materiali e ombre; ruote e pneumatici del modello vengono nascosti (montiamo i cerchi in acciaio)
  const cache = new Map<string, THREE.Material | null>();
  const lente = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.035, roughness: 0.08, specularIntensity: 0.35, depthWrite: false });
  let nodoCofano: THREE.Object3D | null = null;
  radice.traverse((o) => {
    const nome = o.name.toLowerCase();
    if (nome.includes('fmfiesta_hood')) nodoCofano = o;
    if (nome.includes('fmfiesta_tires') || nome.includes('fmfiesta_wheels') || nome.includes('fmfiesta_steer')) o.visible = false;
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mesh.userData.materialeOriginale = mats.map((mt) => mt.name).join(',');
    mesh.userData.nodo = mesh.parent?.name ?? '';
    const nuovi = mats.map((mt) => {
      const k = mt.name;
      if (!cache.has(k)) cache.set(k, materialePer(k));
      return cache.get(k) ?? mt;
    });
    mesh.material = Array.isArray(mesh.material) ? nuovi : nuovi[0];
    if (/fmfiesta_(body|bumper_F|bumper_R)/.test(mesh.userData.nodo) && mesh.userData.materialeOriginale === 'am5eunew1_glass') mesh.material = lente;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });

  // orientamento: asse più lungo orizzontale = lunghezza; il muso è dove c'è il cofano.
  // Il riquadro considera solo i pezzi visibili (le ruote nascoste del modello falserebbero l'altezza).
  const box = new THREE.Box3();
  radice.traverse((o) => {
    let visibile = true;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) visibile = false;
    if ((o as THREE.Mesh).isMesh && visibile) box.expandByObject(o);
  });
  const dim = box.getSize(new THREE.Vector3());
  const contenitore = new THREE.Group();
  contenitore.add(radice);
  // centra in pianta e appoggia a terra
  const centro = box.getCenter(new THREE.Vector3());
  radice.position.sub(new THREE.Vector3(centro.x, box.min.y, centro.z));
  const lungoX = dim.x > dim.z;
  const boxCofano = nodoCofano ? new THREE.Box3().setFromObject(nodoCofano as THREE.Object3D) : null;
  const cCofano = boxCofano ? boxCofano.getCenter(new THREE.Vector3()).sub(centro) : new THREE.Vector3();
  // ruota il contenitore in modo che il muso vada verso -x
  if (lungoX) {
    if (cCofano.x > 0) contenitore.rotation.y = Math.PI;
  } else {
    contenitore.rotation.y = cCofano.z > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  contenitore.rotation.y += Math.PI; // verificato a vista: senza questo giro il muso finisce verso la coda
  const lunghezza = Math.max(dim.x, dim.z);
  const modello = new THREE.Group();
  modello.add(contenitore);
  contenitore.position.x = lunghezza / 2; // muso a x = 0
  modello.updateMatrixWorld(true);

  // cofano: lo sposta in un perno sul bordo posteriore (verso il parabrezza)
  const cofano = new THREE.Group();
  if (nodoCofano) {
    const nc = nodoCofano as THREE.Object3D;
    const b = new THREE.Box3().setFromObject(nc);
    const perno = new THREE.Vector3(b.max.x - 0.01, b.max.y - 0.01, 0);
    cofano.position.copy(perno);
    modello.add(cofano);
    cofano.attach(nc); // mantiene la posizione mondiale
    cliccabile(cofano, { tipo: 'cofano' }, 'Cofano');
  }
  // il resto della carrozzeria è cliccabile come "carrozzeria"
  contenitore.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !o.userData.pezzo) {
      const mat = String(o.userData.materialeOriginale);
      const nodo = (() => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.name.startsWith('fmfiesta_')) return p.name; return ''; })();
      const esterno = nodo === 'fmfiesta_bumper_F' ? ['paraurti-ant', 'Paraurti anteriore']
        : nodo === 'fmfiesta_bumper_R' ? ['paraurti-post', 'Paraurti posteriore']
        : nodo === 'fmfiesta_windshield' ? ['parabrezza', 'Parabrezza']
        : /frontlights/.test(mat) ? ['fari', 'Fari anteriori']
        : /rearlights|reverselights/.test(mat) ? ['fanali', 'Fanali posteriori']
        : null;
      o.userData.pezzo = esterno ? { tipo: 'esterno', id: esterno[0] } : { tipo: 'carrozzeria' };
      o.userData.nome = esterno ? esterno[1] : 'Carrozzeria (grigio argento)';
    }
  });
  // il modello ha le minigonne quasi a terra: lo alzo all'altezza da terra reale (passaruota sopra ruote da 0,3 m di raggio)
  modello.position.y = 0.15;
  modello.updateMatrixWorld(true);

  // il modello non ha il motore: sotto il cofano c'è una lastra che chiude il vano. Tolgo i triangoli
  // che stanno dentro l'area del cofano, così si vede il vano motore interattivo.
  if (nodoCofano) {
    const hb = new THREE.Box3().setFromObject(cofano);
    const xMin = hb.min.x + 0.04;
    const xMax = hb.max.x - 0.02;
    const zMax = Math.max(Math.abs(hb.min.z), Math.abs(hb.max.z)) - 0.07;
    const yMin = hb.min.y - 0.2;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const n = new THREE.Vector3(), e = new THREE.Vector3();
    contenitore.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry.index) return;
      for (let p: THREE.Object3D | null = mesh; p; p = p.parent) if (p === cofano) return;
      const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
      if (mat.transparent || mat.name === '' && (mat as THREE.MeshPhysicalMaterial).clearcoat === 1) return; // vetri, fari e lamiera verniciata restano
      const pos = mesh.geometry.attributes.position;
      const idx = mesh.geometry.index.array;
      const tenuti: number[] = [];
      // il modello ha anche una lastra inclinata davanti alla paratia che copriva candele e cavi
      const lastra = /underbody|raceparts/.test(String(mesh.userData.materialeOriginale));
      for (let i = 0; i < idx.length; i += 3) {
        a.fromBufferAttribute(pos, idx[i]).applyMatrix4(mesh.matrixWorld);
        b.fromBufferAttribute(pos, idx[i + 1]).applyMatrix4(mesh.matrixWorld);
        c.fromBufferAttribute(pos, idx[i + 2]).applyMatrix4(mesh.matrixWorld);
        const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3, cz = (a.z + b.z + c.z) / 3;
        // solo superfici quasi orizzontali (la lastra di chiusura): pareti e gusci dei fari restano
        const ny = Math.abs(n.subVectors(b, a).cross(e.subVectors(c, a)).normalize().y);
        const nellaLastra = lastra && cx > 0.25 && cx < xMax && Math.abs(cz) < 0.64 && cy > hb.min.y;
        const dentro = nellaLastra || (ny > 0.6 && cx > xMin && cx < xMax && Math.abs(cz) < zMax && cy > yMin && cy < hb.max.y + 0.02);
        if (!dentro) tenuti.push(idx[i], idx[i + 1], idx[i + 2]);
      }
      if (tenuti.length !== idx.length) mesh.geometry.setIndex(tenuti);
    });
  }
  return { modello, cofano, angoloChiuso: 0, angoloAperto: -1.15, lunghezza, assi: [lunghezza - 3.175, lunghezza - 0.675] };
}
