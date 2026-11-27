/** npm run prova:sim — gioca il lavoro candele nel simulatore: percorso perfetto e percorsi con errori. */
import { punteggio, riduci, statoIniziale, type Attrezzo, type Azione, type StatoSim } from '../src/sim/candele';

const gioca = (azioni: Azione[]) => azioni.reduce<StatoSim>((s, a) => riduci(s, a), statoIniziale());
const att = (attrezzo: Attrezzo): Azione => ({ tipo: 'attrezzo', attrezzo });
const clic = (pezzo: any): Azione => ({ tipo: 'clic', pezzo });

function cilindro(n: number, opz: { pulisci?: boolean; tubetto?: boolean; nm?: number; cavoSu?: number } = {}): Azione[] {
  const a: Azione[] = [att('mani'), clic({ tipo: 'cavo', n })];
  if (opz.pulisci !== false) a.push(att('aria-compressa'), clic({ tipo: 'candela', cilindro: n }));
  a.push(att('bussola-candele'), clic({ tipo: 'candela', cilindro: n }));
  if (opz.tubetto !== false) a.push(att('tubetto-gomma'), clic({ tipo: 'candela', cilindro: n }));
  else a.push(att('bussola-candele'), clic({ tipo: 'candela', cilindro: n }));
  a.push(att('chiave-dinamometrica'), clic({ tipo: 'candela', cilindro: n }), { tipo: 'coppia', cilindro: n, nm: opz.nm ?? 15 });
  a.push(att('mani'), clic({ tipo: 'cavo', n }), clic({ tipo: 'candela', cilindro: opz.cavoSu ?? n }));
  return a;
}
const preparazione: Azione[] = [{ tipo: 'aspetta' }, { tipo: 'chiave' }, att('mani'), clic({ tipo: 'cofano' }), att('spessimetro-candele'), clic({ tipo: 'candele-nuove' }), { tipo: 'distanza', scelta: 'regola' }];

let ko = 0;
function verifica(nome: string, s: StatoSim, atteso: { punti?: number; esito?: string; errori?: string[] }) {
  const p = punteggio(s);
  const ids = s.errori.map((e) => e.id.replace(/-\d+$/, ''));
  const okPunti = atteso.punti === undefined || p === atteso.punti;
  const okEsito = atteso.esito === undefined || s.avviato?.esito === atteso.esito;
  const okErr = !atteso.errori || atteso.errori.every((e) => ids.some((i) => i.startsWith(e)));
  const ok = okPunti && okEsito && okErr;
  if (!ok) ko++;
  console.log(`${ok ? '✓' : '✗'} ${nome}: ${p}/100, esito ${s.avviato?.esito ?? 'non avviato'}, errori [${ids.join(', ')}]`);
}

verifica('Percorso perfetto', gioca([...preparazione, ...[1, 2, 3, 4].flatMap((n) => cilindro(n)), { tipo: 'avvia' }]), { punti: 100, esito: 'perfetto' });
verifica('Motore caldo e chiave nel quadro', gioca([att('mani'), clic({ tipo: 'cofano' }), att('spessimetro-candele'), clic({ tipo: 'candele-nuove' }), { tipo: 'distanza', scelta: 'lascia' }, ...[1, 2, 3, 4].flatMap((n) => cilindro(n)), { tipo: 'avvia' }]), { esito: 'perfetto', errori: ['chiave', 'caldo'] });
verifica('Pozzetto non pulito', gioca([...preparazione, ...cilindro(1, { pulisci: false }), ...[2, 3, 4].flatMap((n) => cilindro(n)), { tipo: 'avvia' }]), { esito: 'problemi', errori: ['sporco'] });
verifica('Candela avviata col cricchetto', gioca([...preparazione, ...cilindro(2, { tubetto: false }), ...[1, 3, 4].flatMap((n) => cilindro(n)), { tipo: 'avvia' }]), { esito: 'problemi', errori: ['storta'] });
verifica('Coppia troppo alta', gioca([...preparazione, ...cilindro(3, { nm: 30 }), ...[1, 2, 4].flatMap((n) => cilindro(n)), { tipo: 'avvia' }]), { esito: 'problemi', errori: ['coppia-alta'] });
// cavi scambiati: stacca 1 e 2, rimettili invertiti
const scambio: Azione[] = [...preparazione, att('mani'), clic({ tipo: 'cavo', n: 1 }), clic({ tipo: 'cavo', n: 2 })];
for (const n of [1, 2]) scambio.push(att('aria-compressa'), clic({ tipo: 'candela', cilindro: n }), att('bussola-candele'), clic({ tipo: 'candela', cilindro: n }), att('tubetto-gomma'), clic({ tipo: 'candela', cilindro: n }), att('chiave-dinamometrica'), clic({ tipo: 'candela', cilindro: n }), { tipo: 'coppia', cilindro: n, nm: 15 });
scambio.push(att('mani'), clic({ tipo: 'cavo', n: 1 }), clic({ tipo: 'candela', cilindro: 2 }), clic({ tipo: 'cavo', n: 2 }), clic({ tipo: 'candela', cilindro: 1 }));
verifica('Cavi scambiati', gioca([...scambio, ...[3, 4].flatMap((n) => cilindro(n)), { tipo: 'avvia' }]), { esito: 'problemi', errori: ['piu-cavi', 'cavi-scambiati'] });
verifica('Avvio con lavoro incompleto', gioca([...preparazione, ...cilindro(1), { tipo: 'avvia' }]), { punti: 100 });
verifica('Martello sulla candela', gioca([...preparazione, att('martello'), clic({ tipo: 'candela', cilindro: 1 })]), { errori: ['attrezzo-martello'] });

console.log(ko ? `\n✗ ${ko} prove fallite` : '\n✓ Tutte le prove del simulatore passate.');
process.exit(ko ? 1 : 0);
