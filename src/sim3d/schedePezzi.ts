/** Che cos'è e che cosa fa ogni elemento dell'auto: compare passando il cursore. */
type P = { tipo: string; id?: string } | null | undefined;

const PER_ID: Record<string, string> = {
  iniettori: 'Spruzzano la benzina nei condotti di aspirazione, un iniettore per cilindro.',
  'coperchio-punterie': 'Chiude la testata e protegge alberi a camme e valvole, tenendo dentro l\'olio.',
  alternatore: 'Trascinato dalla cinghia, produce corrente a motore acceso e ricarica la batteria.',
  'collettore-aspirazione': 'Distribuisce l\'aria ai quattro cilindri.',
  'manicotto-aria': 'Porta l\'aria filtrata al corpo farfallato. Una crepa fa entrare aria non misurata.',
  'centralina-motore': 'Il computer del motore: legge i sensori e comanda iniezione e accensione.',
  'serbatoio-freni': 'Contiene il liquido di freni e frizione. Il livello deve stare tra MIN e MAX.',
  'tappo-lavavetri': 'Da qui si rabbocca il liquido lavavetri.',
  'riduttore-gpl': 'Porta il GPL da liquido a gas e ne abbassa la pressione. Interventi solo da installatore autorizzato.',
  'filtro-gpl': 'Trattiene le impurità del GPL prima degli iniettori del gas. Sostituzione solo da installatore autorizzato.',
  'centralina-batteria': 'Coprimorsetto del polo positivo e fusibili di potenza: proteggono i circuiti principali.',
  paracalore: 'Scherma il collettore di scarico, la parte più calda del vano.',
  'corpo-farfallato': 'Una valvola a comando elettrico che regola quanta aria entra nel motore.',
  'fascetta-cavi': 'Tiene in ordine i cavi candela lungo il loro percorso.',
  'manicotto-liquido': 'Porta il liquido di raffreddamento. A motore caldo scotta ed è in pressione.',
  'serratura-cofano': 'Blocca il cofano. Il gancio di sicurezza lo trattiene se si sgancia in marcia.',
  'traversa-anteriore': 'Struttura che collega i due lati del frontale e regge la serratura del cofano.',
  'ant-s': 'Il lato di guida. Clicca per aprirla o chiuderla, premi F per salire e guidare.',
  'ant-d': 'Clicca per aprirla o chiuderla.',
  'post-s': 'Clicca per aprirla o chiuderla.',
  'post-d': 'Clicca per aprirla o chiuderla.',
  portellone: 'Dà accesso al bagagliaio. Clicca per aprirlo o chiuderlo.',
  'vetro-fisso': 'Piccolo vetro laterale che non si apre.',
  sedile: 'Regge e trattiene gli occupanti insieme alle cinture.',
  'paraurti-ant': 'Assorbe i piccoli urti e copre la traversa anteriore.',
  'paraurti-post': 'Assorbe i piccoli urti al posteriore.',
  parabrezza: 'Vetro stratificato: protegge e contribuisce alla rigidità dell\'abitacolo.',
  fari: 'Anabbaglianti, abbaglianti e indicatori di direzione.',
  fanali: 'Luci di posizione, stop, frecce e retromarcia.',
};

const PER_TIPO: Record<string, string> = {
  cofano: 'Copre il vano motore. Clicca per aprirlo o chiuderlo.',
  cavo: 'Porta l\'alta tensione dalla bobina alla candela.',
  candela: 'Fa scoccare la scintilla che accende la miscela nel cilindro.',
  bobina: 'Trasforma i 12 V della batteria nell\'alta tensione per le candele.',
  batteria: 'Accumula l\'energia per l\'avviamento e alimenta l\'impianto a motore spento.',
  'scatola-filtro': 'Contiene il filtro che pulisce l\'aria diretta al motore.',
  vaschetta: 'Vaso di espansione del liquido di raffreddamento. Non aprirlo a motore caldo.',
  'tappo-olio': 'Da qui si rabbocca l\'olio motore.',
  ruota: 'Cerchio in acciaio con pneumatico: trasmette a terra spinta, frenata e sterzo.',
  sedile: 'Clicca per salire e guidare.',
  'candele-vecchie': 'Le candele tolte dal motore.',
  'candele-nuove': 'Le candele di ricambio.',
};

export function descriviPezzo(p: P): string | null {
  if (!p) return null;
  if (p.id && PER_ID[p.id]) return PER_ID[p.id];
  return PER_TIPO[p.tipo] ?? null;
}
