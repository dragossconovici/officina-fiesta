/**
 * Suoni dell'auto. Da circa 1900 giri in su il motore usa loop a giri costanti ricavati dal file audio
 * fornito dall'utente; minimo e avviamento, assenti in quel file, restano quelli registrati sulla sua auto.
 * I file in public/suoni/motore sono per uso personale: non pubblicarli. Se mancano si usa la sintesi.
 * La sintesi del motore è un modello sorgente-filtro: gli scoppi di un 4 cilindri seguono i giri, mentre le
 * risonanze di scarico e abitacolo restano ferme in frequenza, come in una marmitta vera.
 */
export interface DatiSuono {
  giri: number;
  farfalla: number;
  velocita: number;
  slittamento: number;
  suErba: boolean;
  interna: boolean;
  difetto: boolean;
}

export type EffettoAuto = 'apri' | 'chiudi' | 'cofano' | 'marcia' | 'urto' | 'mano';

const GIRI_RIF = 3000;
const BASE_AUDIO = `${import.meta.env.BASE_URL}suoni/motore/`;
/** Giri misurati su ogni tratto della registrazione. */
const TRATTI = [
  { file: 'giri-1.wav', giri: 1197 }, // minimo a motore caldo, registrato dal vano il 24/11/2026
  ...[3250, 3800, 4300, 4700, 5100, 5500, 5850].map((giri) => ({ file: `video-${giri}.wav`, giri })),
];
const LIVELLO_TRATTI = 0.2;

function periodo(ctx: AudioContext, carico: boolean) {
  const sr = ctx.sampleRate;
  const cicli = 16; // cicli leggermente diversi: il motore non suona come un loop
  const durataCiclo = 120 / GIRI_RIF;
  const n = Math.round(cicli * durataCiclo * sr);
  const b = ctx.createBuffer(1, n, sr);
  const d = b.getChannelData(0);
  const equilibrio = [1, 0.93, 1.06, 0.97];
  let seme = carico ? 11 : 29;
  const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < cicli; c++) {
    for (let cil = 0; cil < 4; cil++) {
      const inizio = (c + cil / 4 + (caso() - 0.5) * 0.006) * durataCiclo * sr;
      const amp = equilibrio[cil] * (0.88 + caso() * 0.24) * (carico ? 1 : 0.42);
      const tau = (carico ? 0.0042 : 0.0029) * sr;
      const f1 = (carico ? 190 : 150) * (0.97 + caso() * 0.06), f2 = f1 * 2.73;
      const lung = Math.floor(tau * 7);
      for (let i = 0; i < lung; i++) {
        const t = i / sr, e = Math.exp(-i / tau);
        const onda = Math.sin(2 * Math.PI * f1 * t) + 0.42 * Math.sin(2 * Math.PI * f2 * t + 0.7) + (carico ? 0.2 : 0.1) * (Math.random() * 2 - 1) * Math.exp(-i / (tau * 0.3));
        d[Math.floor(inizio + i) % n] += amp * e * onda;
      }
    }
  }
  let max = 0;
  for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(d[i]));
  for (let i = 0; i < n; i++) d[i] /= max;
  return b;
}

/** Ticchettio di punterie e distribuzione, in fase con il motore. */
function meccanica(ctx: AudioContext) {
  const sr = ctx.sampleRate, durata = (120 / GIRI_RIF) * 8, n = Math.round(durata * sr);
  const b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
  const eventi = 8 * 16;
  for (let k = 0; k < eventi; k++) {
    const inizio = Math.floor((k / eventi) * n + Math.random() * 12);
    const a = 0.35 + Math.random() * 0.65, tau = 0.0005 * sr;
    for (let i = 0; i < tau * 6; i++) d[(inizio + i) % n] += a * Math.exp(-i / tau) * (Math.random() * 2 - 1);
  }
  return b;
}

function rumore(ctx: AudioContext, marrone: boolean) {
  const n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let u = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (marrone) { u = (u + 0.02 * w) / 1.02; d[i] = u * 3.5; } else d[i] = w;
  }
  return b;
}

function distorsione(k: number) {
  const c = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) {
    const x = (i / 1023) * 2 - 1;
    c[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return c;
}

const THREE_CLAMP = (v: number) => Math.max(0, Math.min(1, v));

export class SuoniAuto {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private nodi: AudioScheduledSourceNode[] = [];
  private fonti: AudioBufferSourceNode[] = [];
  private gCarico!: GainNode;
  private gRilascio!: GainNode;
  private gMotore!: GainNode;
  private gMeccanica!: GainNode;
  private gAspirazione!: GainNode;
  private fAspirazione!: BiquadFilterNode;
  private cabina!: BiquadFilterNode;
  private gStrada!: GainNode;
  private gVento!: GainNode;
  private gErba!: GainNode;
  private gStridio!: GainNode;
  private fStridio!: BiquadFilterNode;
  private oscStridio: OscillatorNode[] = [];
  private bianco!: AudioBuffer;
  private marrone!: AudioBuffer;
  private campioni: { giri: number; livello: number; src: AudioBufferSourceNode; g: GainNode }[] = [];
  private avvReale: AudioBuffer | null = null;
  private gReale!: GainNode;
  private fReale!: BiquadFilterNode;
  private vistaReale!: BiquadFilterNode;
  private caricamento: Promise<void> | null = null;
  private richiesta = 0;
  private accensioneFino = 0;
  private acceso = false;
  muto = false;

  /** Va chiamato durante un gesto dell'utente: il browser blocca l'audio altrimenti. */
  private prepara() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    }
    const Classe = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Classe) return null;
    const ctx = new Classe();
    this.ctx = ctx;
    this.bianco = rumore(ctx, false);
    this.marrone = rumore(ctx, true);

    const limitatore = ctx.createDynamicsCompressor();
    limitatore.threshold.value = -12;
    limitatore.ratio.value = 6;
    limitatore.attack.value = 0.004;
    limitatore.release.value = 0.14;
    this.master = ctx.createGain();
    this.master.gain.value = 0.8;
    this.master.connect(limitatore).connect(ctx.destination);

    // abitacolo: i vetri tagliano gli acuti quando si è dentro
    this.cabina = ctx.createBiquadFilter();
    this.cabina.type = 'lowpass';
    this.cabina.frequency.value = 1500;
    this.cabina.Q.value = 0.5;
    this.cabina.connect(this.master);

    this.gMotore = ctx.createGain();
    this.gMotore.gain.value = 0;
    let uscita: AudioNode = this.gMotore;
    for (const [f, q, g] of [[92, 1.4, 7], [210, 1.6, 6], [470, 2, 3.5], [1150, 1.6, -3], [2600, 1, -8]] as const) {
      const r = ctx.createBiquadFilter();
      r.type = 'peaking';
      r.frequency.value = f;
      r.Q.value = q;
      r.gain.value = g;
      uscita.connect(r);
      uscita = r;
    }
    uscita.connect(this.cabina);
    const forma = ctx.createWaveShaper();
    forma.curve = distorsione(1.6);
    forma.oversample = '2x';
    forma.connect(this.gMotore);

    const ciclo = (buf: AudioBuffer, g: GainNode, dest: AudioNode) => {
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      s.connect(g).connect(dest);
      s.start();
      this.fonti.push(s);
      this.nodi.push(s);
    };
    this.gCarico = ctx.createGain();
    this.gRilascio = ctx.createGain();
    this.gCarico.gain.value = 0;
    this.gRilascio.gain.value = 0;
    ciclo(periodo(ctx, true), this.gCarico, forma);
    ciclo(periodo(ctx, false), this.gRilascio, forma);

    const passaAlto = ctx.createBiquadFilter();
    passaAlto.type = 'highpass';
    passaAlto.frequency.value = 1800;
    passaAlto.connect(this.cabina);
    this.gMeccanica = ctx.createGain();
    this.gMeccanica.gain.value = 0;
    ciclo(meccanica(ctx), this.gMeccanica, passaAlto);

    const loop = (buf: AudioBuffer, dest: AudioNode) => {
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      s.connect(dest);
      s.start();
      this.nodi.push(s);
    };
    const filtro = (tipo: BiquadFilterType, f: number, q = 0.7) => {
      const x = ctx.createBiquadFilter();
      x.type = tipo;
      x.frequency.value = f;
      x.Q.value = q;
      return x;
    };
    const guadagno = () => {
      const g = ctx.createGain();
      g.gain.value = 0;
      return g;
    };

    this.fAspirazione = filtro('bandpass', 500, 1.5);
    this.gAspirazione = guadagno();
    loop(this.bianco, this.fAspirazione);
    this.fAspirazione.connect(this.gAspirazione).connect(this.cabina);

    const fStrada = filtro('lowpass', 260, 0.6);
    this.gStrada = guadagno();
    loop(this.marrone, fStrada);
    fStrada.connect(this.gStrada).connect(this.master);

    const fVento = filtro('bandpass', 950, 0.45);
    this.gVento = guadagno();
    loop(this.bianco, fVento);
    fVento.connect(this.gVento).connect(this.master);

    const fErba = filtro('bandpass', 130, 0.9);
    this.gErba = guadagno();
    loop(this.marrone, fErba);
    fErba.connect(this.gErba).connect(this.master);

    // stridio: due toni instabili più fruscio, filtrati stretti
    this.fStridio = filtro('bandpass', 1050, 7);
    this.gStridio = guadagno();
    this.fStridio.connect(this.gStridio).connect(this.master);
    const miscela = ctx.createGain();
    miscela.gain.value = 0.17;
    miscela.connect(this.fStridio);
    for (const f of [960, 1127]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.connect(miscela);
      o.start();
      this.oscStridio.push(o);
      this.nodi.push(o);
    }
    const fruscio = ctx.createGain();
    fruscio.gain.value = 0.6;
    loop(this.bianco, fruscio);
    fruscio.connect(this.fStridio);

    // motore vero: filtro che si chiude in rilascio e leggera apertura per la visuale esterna
    this.gReale = guadagno();
    this.fReale = filtro('lowpass', 2500, 0.5);
    this.vistaReale = ctx.createBiquadFilter();
    this.vistaReale.type = 'highshelf';
    this.vistaReale.frequency.value = 900;
    this.vistaReale.gain.value = 0;
    this.fReale.connect(this.vistaReale).connect(this.gReale).connect(this.master);

    this.caricamento = this.caricaRegistrazione(ctx);
    return ctx;
  }

  private async caricaRegistrazione(ctx: AudioContext) {
    const leggi = async (nome: string) => {
      const r = await fetch(BASE_AUDIO + nome);
      if (!r.ok || !(r.headers.get('content-type') ?? '').includes('audio')) throw new Error(nome);
      return ctx.decodeAudioData(await r.arrayBuffer());
    };
    try {
      const [avvio, ...tratti] = await Promise.all([leggi('avviamento.wav'), ...TRATTI.map((x) => leggi(x.file))]);
      if (this.ctx !== ctx) return;
      this.avvReale = avvio;
      this.campioni = tratti.map((buffer, i) => {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const g = ctx.createGain();
        g.gain.value = 0;
        src.connect(g).connect(this.fReale);
        src.start(0, Math.random() * buffer.duration);
        this.nodi.push(src);
        const dati = buffer.getChannelData(0);
        // il volume si misura sotto i 1500 Hz, la parte che passa dal filtro del motore:
        // così una registrazione ricca di acuti (dal vano) non risulta più bassa delle altre
        const a = 1 - Math.exp((-2 * Math.PI * 1500) / buffer.sampleRate);
        let energia = 0, basso = 0;
        for (let k = 0; k < dati.length; k++) { basso += a * (dati[k] - basso); energia += basso * basso; }
        const livello = LIVELLO_TRATTI / Math.max(0.01, Math.sqrt(energia / dati.length));
        return { giri: TRATTI[i].giri, livello, src, g };
      });
    } catch {
      this.avvReale = null; // restano i suoni sintetizzati
    }
  }

  /** Motorino d'avviamento, poi il motore prende. */
  accendi(durata = 0.95) {
    const ctx = this.prepara();
    if (!ctx) return;
    const id = ++this.richiesta;
    void (this.caricamento ?? Promise.resolve()).then(() => {
      if (id === this.richiesta && this.ctx === ctx) this.accendiOra(ctx, durata);
    });
  }

  private accendiOra(ctx: AudioContext, durata: number) {
    const t = ctx.currentTime;
    if (this.avvReale && this.campioni.length) {
      const s = ctx.createBufferSource();
      s.buffer = this.avvReale;
      const g = ctx.createGain();
      g.gain.value = 1.15;
      s.connect(g).connect(this.master);
      s.start(t);
      this.accensioneFino = t + durata;
      this.acceso = true;
      this.gMotore.gain.cancelScheduledValues(t);
      this.gMotore.gain.setValueAtTime(0, t);
      this.gReale.gain.cancelScheduledValues(t);
      this.gReale.gain.setValueAtTime(0, t);
      this.gReale.gain.setValueAtTime(0, t + durata - 0.08);
      this.gReale.gain.linearRampToValueAtTime(1, t + durata + 0.12);
      return;
    }
    const n = Math.round(ctx.sampleRate * (durata + 0.12));
    const b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const s = i / ctx.sampleRate;
      const compressione = 0.55 + 0.45 * Math.abs(Math.sin(Math.PI * 8.2 * s)) ** 3;
      const elettrico = 0.34 * Math.sin(2 * Math.PI * (168 + 24 * Math.min(1, s * 3)) * s) + 0.2 * Math.sin(2 * Math.PI * 502 * s);
      const inviluppo = Math.min(1, s * 18) * Math.min(1, (durata + 0.12 - s) * 12);
      d[i] = inviluppo * compressione * (elettrico + 0.18 * (Math.random() * 2 - 1));
    }
    const fonte = ctx.createBufferSource();
    fonte.buffer = b;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1500;
    const g = ctx.createGain();
    g.gain.value = 0.42;
    fonte.connect(f).connect(g).connect(this.master);
    fonte.start(t);
    this.accensioneFino = t + durata;
    this.acceso = true;
    this.gMotore.gain.cancelScheduledValues(t);
    this.gMotore.gain.setValueAtTime(0, t);
    this.gMotore.gain.setValueAtTime(0, t + durata - 0.06);
    this.gMotore.gain.linearRampToValueAtTime(0.62, t + durata + 0.14);
  }

  spegni() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.richiesta++;
    this.acceso = false;
    this.gMotore.gain.cancelScheduledValues(t);
    this.gMotore.gain.setTargetAtTime(0, t, 0.11);
    this.gReale.gain.cancelScheduledValues(t);
    this.gReale.gain.setTargetAtTime(0, t, 0.11);
    for (const c of this.campioni) c.src.playbackRate.setTargetAtTime(0.35, t, 0.16);
    for (const g of [this.gMeccanica, this.gAspirazione, this.gStrada, this.gVento, this.gErba, this.gStridio]) g.gain.setTargetAtTime(0, t, 0.09);
    for (const s of this.fonti) s.playbackRate.setTargetAtTime(0.14, t, 0.16);
  }

  aggiorna(d: DatiSuono) {
    const ctx = this.ctx;
    if (!ctx || !this.acceso) return;
    const t = ctx.currentTime;
    const rata = Math.max(0.2, d.giri / GIRI_RIF);
    for (const s of this.fonti) s.playbackRate.setTargetAtTime(rata, t, 0.018);

    const g = d.giri / 6500;
    // i colpi mancati si sentono come vuoti nello scarico
    const vuoto = d.difetto && d.farfalla > 0.2 && Math.random() < 0.16 ? 0.25 : 1;
    this.gCarico.gain.setTargetAtTime((0.1 + 0.9 * d.farfalla) * (0.42 + 0.6 * g) * vuoto, t, 0.022);
    this.gRilascio.gain.setTargetAtTime((1 - d.farfalla) * (0.3 + 0.2 * g), t, 0.03); // in rilascio il motore è più quieto
    this.gMeccanica.gain.setTargetAtTime(0.018 + 0.05 * g, t, 0.05);
    this.fAspirazione.frequency.setTargetAtTime(340 + d.giri * 0.26, t, 0.04);
    this.gAspirazione.gain.setTargetAtTime(d.farfalla * (0.02 + 0.14 * g * g), t, 0.04);
    this.cabina.frequency.setTargetAtTime(d.interna ? 1450 : 5200, t, 0.08);

    if (this.campioni.length) {
      // tra un tratto registrato e l'altro si passa in dissolvenza, ognuno accordato sui giri attuali
      // al minimo si riproduce la registrazione alla sua velocità, senza rallentarla
      const giri = d.giri < 1400 ? 1197 + (Math.max(820, d.giri) - 820) * (203 / 580) : d.giri;
      const c = this.campioni;
      let a = 0;
      while (a < c.length - 2 && giri > c[a + 1].giri) a++;
      // il primo passaggio va dal minimo al primo loop in un intervallo stretto, per non stirare troppo i due suoni
      const k = a === 0 ? THREE_CLAMP((giri - 1300) / 600) : THREE_CLAMP(Math.log(giri / c[a].giri) / Math.log(c[a + 1].giri / c[a].giri));
      c.forEach((x, i) => {
        const peso = i === a ? Math.cos((k * Math.PI) / 2) : i === a + 1 ? Math.sin((k * Math.PI) / 2) : 0;
        x.g.gain.setTargetAtTime(peso * x.livello, t, 0.025);
        x.src.playbackRate.setTargetAtTime(i === 0 ? Math.min(1.55, giri / x.giri) : giri / x.giri, t, 0.018);
      });
      const corpo = 0.5 + 0.5 * THREE_CLAMP((giri - 1200) / 1800);
      if (t >= this.accensioneFino + 0.14) this.gReale.gain.setTargetAtTime((0.62 + 0.5 * d.farfalla) * corpo * vuoto, t, 0.03);
      this.fReale.frequency.setTargetAtTime(1500 + 5200 * d.farfalla, t, 0.04);
      this.vistaReale.gain.setTargetAtTime(d.interna ? -6 : 0, t, 0.08);
      this.gMotore.gain.setTargetAtTime(0, t, 0.02);
      this.gMeccanica.gain.setTargetAtTime(0, t, 0.05);
      this.gAspirazione.gain.setTargetAtTime(0, t, 0.04);
    }

    const kmh = d.velocita * 3.6;
    const interno = d.interna ? 0.7 : 1;
    this.gStrada.gain.setTargetAtTime(Math.min(0.32, kmh * 0.0032) * interno * (d.suErba ? 0.4 : 1), t, 0.12);
    this.gVento.gain.setTargetAtTime(Math.min(0.2, (kmh / 170) ** 2 * 0.2) * interno, t, 0.12);
    this.gErba.gain.setTargetAtTime(d.suErba ? Math.min(0.55, d.velocita * 0.05) : 0, t, 0.06);
    const stridio = d.suErba || d.velocita < 2 ? 0 : Math.max(0, d.slittamento - 0.12) * 0.32 * interno;
    this.gStridio.gain.setTargetAtTime(stridio, t, 0.05);
    this.fStridio.frequency.setTargetAtTime(880 + d.slittamento * 420 + Math.sin(t * 19) * 26, t, 0.05);
  }

  effetto(tipo: EffettoAuto) {
    const ctx = this.prepara();
    if (!ctx) return;
    const t = ctx.currentTime;
    const colpo = (f: number, dur: number, vol: number, ritardo = 0, tipoF: BiquadFilterType = 'lowpass') => {
      const s = ctx.createBufferSource();
      s.buffer = this.bianco;
      const x = ctx.createBiquadFilter();
      x.type = tipoF;
      x.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t + ritardo);
      g.gain.exponentialRampToValueAtTime(0.0008, t + ritardo + dur);
      s.connect(x).connect(g).connect(this.master);
      s.start(t + ritardo, Math.random() * 2, dur + 0.02);
    };
    const tonfo = (f: number, dur: number, vol: number, ritardo = 0) => {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(f, t + ritardo);
      o.frequency.exponentialRampToValueAtTime(f * 0.45, t + ritardo + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t + ritardo);
      g.gain.exponentialRampToValueAtTime(0.0008, t + ritardo + dur);
      o.connect(g).connect(this.master);
      o.start(t + ritardo);
      o.stop(t + ritardo + dur + 0.02);
    };
    if (tipo === 'apri') {
      colpo(2600, 0.035, 0.32, 0, 'highpass');
      colpo(620, 0.11, 0.3, 0.035);
      tonfo(120, 0.09, 0.22, 0.04);
    } else if (tipo === 'chiudi') {
      colpo(900, 0.05, 0.5);
      tonfo(92, 0.2, 0.75);
      colpo(2800, 0.03, 0.16, 0.05, 'highpass');
    } else if (tipo === 'cofano') {
      tonfo(70, 0.26, 0.7);
      colpo(520, 0.16, 0.42);
    } else if (tipo === 'marcia') {
      colpo(1700, 0.028, 0.14, 0, 'bandpass');
      tonfo(170, 0.05, 0.1, 0.012);
    } else if (tipo === 'urto') {
      tonfo(58, 0.42, 0.95);
      colpo(1300, 0.32, 0.72);
      colpo(3600, 0.13, 0.2, 0.02, 'highpass');
    } else if (tipo === 'mano') {
      for (let i = 0; i < 5; i++) colpo(3000, 0.018, 0.09, i * 0.034, 'bandpass');
    }
  }

  alternaMuto() {
    this.muto = !this.muto;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muto ? 0 : 0.8, this.ctx.currentTime, 0.03);
  }

  chiudi() {
    for (const n of this.nodi) { try { n.stop(); } catch { /* già fermo */ } }
    void this.ctx?.close();
    this.ctx = null;
  }
}
