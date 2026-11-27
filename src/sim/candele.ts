/**
 * Logica del simulatore: sostituzione delle candele sulla Fiesta.
 * Puro TypeScript, senza 3D: la scena legge questo stato e manda azioni.
 * Ogni azione = (attrezzo in mano, pezzo cliccato). Le regole decidono cosa succede,
 * scrivono nel diario e registrano gli errori.
 */

export type Attrezzo =
  | 'mani'
  | 'bussola-candele'
  | 'chiave-dinamometrica'
  | 'aria-compressa'
  | 'spessimetro-candele'
  | 'tubetto-gomma'
  | 'chiave-a-pappagallo'
  | 'martello'
  | 'cacciavite';

export const ATTREZZI: { id: Attrezzo; nome: string; tasto: string }[] = [
  { id: 'mani', nome: 'Mani', tasto: '1' },
  { id: 'bussola-candele', nome: 'Bussola candele + prolunga + cricchetto', tasto: '2' },
  { id: 'chiave-dinamometrica', nome: 'Chiave dinamometrica', tasto: '3' },
  { id: 'aria-compressa', nome: 'Aria compressa', tasto: '4' },
  { id: 'spessimetro-candele', nome: 'Spessimetro per candele', tasto: '5' },
  { id: 'tubetto-gomma', nome: 'Tubetto di gomma', tasto: '6' },
  { id: 'chiave-a-pappagallo', nome: 'Pinza a pappagallo', tasto: '7' },
  { id: 'martello', nome: 'Martello', tasto: '8' },
  { id: 'cacciavite', nome: 'Cacciavite', tasto: '9' },
];

export type StatoCandela = 'vecchia' | 'tolta' | 'nuova-a-mano' | 'nuova-serrata';

export interface Cilindro {
  n: number; // 1..4
  candela: StatoCandela;
  pozzettoPulito: boolean;
  sporcoCaduto: boolean;
  filettoRovinato: boolean;
  coppia: number | null;
  /** quale cavo è infilato su questa candela (numero del cavo), null se nessuno */
  cavoSopra: number | null;
}

export interface Cavo {
  n: number; // numero stampato sulla bobina
  posizione: 'su-candela' | 'appoggiato' | 'in-mano';
}

export interface Errore {
  id: string;
  testo: string;
  penalita: number;
}

export interface Voce {
  t: number;
  tipo: 'info' | 'ok' | 'attenzione' | 'errore';
  testo: string;
}

export interface StatoSim {
  chiaveNelQuadro: boolean;
  motoreCaldo: boolean;
  cofanoAperto: boolean;
  attrezzo: Attrezzo;
  cilindri: Cilindro[];
  cavi: Cavo[];
  candeleNuoveControllate: boolean;
  candeleNuoveRimaste: number;
  candeleVecchieSulBanco: number[];
  /** richiesta di interfaccia in attesa (es. scegliere la coppia) */
  richiesta: null | { tipo: 'coppia'; cilindro: number } | { tipo: 'ispezione' } | { tipo: 'distanza' };
  diario: Voce[];
  errori: Errore[];
  avviato: null | { esito: 'perfetto' | 'problemi'; descrizione: string[] };
  passo: number;
}

export const COPPIA_CANDELE = 15; // Nm: vedi dato "coppia-candele" (confermato da più fonti)

export function statoIniziale(): StatoSim {
  return {
    chiaveNelQuadro: true,
    motoreCaldo: true,
    cofanoAperto: false,
    attrezzo: 'mani',
    cilindri: [1, 2, 3, 4].map((n) => ({
      n, candela: 'vecchia', pozzettoPulito: false, sporcoCaduto: false, filettoRovinato: false, coppia: null, cavoSopra: n,
    })),
    cavi: [1, 2, 3, 4].map((n) => ({ n, posizione: 'su-candela' })),
    candeleNuoveControllate: false,
    candeleNuoveRimaste: 4,
    candeleVecchieSulBanco: [],
    richiesta: null,
    diario: [{ t: 0, tipo: 'info', testo: "La tua Fiesta è in officina: l'hai appena parcheggiata, il motore è caldo e la chiave è ancora nel quadro. Obiettivo: sostituire le quattro candele." }],
    errori: [],
    avviato: null,
    passo: 1,
  };
}

/** Pezzi cliccabili nella scena. */
export type Pezzo =
  | { tipo: 'cofano' }
  | { tipo: 'cavo'; n: number }
  | { tipo: 'candela'; cilindro: number }
  | { tipo: 'bobina' }
  | { tipo: 'batteria' }
  | { tipo: 'scatola-filtro' }
  | { tipo: 'vaschetta' }
  | { tipo: 'tappo-olio' }
  | { tipo: 'candele-nuove' }
  | { tipo: 'candele-vecchie' }
  | { tipo: 'carrozzeria' }
  | { tipo: 'ruota' }
  | { tipo: 'componente'; id: string };

export type Azione =
  | { tipo: 'attrezzo'; attrezzo: Attrezzo }
  | { tipo: 'clic'; pezzo: Pezzo }
  | { tipo: 'chiave' }
  | { tipo: 'aspetta' }
  | { tipo: 'coppia'; cilindro: number; nm: number }
  | { tipo: 'distanza'; scelta: 'lascia' | 'regola' }
  | { tipo: 'chiudi-richiesta' }
  | { tipo: 'avvia' };

const nomePezzo: Record<Pezzo['tipo'], string> = {
  cofano: 'il cofano', cavo: 'il cavo candela', candela: 'la candela', bobina: 'la bobina', batteria: 'la batteria',
  'scatola-filtro': 'la scatola del filtro aria', vaschetta: 'la vaschetta del liquido', 'tappo-olio': "il tappo dell'olio",
  'candele-nuove': 'la scatola delle candele nuove', 'candele-vecchie': 'le candele vecchie', carrozzeria: 'la carrozzeria', ruota: 'la ruota', componente: 'questo componente',
};

/** Che cosa dice il diario quando si clicca un componente del vano che non serve per questo lavoro. */
const SCHEDE_COMPONENTI: Record<string, { tipo: Voce['tipo']; testo: string }> = {
  iniettori: { tipo: 'info', testo: 'Gli iniettori benzina, sul lato del collettore: hanno un connettore a due fili. Non confonderli con i cappucci delle candele, che stanno sul lato del parabrezza.' },
  'coperchio-punterie': { tipo: 'info', testo: 'Il coperchio punterie: chiude la testata. I pozzetti delle candele sono ricavati qui, e per cambiarle non si smonta.' },
  alternatore: { tipo: 'info', testo: "L'alternatore ricarica la batteria a motore acceso. Per le candele non si tocca." },
  'collettore-aspirazione': { tipo: 'info', testo: "Il collettore di aspirazione porta l'aria ai quattro cilindri. Per le candele non si smonta." },
  'manicotto-aria': { tipo: 'info', testo: "Il manicotto porta l'aria dalla scatola del filtro al corpo farfallato. Una crepa qui fa entrare aria non misurata." },
  'centralina-motore': { tipo: 'info', testo: 'Sotto questo carter di plastica c\'è la centralina motore. Per le candele non si apre.' },
  'serbatoio-freni': { tipo: 'info', testo: 'Il serbatoio del liquido freni e frizione: il livello deve stare tra MIN e MAX. Per le candele non si apre.' },
  'tappo-lavavetri': { tipo: 'info', testo: 'Il tappo blu del lavavetri: qui va solo il liquido per i vetri, mai nel circuito di raffreddamento.' },
  'centralina-batteria': { tipo: 'attenzione', testo: 'Sul polo positivo della batteria ci sono il coprimorsetto rosso e i fusibili di potenza. Non appoggiarci attrezzi di metallo: rischi un cortocircuito.' },
  'filtro-gpl': { tipo: 'attenzione', testo: "Il filtro dell'impianto GPL: è parte del circuito del gas. La sostituzione spetta a un installatore autorizzato." },
  paracalore: { tipo: 'attenzione', testo: 'Il paracalore copre il collettore di scarico, la parte più calda del vano: a motore caldo non toccarlo.' },
  'corpo-farfallato': { tipo: 'info', testo: "Il corpo farfallato regola quanta aria entra nel motore. È comandato elettricamente: la farfalla non va spostata a mano." },
  'fascetta-cavi': { tipo: 'info', testo: 'Questa fascetta tiene in ordine i quattro cavi candela: quando rimonti, i cavi devono restare nel loro percorso.' },
  'manicotto-liquido': { tipo: 'attenzione', testo: 'Un manicotto del liquido di raffreddamento: a motore caldo scotta ed è in pressione. Controlla che non abbia crepe o gonfiori.' },
  'serratura-cofano': { tipo: 'info', testo: 'La serratura del cofano, con il gancio di sicurezza giallo: tienila pulita e controlla che il cofano si chiuda bene.' },
  'traversa-anteriore': { tipo: 'info', testo: 'La traversa anteriore sta sopra il radiatore. L\'adesivo avvisa che la ventola può partire da sola, anche a motore spento.' },
  'riduttore-gpl': { tipo: 'attenzione', testo: "Il riduttore dell'impianto GPL: non si smonta e non si regola da soli. Qualsiasi lavoro sul circuito del gas spetta a un installatore autorizzato." },
};

function clona(s: StatoSim): StatoSim {
  return structuredClone(s);
}

function scrivi(s: StatoSim, tipo: Voce['tipo'], testo: string) {
  s.diario.push({ t: s.diario.length, tipo, testo });
}

function errore(s: StatoSim, id: string, testo: string, penalita: number, ripetibile = false) {
  if (!ripetibile && s.errori.some((e) => e.id === id)) {
    scrivi(s, 'errore', testo);
    return;
  }
  s.errori.push({ id: ripetibile ? `${id}-${s.errori.length}` : id, testo, penalita });
  scrivi(s, 'errore', testo);
}

function controllaSicurezza(s: StatoSim): boolean {
  if (s.chiaveNelQuadro) {
    errore(s, 'chiave', 'Hai lavorato sui cavi con la chiave nel quadro: con l\'accensione inserita la bobina può dare scariche. Togli la chiave prima di toccare l\'accensione.', 10);
  }
  return true;
}

export function riduci(stato: StatoSim, a: Azione): StatoSim {
  const s = clona(stato);
  if (s.avviato && a.tipo !== 'attrezzo') return s;

  switch (a.tipo) {
    case 'attrezzo':
      s.attrezzo = a.attrezzo;
      return s;
    case 'chiave':
      s.chiaveNelQuadro = !s.chiaveNelQuadro;
      scrivi(s, 'info', s.chiaveNelQuadro ? 'Hai rimesso la chiave nel quadro.' : 'Hai tolto la chiave dal quadro.');
      return s;
    case 'aspetta':
      if (s.motoreCaldo) {
        s.motoreCaldo = false;
        scrivi(s, 'ok', 'Hai aspettato un paio d\'ore: il motore ora è freddo e la testata in alluminio non è più dilatata.');
      }
      return s;
    case 'chiudi-richiesta':
      s.richiesta = null;
      return s;
    case 'distanza':
      s.candeleNuoveControllate = true;
      s.richiesta = null;
      scrivi(s, 'ok', a.scelta === 'lascia'
        ? 'Hai misurato le candele nuove: sono pre-regolate a 1,3 mm, il valore del manuale RTA, e le lasci così. (Con il GPL le fonti non concordano: 1,0 / 1,2 / 1,3 mm.)'
        : 'Hai misurato e regolato le candele nuove a 1,2 mm, il valore più citato oggi sui forum. (Il valore giusto è in conflitto tra le fonti.)');
      return s;
    case 'coppia': {
      const c = s.cilindri.find((x) => x.n === a.cilindro)!;
      s.richiesta = null;
      c.coppia = a.nm;
      c.candela = 'nuova-serrata';
      if (a.nm > COPPIA_CANDELE + 3) {
        c.filettoRovinato = true;
        errore(s, `coppia-alta-${c.n}`, `Cilindro ${c.n}: hai stretto a ${a.nm} Nm, ben oltre i ${COPPIA_CANDELE} Nm. Nella testata in alluminio il filetto si è strappato.`, 30);
      } else if (a.nm < COPPIA_CANDELE - 3) {
        errore(s, `coppia-bassa-${c.n}`, `Cilindro ${c.n}: ${a.nm} Nm sono troppo pochi rispetto ai ${COPPIA_CANDELE} Nm: la candela può allentarsi e perdere compressione.`, 15);
      } else {
        scrivi(s, 'ok', `Cilindro ${c.n}: candela serrata a ${a.nm} Nm. La chiave dinamometrica ha fatto clic.`);
      }
      return s;
    }
    case 'avvia':
      return avvia(s);
    case 'clic':
      return clic(s, a.pezzo);
  }
}

function attrezzoSbagliato(s: StatoSim, pezzo: Pezzo, perche: string) {
  errore(s, `attrezzo-${s.attrezzo}-${pezzo.tipo}`, `${perche}`, 5);
}

function clic(s: StatoSim, p: Pezzo): StatoSim {
  const t = s.attrezzo;

  // attrezzi che non servono a niente qui
  if (t === 'martello') {
    attrezzoSbagliato(s, p, `Il martello su ${nomePezzo[p.tipo]}? In un vano motore pieno di plastica, ceramica e alluminio non serve: rischi solo di rompere qualcosa.`);
    return s;
  }
  if (t === 'chiave-a-pappagallo' && (p.tipo === 'candela' || p.tipo === 'cavo')) {
    attrezzoSbagliato(s, p, 'La pinza a pappagallo stringe e schiaccia: su un cavo rovina il cappuccio, su una candela non arriva in fondo al pozzetto e rompe la ceramica.');
    return s;
  }

  switch (p.tipo) {
    case 'cofano':
      if (t !== 'mani') { scrivi(s, 'attenzione', 'Il cofano si apre a mano: leva di sblocco in abitacolo e gancio di sicurezza davanti.'); return s; }
      s.cofanoAperto = !s.cofanoAperto;
      scrivi(s, 'info', s.cofanoAperto ? 'Hai aperto il cofano e messo l\'asta di sostegno.' : 'Hai chiuso il cofano.');
      return s;

    case 'cavo': {
      const cavo = s.cavi.find((x) => x.n === p.n)!;
      if (!s.cofanoAperto) return s;
      if (t !== 'mani') { scrivi(s, 'attenzione', 'I cavi si staccano a mano, tirando dal cappuccio e non dal filo.'); return s; }
      if (cavo.posizione === 'su-candela') {
        controllaSicurezza(s);
        const altroStaccato = s.cavi.some((x) => x.n !== cavo.n && x.posizione !== 'su-candela');
        if (altroStaccato) errore(s, 'piu-cavi', 'Hai staccato più di un cavo alla volta: così è facile rimetterli sui cilindri sbagliati. Meglio un cilindro alla volta.', 5);
        const cil = s.cilindri.find((c) => c.cavoSopra === cavo.n)!;
        cil.cavoSopra = null;
        cavo.posizione = 'appoggiato';
        scrivi(s, 'info', `Hai staccato il cavo n° ${cavo.n} tirando dal cappuccio. Sotto c'è il pozzetto della candela del cilindro ${cil.n}.`);
        if (s.passo < 2) s.passo = 2;
      } else if (cavo.posizione === 'appoggiato') {
        s.cavi.forEach((x) => { if (x.posizione === 'in-mano') x.posizione = 'appoggiato'; });
        cavo.posizione = 'in-mano';
        scrivi(s, 'info', `Hai in mano il cavo n° ${cavo.n}: clicca la candela su cui infilarlo.`);
      } else {
        cavo.posizione = 'appoggiato';
        scrivi(s, 'info', `Hai appoggiato il cavo n° ${cavo.n}.`);
      }
      return s;
    }

    case 'candela': {
      if (!s.cofanoAperto) return s;
      const c = s.cilindri.find((x) => x.n === p.cilindro)!;
      const inMano = s.cavi.find((x) => x.posizione === 'in-mano');

      // infilare un cavo
      if (t === 'mani' && inMano) {
        if (c.cavoSopra !== null) { scrivi(s, 'attenzione', `Sul cilindro ${c.n} c'è già un cavo.`); return s; }
        if (c.candela !== 'nuova-serrata' && c.candela !== 'vecchia') { scrivi(s, 'attenzione', `Prima rimonta e serra la candela del cilindro ${c.n}.`); return s; }
        c.cavoSopra = inMano.n;
        inMano.posizione = 'su-candela';
        if (inMano.n !== c.n) scrivi(s, 'attenzione', `Hai infilato il cavo n° ${inMano.n} sulla candela del cilindro ${c.n}.`);
        else scrivi(s, 'ok', `Cavo n° ${inMano.n} rimesso sul cilindro ${c.n}, fino allo scatto.`);
        return s;
      }
      if (c.cavoSopra !== null) {
        scrivi(s, 'attenzione', `Sulla candela del cilindro ${c.n} c'è ancora il cavo: staccalo prima, a mano.`);
        return s;
      }

      if (t === 'aria-compressa') {
        if (c.candela === 'vecchia') {
          c.pozzettoPulito = true;
          scrivi(s, 'ok', `Hai soffiato via sabbia e foglie dal pozzetto del cilindro ${c.n}.`);
          if (s.passo < 3) s.passo = 3;
        } else scrivi(s, 'info', 'Il pozzetto è già aperto: soffiare adesso spingerebbe lo sporco dentro il cilindro.');
        return s;
      }

      if (t === 'bussola-candele') {
        if (c.candela === 'vecchia') {
          if (s.motoreCaldo) errore(s, 'caldo', `Cilindro ${c.n}: hai svitato la candela a motore caldo. La testata in alluminio dilatata rischia di rovinare il filetto (e ti scotti).`, 15);
          if (!c.pozzettoPulito) {
            c.sporcoCaduto = true;
            errore(s, `sporco-${c.n}`, `Cilindro ${c.n}: non avevi pulito il pozzetto e un po' di sabbia è caduta nel cilindro.`, 20);
          }
          c.candela = 'tolta';
          s.candeleVecchieSulBanco.push(c.n);
          scrivi(s, 'info', `Hai svitato la candela del cilindro ${c.n} (senso antiorario) e l'hai appoggiata sul banco.`);
          if (s.passo < 4) s.passo = 4;
        } else if (c.candela === 'tolta') {
          if (s.candeleNuoveRimaste <= 0) { scrivi(s, 'attenzione', 'Non hai più candele nuove.'); return s; }
          s.candeleNuoveRimaste--;
          c.candela = 'nuova-a-mano';
          c.filettoRovinato = true;
          errore(s, `storta-${c.n}`, `Cilindro ${c.n}: hai avviato la candela nuova direttamente con il cricchetto ed è entrata storta, rovinando il filetto. Le prime spire vanno sempre fatte a mano, con il tubetto di gomma.`, 30);
        } else if (c.candela === 'nuova-a-mano') {
          scrivi(s, 'attenzione', 'Con il cricchetto non sai quanto stringi: per il serraggio finale usa la chiave dinamometrica.');
        }
        return s;
      }

      if (t === 'tubetto-gomma') {
        if (c.candela === 'tolta') {
          if (s.candeleNuoveRimaste <= 0) { scrivi(s, 'attenzione', 'Non hai più candele nuove.'); return s; }
          if (!s.candeleNuoveControllate) errore(s, 'distanza', 'Hai montato una candela nuova senza controllare la distanza tra gli elettrodi.', 5);
          s.candeleNuoveRimaste--;
          c.candela = 'nuova-a-mano';
          scrivi(s, 'ok', `Cilindro ${c.n}: candela nuova avvitata a mano con il tubetto di gomma, entra liscia.`);
          if (s.passo < 5) s.passo = 5;
        } else scrivi(s, 'info', 'Il tubetto serve ad avviare a mano una candela nuova in un pozzetto vuoto.');
        return s;
      }

      if (t === 'chiave-dinamometrica') {
        if (c.candela === 'nuova-a-mano') s.richiesta = { tipo: 'coppia', cilindro: c.n };
        else if (c.candela === 'nuova-serrata') scrivi(s, 'info', 'Questa candela è già serrata: ripassarla rischia di stringerla troppo.');
        else scrivi(s, 'info', 'La dinamometrica serve per il serraggio finale di una candela nuova.');
        return s;
      }

      if (t === 'spessimetro-candele') { scrivi(s, 'info', 'La distanza degli elettrodi si misura sulle candele nuove, prima di montarle (sul banco).'); return s; }
      if (t === 'mani') {
        if (c.candela === 'vecchia') scrivi(s, 'info', 'La candela è in fondo al pozzetto: a mano non si svita. Serve la bussola per candele.');
        else if (c.candela === 'tolta') scrivi(s, 'info', `Il pozzetto del cilindro ${c.n} è vuoto. Avvia la candela nuova a mano con il tubetto di gomma.`);
        else scrivi(s, 'info', `Candela del cilindro ${c.n}: ${c.candela === 'nuova-a-mano' ? 'avvitata a mano, da serrare' : `serrata${c.coppia ? ` a ${c.coppia} Nm` : ''}`}.`);
        return s;
      }
      scrivi(s, 'attenzione', 'Questo attrezzo non serve sulle candele.');
      return s;
    }

    case 'candele-nuove':
      if (t === 'spessimetro-candele') s.richiesta = { tipo: 'distanza' };
      else scrivi(s, 'info', `Sul banco: ${s.candeleNuoveRimaste} candele nuove (controlla che la sigla sia uguale a quella vecchia). Prima di montarle misura la distanza tra gli elettrodi con lo spessimetro.`);
      return s;

    case 'candele-vecchie':
      if (s.candeleVecchieSulBanco.length) s.richiesta = { tipo: 'ispezione' };
      else scrivi(s, 'info', 'Il banco è vuoto.');
      return s;

    case 'batteria':
      scrivi(s, 'info', 'La batteria. Per cambiare le candele non serve scollegarla, basta togliere la chiave dal quadro.');
      return s;
    case 'bobina':
      scrivi(s, 'info', 'La bobina: i numeri stampati vicino alle uscite dicono a quale cilindro va ogni cavo.');
      return s;
    case 'scatola-filtro':
      scrivi(s, 'info', 'La scatola del filtro aria: non serve toccarla per le candele.');
      return s;
    case 'vaschetta':
      scrivi(s, 'info', s.motoreCaldo ? 'La vaschetta del liquido: a motore caldo non aprire mai il tappo.' : 'La vaschetta del liquido di raffreddamento: livello tra MIN e MAX.');
      return s;
    case 'componente': {
      const scheda = SCHEDE_COMPONENTI[p.id];
      if (scheda) scrivi(s, scheda.tipo, scheda.testo);
      return s;
    }
    case 'tappo-olio':
      scrivi(s, 'info', "Il tappo dell'olio: non c'entra con le candele.");
      return s;
    default:
      return s;
  }
}

function avvia(s: StatoSim): StatoSim {
  const pronte = s.cilindri.every((c) => c.candela === 'nuova-serrata' && c.cavoSopra !== null);
  if (!pronte) {
    scrivi(s, 'attenzione', 'Non puoi avviare: ogni cilindro deve avere la candela nuova serrata e il suo cavo infilato.');
    return s;
  }
  if (s.chiaveNelQuadro === false) s.chiaveNelQuadro = true;
  const problemi: string[] = [];
  const scambiati = s.cilindri.filter((c) => c.cavoSopra !== c.n);
  if (scambiati.length) {
    problemi.push(`Il motore gira malissimo e scoppietta: i cavi dei cilindri ${scambiati.map((c) => c.n).join(' e ')} sono scambiati e la scintilla arriva nel momento sbagliato.`);
    errore(s, 'cavi-scambiati', 'Cavi candela scambiati tra i cilindri.', 25);
  }
  for (const c of s.cilindri) {
    if (c.filettoRovinato) problemi.push(`Cilindro ${c.n}: si sente un soffio dalla candela, il filetto rovinato non tiene la compressione. Riparazione costosa (inserto filettato).`);
    if (c.sporcoCaduto) problemi.push(`Cilindro ${c.n}: un ticchettio metallico nei primi secondi: la sabbia caduta rischia di rigare il cilindro.`);
    if (c.coppia !== null && c.coppia < COPPIA_CANDELE - 3) problemi.push(`Cilindro ${c.n}: la candela poco stretta potrebbe allentarsi con le vibrazioni.`);
  }
  if (!s.cofanoAperto) { /* ok */ } else scrivi(s, 'info', 'Avvii con il cofano aperto per ascoltare il motore.');
  s.avviato = problemi.length
    ? { esito: 'problemi', descrizione: problemi }
    : { esito: 'perfetto', descrizione: ['Il motore parte e gira al minimo regolare, prima a benzina e poi dopo il passaggio a gas. Lavoro fatto bene.'] };
  scrivi(s, problemi.length ? 'errore' : 'ok', problemi.length ? 'Avviamento con problemi.' : 'Avviamento perfetto.');
  return s;
}

export function punteggio(s: StatoSim) {
  const pen = s.errori.reduce((t, e) => t + e.penalita, 0);
  return Math.max(0, 100 - pen);
}

/** Suggerimento del prossimo passo (aiuto attivabile). */
export function suggerimento(s: StatoSim): string {
  if (s.avviato) return 'Lavoro terminato: guarda il risultato.';
  if (s.motoreCaldo) return 'Il motore è caldo: aspetta che si raffreddi prima di toccare le candele.';
  if (s.chiaveNelQuadro) return 'Togli la chiave dal quadro.';
  if (!s.cofanoAperto) return 'Apri il cofano (con le mani).';
  if (!s.candeleNuoveControllate) return 'Sul banco: misura la distanza degli elettrodi delle candele nuove con lo spessimetro.';
  const c = s.cilindri.find((x) => x.candela !== 'nuova-serrata' || x.cavoSopra !== x.n);
  if (!c) return 'Tutte le candele sono montate: avvia il motore e ascolta.';
  const inMano = s.cavi.find((x) => x.posizione === 'in-mano');
  if (c.candela === 'vecchia' && c.cavoSopra !== null) return `Cilindro ${c.n}: stacca il cavo con le mani, tirando dal cappuccio.`;
  if (c.candela === 'vecchia' && !c.pozzettoPulito) return `Cilindro ${c.n}: pulisci il pozzetto con l'aria compressa.`;
  if (c.candela === 'vecchia') return `Cilindro ${c.n}: svita la candela con la bussola per candele.`;
  if (c.candela === 'tolta') return `Cilindro ${c.n}: avvia la candela nuova a mano con il tubetto di gomma.`;
  if (c.candela === 'nuova-a-mano') return `Cilindro ${c.n}: serra con la chiave dinamometrica (${COPPIA_CANDELE} Nm).`;
  if (!inMano) return `Cilindro ${c.n}: prendi con le mani il cavo n° ${c.n} appoggiato.`;
  return `Cilindro ${c.n}: infila il cavo che hai in mano sulla candela.`;
}
