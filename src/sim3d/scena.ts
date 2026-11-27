/**
 * Scena 3D dell'officina: rendering, telecamera, clic sui pezzi e animazioni.
 * Non contiene regole: riceve lo stato del simulatore e lo rappresenta.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Pezzo, StatoSim } from '../sim/candele';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { OutlinePass } from 'three/examples/jsm/postprocessing/OutlinePass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { creaOfficina, Officina } from './modelli';
import { AutoMk7 as Auto, creaFiesta } from './auto';
import { caricaFiestaGlb, type FiestaGlb } from './modelloGlb';
import { creaVanoMk7, impostaXPozzetti, impostaYTesta, POZZETTI_Z, USCITE_BOBINA, Vano, X_POZZETTI, Y_TESTA_CANDELA } from './vano';
import { creaCapannone } from './capannone';
import { SuoniAuto } from './suoni';
import { cambiaMarcia, MONDO, partenza, passoGuida, rimettiInPista, statoGuida, type StatoGuida } from './guida';
import { creaAbitacolo, creaAperture, montaPlanciaScan, type Apertura } from './aperture';
import { caricaScanPlancia } from './scanPlancia';
import { caricaScanVano, creaOcclusore, creaRaccordo, creaTexturaPozzetto, daScan, POZZETTI_SCAN, ritagliaCavi, ritagliaPezzi, type CavoScan, type ScanVano } from './scanVano';


export type NomeVista = 'esterno' | 'vano' | 'banco';
export type Modalita = 'libera' | 'riparazione';
export interface DatiGuida { giriMotore: number; marcia: number; automatico: boolean; kmh: number; giri: number; tempoGiro: number; ultimoGiro: number | null; prova: boolean }

const VISTE: Record<NomeVista, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  esterno: { pos: new THREE.Vector3(-4.6, 2.3, 3.9), target: new THREE.Vector3(-0.2, 0.7, 0) },
  vano: { pos: new THREE.Vector3(-2.65, 1.8, 0.12), target: new THREE.Vector3(-1.4, 0.55, -0.02) },
  banco: { pos: new THREE.Vector3(-1.45, 1.7, 1.65), target: new THREE.Vector3(-1.45, 0.93, 2.5) },
};

const OFFSET_AUTO = -1.97;

/* Visuale libera: velocità in m/s e limiti per non perdersi nel garage */
const VELOCITA = 1.1;
const MOLTIPLICATORE_SHIFT = 3;
const SENSIBILITA_SGUARDO = 0.0025;
const PASSO_ROTELLA = 0.14;
const LIMITE_ALTEZZA = 45;
const ALTEZZA_MINIMA = 0.06;
const TASTI_MOVIMENTO = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE']);

export class ScenaOfficina {
  private renderer: THREE.WebGLRenderer;
  private scena = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controlli: OrbitControls;
  private ray = new THREE.Raycaster();
  private auto: Auto;
  private vano: Vano;
  private officina: Officina;
  private luceVano: THREE.PointLight;
  private evidenziato: THREE.Object3D[] = [];
  private chiaveEvidenziata: string | null = null;
  private compositore!: EffectComposer;
  private contorno!: OutlinePass;
  private giuDa: { x: number; y: number } | null = null;
  /** Visuale libera attiva: la telecamera non gira più attorno a un punto fisso. */
  libera = false;
  private tasti = new Set<string>();
  private shift = false;
  private trascina: { x: number; y: number; bottone: number } | null = null;
  private volo: { da: THREE.Vector3; a: THREE.Vector3; tda: THREE.Vector3; ta: THREE.Vector3; t: number } | null = null;
  private obiettivi = new Map<THREE.Object3D, { pos?: THREE.Vector3; rotY?: number }>();
  private angoloCofano: number;
  private stato: StatoSim | null = null;
  private fermo = false;
  private orologio = new THREE.Clock();
  private veicolo = new THREE.Group();
  private sole!: THREE.DirectionalLight;
  private ruote: THREE.Object3D[] = [];
  private aperture: Apertura[] = [];
  private abitacolo: ReturnType<typeof creaAbitacolo> = null;
  private modalita: Modalita = 'libera';
  private cofanoLibero = false;
  private guida: StatoGuida | null = null;
  private prova: { difetto: boolean } | null = null;
  private vistaGuida: 'interna' | 'esterna' = 'interna';
  private sguardo = { y: 0, x: -0.1 };
  private tastiGuida = new Set<string>();
  private ultimoInvio = 0;
  private angoloRuote = 0;
  private suoni = new SuoniAuto();
  private urtoPrima = 0;
  private manoPrima = false;

  constructor(
    private contenitore: HTMLElement,
    private onClic: (p: Pezzo) => void,
    private onPassaggio: (nome: string | null, x: number, y: number, pezzo?: { tipo: string; id?: string }) => void,
    private onGuida: (d: DatiGuida | null) => void = () => {},
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    contenitore.appendChild(this.renderer.domElement);

    this.scena.background = new THREE.Color(0xbcd8ec);
    this.scena.fog = new THREE.Fog(0xcfe0ea, 180, 760);
    // riflessi realistici su vernice, vetri e cromature (ambiente da studio generato)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scena.environmentIntensity = 0.75;
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.02, 1400);
    this.camera.position.copy(VISTE.esterno.pos);
    // contorno del pezzo sotto il cursore (al posto di illuminarlo tutto)
    // bersaglio con multisample: senza, il passaggio di post-elaborazione perderebbe l'antialiasing
    this.compositore = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType }));
    this.compositore.addPass(new RenderPass(this.scena, this.camera));
    this.contorno = new OutlinePass(new THREE.Vector2(1, 1), this.scena, this.camera);
    this.contorno.visibleEdgeColor.set(0x4fb3ff);
    this.contorno.hiddenEdgeColor.set(0x1d4f75);
    this.contorno.edgeStrength = 4;
    this.contorno.edgeThickness = 1;
    this.contorno.edgeGlow = 0;
    this.compositore.addPass(this.contorno);
    this.compositore.addPass(new OutputPass());
    this.controlli = new OrbitControls(this.camera, this.renderer.domElement);
    this.controlli.target.copy(VISTE.esterno.target);
    this.controlli.enableDamping = false; // la visuale si ferma appena si lascia il mouse
    this.controlli.rotateSpeed = 0.35; // rotazione più lenta e precisa (predefinito 1)
    this.controlli.panSpeed = 0.5;
    this.controlli.zoomSpeed = 0.6;
    this.controlli.minDistance = 0.35;
    this.controlli.maxDistance = 30;
    this.controlli.maxPolarAngle = Math.PI * 0.49;

    // luci
    this.scena.add(new THREE.HemisphereLight(0xffffff, 0x55585a, 0.45));
    const sole = new THREE.DirectionalLight(0xfff8ee, 2.0);
    sole.position.set(-3, 6, 4);
    sole.castShadow = true;
    sole.shadow.mapSize.set(2048, 2048);
    sole.shadow.camera.left = -5;
    sole.shadow.camera.right = 5;
    sole.shadow.camera.top = 5;
    sole.shadow.camera.bottom = -5;
    sole.shadow.bias = -0.0005;
    this.scena.add(sole, sole.target);
    this.sole = sole;
    this.luceVano = new THREE.PointLight(0xfff4e0, 0, 2.2, 1.5);
    this.luceVano.position.set(OFFSET_AUTO + 0.55, 1.45, 0);
    this.veicolo.add(this.luceVano);

    this.officina = creaOfficina();
    this.auto = creaFiesta();
    this.vano = creaVanoMk7();
    this.veicolo.add(this.auto.gruppo, this.vano.gruppo);
    this.scena.add(this.officina.gruppo, creaCapannone(), this.veicolo);
    this.ruote = this.auto.gruppo.children.filter((c) => c.userData.pezzo?.tipo === 'ruota');
    this.ruote.forEach((r) => (r.userData.destra = r.position.z < 0));
    this.angoloCofano = this.auto.angoloChiuso;
    // se c'è il modello 3D scaricato, sostituisce la carrozzeria generata dal codice
    // mentre si carica, la carrozzeria generata resta nascosta; ricompare solo se il modello manca
    const generati = this.auto.gruppo.children.filter((c) => c.userData.pezzo?.tipo !== 'ruota');
    generati.forEach((c) => (c.visible = false));
    caricaFiestaGlb()
      .then((g) => this.usaModello(g))
      .catch((e) => {
        console.info('Modello GLB non disponibile, uso la carrozzeria generata:', e?.message ?? e);
        generati.forEach((c) => (c.visible = true));
      });
    // se c'è la scansione del motore vero, sostituisce il vano generato dal codice
    caricaScanVano()
      .then((sc) => this.usaScan(sc))
      .catch((e) => console.info('Scansione del vano non disponibile, uso il vano generato:', e?.message ?? e));

    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.giu);
    el.addEventListener('pointerup', this.su);
    el.addEventListener('pointermove', this.muovi);
    el.addEventListener('pointerleave', () => this.evidenzia(null));
    el.addEventListener('wheel', this.rotella, { passive: false });
    el.addEventListener('contextmenu', this.noMenu);
    window.addEventListener('keydown', this.tastoGiu);
    window.addEventListener('keyup', this.tastoSu);
    window.addEventListener('blur', this.azzeraTasti);
    window.addEventListener('resize', this.ridimensiona);
    this.ridimensiona();
    this.ciclo();
  }

  /** Mostra il modello GLB al posto della carrozzeria generata; tiene i cerchi in acciaio e il vano. */
  modelloCaricato = false;
  private usaModello(g: FiestaGlb) {
    if (this.fermo) return;
    for (const c of [...this.auto.gruppo.children]) {
      if (c.userData.pezzo?.tipo !== 'ruota') c.visible = false;
      else c.position.x = c.position.x < 2 ? g.assi[0] : g.assi[1]; // cerchi in acciaio centrati nei passaruota del modello
    }
    this.auto.gruppo.add(g.modello);
    this.vano.gruppo.traverse((o) => {
      if (o.userData.soloCarrozzeriaGenerata) o.visible = false;
    });
    this.auto.cofano = g.cofano;
    this.auto.angoloChiuso = g.angoloChiuso;
    this.auto.angoloAperto = g.angoloAperto;
    this.angoloCofano = this.cofanoAperto ? g.angoloAperto : g.angoloChiuso;
    g.cofano.rotation.z = this.angoloCofano;
    g.modello.updateMatrixWorld(true);
    this.aperture = creaAperture(g.modello);
    this.abitacolo = creaAbitacolo(g.modello);
    // plancia scansionata dell'auto dell'utente: se manca resta quella generata
    caricaScanPlancia()
      .then((p) => {
        if (!this.fermo && this.abitacolo) montaPlanciaScan(this.abitacolo, p);
      })
      .catch((e) => console.info('Scansione della plancia non disponibile, uso quella generata:', e?.message ?? e));
    this.modelloCaricato = true;
    this.datiGlb = g;
    this.unisciScanECarrozzeria();
  }

  /** Mostra il motore scansionato: restano visibili solo i pezzi che si smontano. */
  scanCaricata = false;
  private meshScan: THREE.Mesh | null = null;
  private datiScan: ScanVano | null = null;
  private datiGlb: FiestaGlb | null = null;
  private raccordo: THREE.Mesh | null = null;
  private caviScan: (CavoScan & { riposo: THREE.Vector3 })[] = [];
  /** Centro di ogni pozzetto sulla superficie del coperchio. */
  private pozziScan: THREE.Vector3[] = [];
  private occlusore: ((r: THREE.Ray) => number) | null = null;
  private usaScan(sc: ScanVano) {
    if (this.fermo) return;
    const v = this.vano;
    const tieni = new Set<THREE.Object3D>([...v.candele, ...v.cappucci, ...v.cavi, ...v.etichetteCavi, ...v.pozzetti, ...v.numeriPozzetti, ...v.numeriBobina]);
    v.gruppo.children.forEach((c) => {
      if (!tieni.has(c)) c.traverse((o) => (o.visible = false));
    });
    v.gruppo.add(sc.mesh);
    this.meshScan = sc.mesh;

    // cilindri: pozzetti e candele nei punti reali, sul lato del coperchio verso il parabrezza
    // la quota viene dal cappuccio misurato: dall'alto il raggio colpirebbe il bordo sotto il parabrezza
    const posizioni = POZZETTI_SCAN.map(([x, y, z]) => daScan(x, y, z));
    impostaXPozzetti(posizioni.reduce((s, p) => s + p.x, 0) / posizioni.length);
    impostaYTesta(posizioni.reduce((s, p) => s + p.y, 0) / posizioni.length + 0.012);
    posizioni.forEach((p, i) => {
      POZZETTI_Z[i] = p.z;
      v.candele[i].position.set(0, 0, 0);
      v.cappucci[i].position.set(0, 0, 0);
      // i cappucci creati dal codice restano solo come riferimento invisibile per il movimento
      v.cappucci[i].traverse((o) => (o.visible = false));
      v.cavi[i].visible = false;
      v.numeriBobina[i].scale.setScalar(0); // quale uscita va a quale cavo non si legge dalla scansione
    });

    // cavi veri: ritagliati dalla scansione e incernierati sulla fascetta
    const ritagliati = ritagliaCavi(sc);

    // quota del coperchio attorno a ogni pozzetto, misurata dopo aver tolto i cavi
    this.pozziScan = posizioni.map((p) => {
      const quote: number[] = [];
      for (let a = 0; a < 10; a++) {
        const q = sc.altezza(p.x + Math.cos((a / 10) * Math.PI * 2) * 0.028, p.z + Math.sin((a / 10) * Math.PI * 2) * 0.028, NaN, p.y + 0.012);
        if (q > p.y - 0.05) quote.push(q);
      }
      quote.sort((x, y) => x - y);
      return new THREE.Vector3(p.x, quote.length ? quote[Math.floor(quote.length / 2)] : p.y - 0.02, p.z);
    });
    const texPozzetto = creaTexturaPozzetto();
    const matPozzetto = new THREE.MeshBasicMaterial({ map: texPozzetto, transparent: true, depthWrite: false });
    this.pozziScan.forEach((p, i) => {
      const pozzetto = v.pozzetti[i];
      pozzetto.geometry.dispose();
      pozzetto.geometry = new THREE.CircleGeometry(0.03, 32).rotateX(-Math.PI / 2);
      pozzetto.material = matPozzetto;
      pozzetto.castShadow = false;
      pozzetto.renderOrder = 2;
      pozzetto.position.set(p.x, p.y + 0.003, p.z);
      v.numeriPozzetti[i].position.set(p.x - 0.05, p.y + 0.045, p.z);
    });

    this.caviScan = ritagliati.map((c, i) => {
      c.perno.traverse((o) => {
        if (!(o as THREE.Mesh).isMesh) return;
        o.userData.pezzo = { tipo: 'cavo', n: i + 1 };
        o.userData.nome = `Cavo candela n° ${i + 1}`;
      });
      v.gruppo.add(c.perno, c.fondo);
      return { ...c, riposo: this.posCappuccio(i) };
    });

    // pezzi veri ritagliati dalla scansione: clic e contorno seguono la loro forma
    ritagliaPezzi(sc).forEach((m) => v.gruppo.add(m));
    this.occlusore = creaOcclusore(sc.mesh);
    // misure finite: la scansione (400 mila triangoli) non deve rallentare ogni movimento del mouse
    sc.mesh.raycast = () => {};
    this.scanCaricata = true;
    if (this.stato) this.aggiorna(this.stato);
    // candele e cappucci vanno subito al loro posto, senza volare dalla vecchia posizione
    for (const o of [...v.candele, ...v.cappucci]) {
      const ob = this.obiettivi.get(o)?.pos;
      if (ob) o.position.copy(ob);
    }
    this.ricostruisciCavi();
    this.datiScan = sc;
    this.unisciScanECarrozzeria();
  }

  /** Punto di riferimento del cappuccio quando è infilato sulla candela del cilindro i. */
  private posCappuccio(i: number) {
    const p = this.pozziScan[i];
    return p ? new THREE.Vector3(p.x, p.y + 0.018, p.z) : new THREE.Vector3(X_POZZETTI, Y_TESTA_CANDELA - 0.01, POZZETTI_Z[i]);
  }

  /** Serve sia la scansione sia la carrozzeria: si caricano in ordine variabile. */
  private unisciScanECarrozzeria() {
    if (this.raccordo || !this.datiScan || !this.datiGlb) return;
    this.raccordo = creaRaccordo(this.datiScan, this.datiGlb.modello, this.datiGlb.cofano, this.vano.gruppo);
    this.datiScan.mesh.add(this.raccordo); // appare e sparisce insieme alla scansione
  }

  /* ------------------ input ------------------ */

  private colpito(e: PointerEvent): THREE.Object3D | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(v, this.camera);
    const tutti = this.ray
      .intersectObjects(this.scena.children, true)
      .filter((h) => this.davveroVisibile(h.object) && !(h.object as THREE.Sprite).isSprite);
    const limite = this.distanzaOcclusione(tutti);
    const hits = tutti.filter((h) => h.object.userData.pezzo && h.distance <= limite && !this.ruotaNelVano(h));
    // a cofano aperto il cofano non deve coprire i pezzi del vano che ci sono dietro
    const primo = hits[0];
    if (primo && this.cofanoAperto && primo.object.userData.pezzo.tipo === 'cofano') {
      const dietro = hits.find((h) => !['cofano', 'carrozzeria', 'esterno'].includes(h.object.userData.pezzo.tipo));
      if (dietro) return dietro.object;
    }
    return primo?.object ?? null;
  }

  /** Fin dove arriva il raggio prima di sbattere contro la superficie scansionata. */
  private distanzaOcclusione(colpi: THREE.Intersection[]) {
    if (!this.occlusore || !this.meshScan?.visible) return Infinity;
    const locale = this.ray.ray.clone().applyMatrix4(this.meshScan.matrixWorld.clone().invert());
    let d = this.occlusore(locale);
    for (const h of colpi) if (h.object.userData.occlusore) d = Math.min(d, h.distance);
    return d + 0.008; // piccolo margine: i pezzi ritagliati stanno a filo della scansione
  }

  /** Guardando dentro il vano la ruota non si seleziona, nemmeno attraverso i buchi della scansione. */
  private ruotaNelVano(h: THREE.Intersection) {
    if (h.object.userData.pezzo?.tipo !== 'ruota' || !this.meshScan?.visible) return false;
    const m = this.vano.gruppo.matrixWorld;
    const box = new THREE.Box3(new THREE.Vector3(0.17, 0.55, -0.72), new THREE.Vector3(1.08, 1.18, 0.72)).applyMatrix4(m);
    const p = this.ray.ray.intersectBox(box, new THREE.Vector3());
    return !!p && p.distanceTo(this.ray.ray.origin) < h.distance;
  }

  /** Il raggio ignora la visibilità: un pezzo è cliccabile solo se lui e tutti i genitori sono visibili. */
  private davveroVisibile(o: THREE.Object3D) {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  }

  /** Per il collaudo: nome del pezzo sotto le coordinate dello schermo. */
  pezzoA(clientX: number, clientY: number): string | null {
    const o = this.colpito({ clientX, clientY } as PointerEvent);
    return o ? (o.userData.nome as string) : null;
  }

  /** Per il collaudo: punti dello schermo dove si vede il pezzo con quel nome (centro e vertici visibili). */
  schermoDi(nome: string): [number, number] | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    const candidati: THREE.Vector3[] = [];
    this.scena.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh || o.userData.nome !== nome || !o.visible) return;
      const b = new THREE.Box3().setFromObject(o);
      const c = b.getCenter(new THREE.Vector3());
      candidati.push(c, new THREE.Vector3(c.x, b.max.y, c.z));
    });
    for (const p of candidati) {
      const v = p.clone().project(this.camera);
      const x = r.left + ((v.x + 1) / 2) * r.width;
      const y = r.top + ((1 - v.y) / 2) * r.height;
      for (const [dx, dy] of [[0, 0], [0, 3], [0, -3], [3, 0], [-3, 0], [0, 6], [0, -6]]) {
        if (this.pezzoA(x + dx, y + dy) === nome) return [x + dx, y + dy];
      }
    }
    return null;
  }

  get inVolo() {
    return this.volo !== null;
  }

  private giu = (e: PointerEvent) => {
    if (this.guida) {
      this.trascina = { x: e.clientX, y: e.clientY, bottone: e.button };
      this.renderer.domElement.setPointerCapture(e.pointerId);
      return;
    }
    this.giuDa = { x: e.clientX, y: e.clientY };
    if (this.libera) {
      this.trascina = { x: e.clientX, y: e.clientY, bottone: e.button };
      this.renderer.domElement.setPointerCapture(e.pointerId);
    }
  };

  private su = (e: PointerEvent) => {
    if (this.trascina) {
      this.trascina = null;
      if (this.renderer.domElement.hasPointerCapture(e.pointerId)) this.renderer.domElement.releasePointerCapture(e.pointerId);
    }
    if (!this.giuDa) return;
    const mosso = Math.hypot(e.clientX - this.giuDa.x, e.clientY - this.giuDa.y);
    this.giuDa = null;
    if (mosso > 6 || e.button !== 0) return;
    const o = this.colpito(e);
    if (o) this.clicSu(o);
  };

  /** Porte e cofano si aprono sempre; le regole del lavoro valgono solo durante una riparazione. */
  private clicSu(o: THREE.Object3D) {
    const p = o.userData.pezzo as { tipo: string; id?: string };
    if (p.tipo === 'apertura') {
      const a = this.aperture.find((x) => x.id === p.id);
      if (a) {
        a.aperta = !a.aperta;
        this.suoni.effetto(a.aperta ? 'apri' : 'chiudi');
      }
      return;
    }
    if (p.tipo === 'sedile') {
      if (this.modalita === 'libera') this.sali();
      return;
    }
    if (p.tipo === 'esterno') return;
    if (this.modalita === 'libera') {
      if (p.tipo === 'cofano') {
        this.cofanoLibero = !this.cofanoLibero;
        this.suoni.effetto('cofano');
        if (this.stato) this.aggiorna(this.stato);
      }
      return;
    }
    this.onClic(p as Pezzo);
  }

  private muovi = (e: PointerEvent) => {
    if (this.guida) {
      // dall'abitacolo la visuale resta fissa sulla strada: il mouse la gira solo da fuori
      if (this.trascina && this.vistaGuida === 'esterna') {
        this.sguardo.y -= (e.clientX - this.trascina.x) * SENSIBILITA_SGUARDO;
        this.sguardo.x = THREE.MathUtils.clamp(this.sguardo.x - (e.clientY - this.trascina.y) * SENSIBILITA_SGUARDO, -0.7, 0.6);
        this.trascina.x = e.clientX;
        this.trascina.y = e.clientY;
      }
      return;
    }
    if (this.libera && this.trascina) {
      this.trascinaLibera(e);
      return;
    }
    const o = this.colpito(e);
    this.evidenzia(o);
    const r = this.renderer.domElement.getBoundingClientRect();
    this.onPassaggio(o ? (o.userData.nome as string) : null, e.clientX - r.left, e.clientY - r.top, o?.userData.pezzo);
    this.renderer.domElement.style.cursor = o ? 'pointer' : 'grab';
  };

  /** Evidenzia solo il contorno di tutte le mesh che appartengono allo stesso pezzo. */
  private evidenzia(o: THREE.Object3D | null) {
    const chiave = o ? JSON.stringify(o.userData.pezzo) : null;
    if (chiave === this.chiaveEvidenziata) return;
    this.chiaveEvidenziata = chiave;
    this.evidenziato = [];
    if (o && chiave !== JSON.stringify({ tipo: 'carrozzeria' })) {
      this.scena.traverse((m) => {
        if ((m as THREE.Mesh).isMesh && m.visible && JSON.stringify(m.userData.pezzo) === chiave) this.evidenziato.push(m);
      });
    }
    this.contorno.selectedObjects = this.evidenziato;
  }

  /* ------------------ visuale libera (WASD) ------------------ */

  private tastoGiu = (e: KeyboardEvent) => {
    this.shift = e.shiftKey;
    if (this.guida) {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
        this.tastiGuida.add(e.code);
      } else if (e.code === 'KeyC' && !e.repeat) {
        this.vistaGuida = this.vistaGuida === 'interna' ? 'esterna' : 'interna';
        this.sguardo = { y: 0, x: this.vistaGuida === 'interna' ? -0.1 : -0.18 };
      } else if (e.code === 'KeyE' && !e.repeat) {
        if (cambiaMarcia(this.guida, 1)) this.suoni.effetto('marcia');
      } else if (e.code === 'KeyQ' && !e.repeat) {
        if (cambiaMarcia(this.guida, -1)) this.suoni.effetto('marcia');
      } else if (e.code === 'KeyG' && !e.repeat) {
        this.guida.automatico = !this.guida.automatico;
        if (this.guida.automatico && this.guida.marcia < 1 && this.guida.v >= 0) this.guida.marcia = 1;
      } else if (e.code === 'KeyM' && !e.repeat) this.suoni.alternaMuto();
      else if (e.code === 'KeyR' && !e.repeat) rimettiInPista(this.guida);
      else if (e.code === 'KeyF' && !e.repeat) this.scendi();
      return;
    }
    // F vicino all'auto: si sale direttamente, senza dover mirare al sedile
    if (e.code === 'KeyF' && !e.repeat && this.modalita === 'libera' && this.camera.position.distanceTo(this.veicolo.position) < 9) {
      const el = e.target as HTMLElement | null;
      if (!el || !['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) this.sali();
      return;
    }
    if (!TASTI_MOVIMENTO.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target as HTMLElement | null;
    if (el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)) return;
    e.preventDefault();
    this.tasti.add(e.code);
    this.entraLibera();
  };

  private tastoSu = (e: KeyboardEvent) => {
    this.shift = e.shiftKey;
    this.tasti.delete(e.code);
    this.tastiGuida.delete(e.code);
  };

  private azzeraTasti = () => {
    this.tasti.clear();
    this.tastiGuida.clear();
    this.shift = false;
    this.trascina = null;
  };

  private noMenu = (e: Event) => e.preventDefault();

  private rotella = (e: WheelEvent) => {
    if (!this.libera || this.guida) return;
    e.preventDefault();
    const dir = this.camera.getWorldDirection(new THREE.Vector3());
    this.camera.position.addScaledVector(dir, -Math.sign(e.deltaY) * PASSO_ROTELLA);
    this.limitaTelecamera();
  };

  /** Passa alla visuale libera mantenendo esattamente l'inquadratura attuale. */
  private entraLibera() {
    if (this.libera) return;
    this.libera = true;
    this.volo = null;
    this.controlli.enabled = false;
  }

  /** Trascinando col sinistro si guarda attorno, col destro si scivola di lato e in alto. */
  private trascinaLibera(e: PointerEvent) {
    const d = this.trascina!;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    if (d.bottone === 2) {
      const destra = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
      const alto = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1);
      this.camera.position.addScaledVector(destra, -dx * 0.002).addScaledVector(alto, dy * 0.002);
      this.limitaTelecamera();
      return;
    }
    const eul = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    eul.y -= dx * SENSIBILITA_SGUARDO;
    eul.x = THREE.MathUtils.clamp(eul.x - dy * SENSIBILITA_SGUARDO, -1.54, 1.54);
    eul.z = 0;
    this.camera.quaternion.setFromEuler(eul);
  }

  private muoviLibera(dt: number) {
    if (!this.tasti.size) return;
    const k = (a: string, b: string) => (this.tasti.has(a) ? 1 : 0) - (this.tasti.has(b) ? 1 : 0);
    const avanti = this.camera.getWorldDirection(new THREE.Vector3());
    const destra = new THREE.Vector3().crossVectors(avanti, this.camera.up).normalize();
    const passo = new THREE.Vector3()
      .addScaledVector(avanti, k('KeyW', 'KeyS'))
      .addScaledVector(destra, k('KeyD', 'KeyA'))
      .add(new THREE.Vector3(0, k('KeyE', 'KeyQ'), 0));
    if (passo.lengthSq() === 0) return;
    // vicino all'auto si è precisi, nel capannone ci si sposta più in fretta
    const lontano = THREE.MathUtils.clamp(this.camera.position.distanceTo(this.veicolo.position) / 3.5, 1, 7);
    passo.normalize().multiplyScalar(VELOCITA * lontano * (this.shift ? MOLTIPLICATORE_SHIFT : 1) * dt);
    this.camera.position.add(passo);
    this.limitaTelecamera();
  }

  private limitaTelecamera() {
    const p = this.camera.position;
    p.x = THREE.MathUtils.clamp(p.x, MONDO.x0, MONDO.x1);
    p.z = THREE.MathUtils.clamp(p.z, MONDO.z0, MONDO.z1);
    p.y = THREE.MathUtils.clamp(p.y, ALTEZZA_MINIMA, LIMITE_ALTEZZA);
  }

  /* ------------------ modalità e guida ------------------ */

  private get cofanoAperto() {
    if (this.guida) return false;
    return this.modalita === 'libera' ? this.cofanoLibero : !!this.stato?.cofanoAperto;
  }

  get inGuida() {
    return this.guida !== null;
  }

  /** Cambia modalità riportando l'auto in postazione, con tutto chiuso. */
  impostaModalita(m: Modalita) {
    if (this.guida) this.scendi(true);
    this.modalita = m;
    this.cofanoLibero = false;
    this.aperture.forEach((a) => (a.aperta = false));
    this.portaInPostazione();
    if (this.stato) this.aggiorna(this.stato);
    if (m === 'riparazione') this.vista('esterno');
  }

  private portaInPostazione() {
    this.veicolo.position.set(0, 0, 0);
    this.veicolo.rotation.set(0, 0, 0);
    this.ruote.forEach((r) => (r.rotation.set(0, r.userData.destra ? Math.PI : 0, 0)));
    this.sole.position.set(-3, 6, 4);
    this.sole.target.position.set(0, 0, 0);
  }

  /** Sale alla guida. Con `prova` parte dalla griglia per il giro di controllo dopo la riparazione. */
  sali(prova?: { difetto: boolean }) {
    if (this.guida || !this.abitacolo) return;
    this.aperture.forEach((a) => (a.aperta = false));
    this.prova = prova ?? null;
    const p = this.veicolo.position;
    this.guida = prova ? partenza() : statoGuida(p.x, p.z, this.veicolo.rotation.y);
    this.volo = null;
    this.libera = false;
    this.controlli.enabled = false;
    this.vistaGuida = 'interna';
    this.sguardo = { y: 0, x: -0.1 };
    this.urtoPrima = 0;
    this.suoni.effetto('chiudi');
    this.suoni.accendi(this.guida.avviamento);
    this.evidenzia(null);
    this.onPassaggio(null, 0, 0);
    this.renderer.domElement.style.cursor = 'default';
    if (this.stato) this.aggiorna(this.stato);
  }

  scendi(senzaAvviso = false) {
    const g = this.guida;
    if (!g) return;
    this.guida = null;
    this.suoni.spegni();
    this.suoni.effetto('apri');
    this.tastiGuida.clear();
    this.trascina = null;
    const eraProva = !!this.prova;
    this.prova = null;
    if (eraProva) {
      this.portaInPostazione();
      this.camera.position.copy(VISTE.esterno.pos);
      this.controlli.target.copy(VISTE.esterno.target);
    } else {
      // scende dal lato guidatore e resta accanto all'auto
      const c = this.veicolo.position;
      const lato = new THREE.Vector3(Math.sin(g.rotta), 0, Math.cos(g.rotta));
      const dietro = new THREE.Vector3(Math.cos(g.rotta), 0, -Math.sin(g.rotta));
      this.camera.position.copy(c).addScaledVector(lato, 3.6).addScaledVector(dietro, 2.2).setY(1.7);
      this.controlli.target.copy(c).setY(0.75);
    }
    this.limitaTelecamera();
    this.camera.up.set(0, 1, 0);
    this.camera.fov = 45;
    this.camera.updateProjectionMatrix();
    this.controlli.enabled = true;
    this.veicolo.rotation.set(0, this.veicolo.rotation.y, 0);
    if (this.stato) this.aggiorna(this.stato);
    if (!senzaAvviso) this.onGuida(null);
  }

  private muoviGuida(dt: number) {
    const s = this.guida!;
    const k = this.tastiGuida;
    const comandi = {
      gas: k.has('KeyW') || k.has('ArrowUp'),
      freno: k.has('KeyS') || k.has('ArrowDown'),
      sinistra: k.has('KeyA') || k.has('ArrowLeft'),
      destra: k.has('KeyD') || k.has('ArrowRight'),
      mano: k.has('Space'),
    };
    passoGuida(s, comandi, dt, !!this.prova?.difetto);

    // assetto calcolato dalle sospensioni: la scocca si inclina in curva, frenata e accelerazione
    this.veicolo.position.set(s.x, 0, s.z);
    this.veicolo.rotation.set(s.rollio, s.rotta, -s.beccheggio, 'YXZ');

    this.angoloRuote += (s.v / 0.29) * dt;
    const centro = this.ruote.reduce((m, r) => m + r.position.x, 0) / Math.max(1, this.ruote.length);
    this.ruote.forEach((r) => {
      const anteriore = r.position.x < centro;
      const dest = r.userData.destra as boolean;
      r.rotation.set(0, (dest ? Math.PI : 0) + (anteriore ? s.sterzo : 0), dest ? -this.angoloRuote : this.angoloRuote);
    });
    if (this.abitacolo) this.abitacolo.volante.rotation.z = -s.sterzo * 15; // rapporto dello sterzo

    if (s.urto > this.urtoPrima + 0.12) this.suoni.effetto('urto');
    this.urtoPrima = s.urto;
    if (comandi.mano && !this.manoPrima) this.suoni.effetto('mano');
    this.manoPrima = comandi.mano;
    this.suoni.aggiorna({
      giri: s.giriMotore, farfalla: s.cambio > 0 ? 0 : s.farfalla, velocita: Math.hypot(s.v, s.vl), slittamento: s.slittamento,
      suErba: s.suErba, interna: this.vistaGuida === 'interna', difetto: !!this.prova?.difetto,
    });

    // l'ombra segue l'auto
    this.sole.target.position.set(s.x, 0, s.z);
    this.sole.position.set(s.x - 3, 6, s.z + 4);

    // lasciato il mouse, lo sguardo torna sulla strada
    if (!this.trascina) {
      const riposo = this.vistaGuida === 'interna' ? -0.1 : -0.18;
      const q = Math.min(1, dt * 3);
      this.sguardo.y += (0 - this.sguardo.y) * q;
      this.sguardo.x += (riposo - this.sguardo.x) * q;
    }
    const fov = this.vistaGuida === 'interna' ? 72 : 55;
    if (this.camera.fov !== fov) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    this.veicolo.updateMatrixWorld(true);
    const scossa = s.urto * 0.03 + (this.prova?.difetto && comandi.gas ? 0.003 : 0) + (s.suErba ? Math.min(0.012, Math.abs(s.v) * 0.0012) : 0);
    if (this.vistaGuida === 'interna' && this.abitacolo) {
      this.abitacolo.occhio.getWorldPosition(this.camera.position);
      // la testa segue il peso: indietro in accelerazione, avanti in frenata
      this.camera.position.addScaledVector(new THREE.Vector3(-Math.cos(s.rotta), 0, Math.sin(s.rotta)), -s.ax * 0.004);
      this.sguardo = { y: 0, x: -0.1 };
      const eul = new THREE.Euler(this.sguardo.x, s.rotta + Math.PI / 2 - s.ay * 0.002, s.rollio * 0.6, 'YXZ');
      this.camera.quaternion.setFromEuler(eul);
    } else {
      const a = s.rotta + this.sguardo.y;
      const voluta = new THREE.Vector3(s.x + Math.cos(a) * 5.4, 2.1 - this.sguardo.x * 3, s.z - Math.sin(a) * 5.4);
      this.camera.position.lerp(voluta, Math.min(1, dt * 7));
      this.camera.lookAt(s.x, 0.95, s.z);
    }
    if (scossa) this.camera.position.y += Math.sin(s.tempo * 61) * scossa;

    if (s.tempo - this.ultimoInvio > 0.1 || s.tempo < this.ultimoInvio) {
      this.ultimoInvio = s.tempo;
      this.onGuida({ giriMotore: s.giriMotore, marcia: s.marcia, automatico: s.automatico, kmh: Math.abs(s.v) * 3.6, giri: s.giri, tempoGiro: s.tempoGiro, ultimoGiro: s.ultimoGiro, prova: !!this.prova });
    }
  }

  /** Per il collaudo: stato della guida e comandi simulati. */
  get datiCollaudo() {
    return { guida: this.guida, aperture: this.aperture.map((a) => ({ id: a.id, aperta: a.aperta })), modalita: this.modalita };
  }
  premi(codici: string[]) {
    this.tastiGuida = new Set(codici);
  }
  apri(id: string, aperta = true) {
    const a = this.aperture.find((x) => x.id === id);
    if (a) a.aperta = aperta;
  }

  /* ------------------ viste ------------------ */

  /** Vista scelta dal gioco (es. apertura del cofano): non toglie l'inquadratura scelta da chi gioca. */
  vistaAutomatica(nome: NomeVista) {
    if (!this.libera) this.vista(nome);
  }

  vista(nome: NomeVista) {
    if (this.libera) {
      // torna alla rotazione attorno a un punto, partendo da dove guardi ora
      this.libera = false;
      this.trascina = null;
      this.controlli.target.copy(this.camera.position).addScaledVector(this.camera.getWorldDirection(new THREE.Vector3()), 1);
      this.controlli.enabled = true;
    }
    const v = VISTE[nome];
    this.volo = { da: this.camera.position.clone(), a: v.pos.clone(), tda: this.controlli.target.clone(), ta: v.target.clone(), t: 0 };
  }

  /* ------------------ stato → scena ------------------ */

  aggiorna(s: StatoSim) {
    this.stato = s;
    const aperto = this.cofanoAperto;
    const conNumeri = this.modalita === 'riparazione' && aperto;
    this.angoloCofano = aperto ? this.auto.angoloAperto : this.auto.angoloChiuso;
    this.luceVano.intensity = aperto ? 1.6 : 0;
    // i numeri sopra i pezzi si vedono solo lavorando a cofano aperto
    this.vano.gruppo.traverse((o) => {
      if ((o as THREE.Sprite).isSprite) o.visible = conNumeri;
    });
    const coll = this.vano.collettore.material as THREE.MeshStandardMaterial;
    coll.emissive.setHex(s.motoreCaldo ? 0x5a1a00 : 0x000000);

    // sulla scansione dal foro spunta solo la cima della candela, come nel pozzetto vero
    const posCandela = (i: number) => {
      const p = this.pozziScan[i];
      return p ? new THREE.Vector3(p.x, p.y - 0.062, p.z) : new THREE.Vector3(X_POZZETTI, Y_TESTA_CANDELA - 0.07, POZZETTI_Z[i]);
    };

    s.cilindri.forEach((c, i) => {
      const g = this.vano.candele[i];
      const nuova = c.candela === 'nuova-a-mano' || c.candela === 'nuova-serrata';
      this.coloraCandela(g, nuova);
      // sulla scansione il foro scuro compare solo quando il cappuccio è stato tolto
      if (this.scanCaricata) {
        const scoperto = c.cavoSopra === null;
        this.vano.pozzetti[i].visible = scoperto;
        this.vano.numeriPozzetti[i].visible = conNumeri && scoperto;
      }
      if (c.candela === 'tolta') {
        // vola verso l'alto poi sparisce (è sul banco)
        this.obiettivi.set(g, { pos: posCandela(i).add(new THREE.Vector3(0, 0.3, 0)) });
        g.userData.nascondiArrivo = true;
      } else {
        g.visible = !this.scanCaricata || c.cavoSopra === null; // sotto il cappuccio vero la candela non si vede
        g.userData.nascondiArrivo = false;
        const alza = c.candela === 'nuova-a-mano' ? 0.018 : 0;
        if (!this.obiettivi.has(g) && g.position.lengthSq() === 0) g.position.copy(posCandela(i));
        this.obiettivi.set(g, { pos: posCandela(i).add(new THREE.Vector3(0, alza, 0)) });
      }
    });

    // cappucci e cavi
    s.cavi.forEach((cavo, i) => {
      const cap = this.vano.cappucci[i];
      const cil = s.cilindri.find((c) => c.cavoSopra === cavo.n);
      let p: THREE.Vector3;
      if (cavo.posizione === 'su-candela' && cil) {
        p = this.posCappuccio(cil.n - 1);
      } else if (cavo.posizione === 'in-mano') {
        p = this.posCappuccio(i).add(new THREE.Vector3(-0.12, 0.17, 0));
      } else {
        p = this.scanCaricata
          ? this.posCappuccio(i).add(new THREE.Vector3(-0.07, 0.03, 0.012)) // appoggiato sul coperchio
          : new THREE.Vector3(X_POZZETTI + 0.16, Y_TESTA_CANDELA + 0.02, POZZETTI_Z[i] * 0.9 - 0.02);
      }
      if (cap.position.lengthSq() === 0) cap.position.copy(p);
      this.obiettivi.set(cap, { pos: p });
    });

    // banco
    this.officina.vecchieSulBanco.forEach((c, i) => (c.visible = i < s.candeleVecchieSulBanco.length));
    this.officina.nuoveNellaScatola.forEach((c, i) => (c.visible = i < s.candeleNuoveRimaste));
  }

  private coloraCandela(g: THREE.Group, nuova: boolean) {
    if (g.userData.nuova === nuova) return;
    g.userData.nuova = nuova;
    const [ceramica, , filetto] = g.children as THREE.Mesh[];
    (ceramica.material as THREE.MeshStandardMaterial).color.setHex(nuova ? 0xf6f6f2 : 0xc9b99a);
    (filetto.material as THREE.MeshStandardMaterial).color.setHex(nuova ? 0xb8bcc0 : 0x4a4038);
  }

  private ricostruisciCavi() {
    if (!this.stato) return;
    if (this.caviScan.length) {
      // il cavo vero ruota attorno alla fascetta finché il cappuccio raggiunge la sua posizione
      const da = new THREE.Vector3(), a = new THREE.Vector3();
      this.caviScan.forEach((c, i) => {
        const cap = this.vano.cappucci[i].position;
        da.subVectors(c.riposo, c.perno.position);
        a.subVectors(cap, c.perno.position);
        const k = THREE.MathUtils.clamp(a.length() / da.length(), 0.75, 1.35);
        c.perno.quaternion.setFromUnitVectors(da.clone().normalize(), a.clone().normalize());
        c.perno.scale.setScalar(k);
        c.fondo.visible = a.distanceTo(da) > 0.004; // sotto il cavo staccato si vede il coperchio
        this.vano.etichetteCavi[i].position.copy(cap).add(new THREE.Vector3(0, 0.05, 0));
      });
      return;
    }
    this.stato.cavi.forEach((_, i) => {
      const cap = this.vano.cappucci[i];
      const fine = cap.position.clone().add(new THREE.Vector3(0, 0.08, 0));
      const inizio = USCITE_BOBINA[i].clone();
      const meta = inizio.clone().lerp(fine, 0.5).add(new THREE.Vector3(-0.03, 0.035, 0));
      const curva = new THREE.CatmullRomCurve3([inizio, meta, fine]);
      const cavo = this.vano.cavi[i];
      cavo.geometry.dispose();
      cavo.geometry = new THREE.TubeGeometry(curva, 24, 0.006, 8, false);
      this.vano.etichetteCavi[i].position.copy(fine).add(new THREE.Vector3(0, 0.035, 0));
    });
  }

  /* ------------------ ciclo ------------------ */

  private ciclo = () => {
    if (this.fermo) return;
    requestAnimationFrame(this.ciclo);
    this.fotogramma(Math.min(this.orologio.getDelta(), 0.05));
  };

  /** Per il collaudo: fa avanzare animazioni e telecamera di `secondi` senza aspettare lo schermo. */
  avanza(secondi: number) {
    for (let t = 0; t < secondi; t += 0.05) this.fotogramma(0.05);
  }

  private fotogramma(dt: number) {

    // volo della telecamera
    if (this.volo) {
      this.volo.t = Math.min(1, this.volo.t + dt * 1.4);
      const k = 1 - Math.pow(1 - this.volo.t, 3);
      this.camera.position.lerpVectors(this.volo.da, this.volo.a, k);
      this.controlli.target.lerpVectors(this.volo.tda, this.volo.ta, k);
      if (this.volo.t >= 1) this.volo = null;
    }

    // cofano
    const c = this.auto.cofano;
    c.rotation.z += (this.angoloCofano - c.rotation.z) * Math.min(1, dt * 5);
    // a cofano chiuso la scansione non serve e i suoi bordi non devono bucare la lamiera
    if (this.meshScan) {
      const socchiuso = Math.abs(c.rotation.z - this.auto.angoloChiuso) > 0.04;
      this.meshScan.visible = socchiuso;
      this.vano.gruppo.visible = socchiuso;
    }

    for (const a of this.aperture) {
      const voluto = a.aperta ? a.angoloAperto : 0;
      const r = a.perno.rotation;
      r[a.asse] += (voluto - r[a.asse]) * Math.min(1, dt * 6);
      if (Math.abs(voluto - r[a.asse]) < 0.0008) r[a.asse] = voluto;
    }

    // pezzi verso il loro obiettivo
    let caviDaRifare = false;
    for (const [o, ob] of this.obiettivi) {
      if (ob.pos) {
        const prima = o.position.clone();
        o.position.lerp(ob.pos, Math.min(1, dt * 7));
        if (o.position.distanceTo(ob.pos) < 0.002) {
          o.position.copy(ob.pos);
          if (o.userData.nascondiArrivo) o.visible = false;
        } else if (o.userData.nascondiArrivo === false || this.vano.candele.includes(o as THREE.Group)) {
          o.rotation.y += dt * 6; // la candela gira mentre si avvita o svita
        }
        if (this.vano.cappucci.includes(o as THREE.Group) && prima.distanceTo(o.position) > 0) caviDaRifare = true;
      }
    }
    if (caviDaRifare || !this.vano.cavi[0].geometry.attributes.position) this.ricostruisciCavi();

    // vicino all'auto serve precisione, lontano evita lo sfarfallio delle linee della pista
    const near = this.guida ? 0.06 : this.camera.position.distanceTo(this.veicolo.position) < 7 ? 0.02 : 0.2;
    if (this.camera.near !== near) { this.camera.near = near; this.camera.updateProjectionMatrix(); }
    if (this.guida) this.muoviGuida(dt);
    else if (this.libera) this.muoviLibera(dt);
    else this.controlli.update();
    this.compositore.render();
  }

  private ridimensiona = () => {
    const w = this.contenitore.clientWidth;
    const h = this.contenitore.clientHeight;
    this.renderer.setSize(w, h);
    this.compositore.setSize(w, h);
    this.compositore.setPixelRatio(this.renderer.getPixelRatio());
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  };

  distruggi() {
    this.fermo = true;
    this.suoni.chiudi();
    window.removeEventListener('resize', this.ridimensiona);
    window.removeEventListener('keydown', this.tastoGiu);
    window.removeEventListener('keyup', this.tastoSu);
    window.removeEventListener('blur', this.azzeraTasti);
    this.controlli.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
