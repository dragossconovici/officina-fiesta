/** npm run prova:guida — misura le prestazioni della fisica di guida e fa un giro completo. */
import { CAPANNONE, CURVA_PISTA, LARGHEZZA_PISTA, MONDO, cambiaMarcia, partenza, passoGuida, statoGuida, suPista, type ComandiGuida } from '../src/sim3d/guida';

const nessuno: ComandiGuida = { gas: false, freno: false, sinistra: false, destra: false, mano: false };
const dt = 1 / 60;
let ko = 0;
const verifica = (nome: string, valore: number, min: number, max: number, unita: string) => {
  const ok = valore >= min && valore <= max;
  if (!ok) ko++;
  console.log(`${ok ? '✓' : '✗'} ${nome}: ${valore.toFixed(1)} ${unita} (atteso ${min}-${max})`);
};

// rettilineo virtuale su asfalto: si azzera la posizione per non incontrare ostacoli
const dritto = (s: ReturnType<typeof statoGuida>) => { s.x = -10; s.z = -15; s.rotta = 0; s.vl = 0; s.imbardata = 0; };

let s = statoGuida(-10, -15);
s.automatico = true;
for (let i = 0; i < 90; i++) passoGuida(s, nessuno, dt);
let t = 0, t100 = 0;
while (t < 150) {
  passoGuida(s, { ...nessuno, gas: true }, dt);
  dritto(s);
  t += dt;
  if (!t100 && s.v * 3.6 >= 100) t100 = t;
}
verifica('0-100 km/h', t100, 11.8, 14.8, 's');
verifica('Velocità massima', s.v * 3.6, 158, 178, 'km/h');

s = statoGuida(-10, -15);
s.avviamento = 0;
s.v = 100 / 3.6;
s.marcia = 3;
let spazio = 0;
for (let i = 0; i < 1200 && s.v > 0; i++) {
  const prima = s.v;
  passoGuida(s, { ...nessuno, freno: true }, dt);
  dritto(s);
  spazio += ((prima + s.v) / 2) * dt;
}
verifica('Frenata 100-0', spazio, 36, 50, 'm');

s = statoGuida(-10, -15);
s.avviamento = 0;
s.v = 15;
s.marcia = 2;
let ay = 0;
for (let i = 0; i < 360; i++) {
  passoGuida(s, { ...nessuno, gas: s.v < 15, sinistra: true }, dt);
  s.x = -10; s.z = -15;
  ay = Math.max(ay, Math.abs(s.ay));
}
verifica('Accelerazione laterale', ay / 9.81, 0.65, 1.0, 'g');

s = statoGuida(-10, -15);
s.avviamento = 0;
s.v = 10;
s.marcia = 1;
verifica('Scalata fuori giri rifiutata', cambiaMarcia(s, 1) ? 1 : 0, 1, 1, '');
s.v = 40; s.marcia = 3;
verifica('Da 144 km/h in 2a rifiutata', cambiaMarcia(s, -1) ? 1 : 0, 0, 0, '');

// un giro completo guidato solo con i comandi da tastiera
s = partenza();
s.automatico = true;
let tg = 0, scarto = 0;
while (s.giri < 1 && tg < 180) {
  const r = suPista(s.x, s.z);
  scarto = Math.max(scarto, r.distanza);
  const anticipo = Math.max(0.012, Math.min(0.03, s.v / 1200));
  const p = CURVA_PISTA.getPointAt((r.u + anticipo) % 1);
  const lontano = CURVA_PISTA.getPointAt((r.u + 0.05) % 1);
  let e = Math.atan2(p.z - s.z, -(p.x - s.x)) - s.rotta;
  e = Math.atan2(Math.sin(e), Math.cos(e));
  let c2 = Math.atan2(lontano.z - s.z, -(lontano.x - s.x)) - s.rotta;
  c2 = Math.abs(Math.atan2(Math.sin(c2), Math.cos(c2)));
  const vMax = 30 - Math.min(18, c2 * 46);
  passoGuida(s, { gas: s.v < vMax, freno: s.v > vMax + 1.5, sinistra: e > 0.025, destra: e < -0.025, mano: false }, dt);
  tg += dt;
}
verifica('Giro completato', s.giri, 1, 1, '');
verifica('Tempo sul giro', tg, 30, 90, 's');
// fuori dalla pista c'è asfalto, quindi conta solo che l'auto segua il tracciato:
// il pilota di prova taglia la chicane a circa 40 km/h (mira un punto avanti), per questo il limite è una larghezza di pista
verifica('Massima distanza dalla mezzeria', scarto, 0, LARGHEZZA_PISTA, 'm');

// fuori dalla pista ma dentro la recinzione è asfalto: si può andare dritto senza finire sull'erba
{
  let lontano = { x: 0, z: 0, d: 0 };
  for (let x = MONDO.x0 + 10; x < MONDO.x1 - 10; x += 4) for (let z = MONDO.z0 + 10; z < MONDO.z1 - 10; z += 4) {
    const d = suPista(x, z).distanza;
    if (x < -CAPANNONE.mezzaX - 5 && d > lontano.d) lontano = { x, z, d };
  }
  // muso verso il centro del piazzale, per non arrivare alla recinzione
  const q = statoGuida(lontano.x, lontano.z, lontano.x < (MONDO.x0 + MONDO.x1) / 2 ? Math.PI : 0);
  q.avviamento = 0;
  q.automatico = true;
  let erba = 0;
  for (let t = 0; t < 3; t += dt) { passoGuida(q, { gas: true, freno: false, sinistra: false, destra: false, mano: false }, dt); if (q.suErba) erba++; }
  verifica('Distanza dalla pista nel punto di prova', lontano.d, 15, 500, 'm');
  verifica('Fotogrammi su erba lontano dalla pista', erba, 0, 0, '');
  verifica('Velocità dopo 3 s su piazzale', q.v * 3.6, 20, 60, 'km/h');
}

console.log(ko ? `\n✗ ${ko} prove fallite` : '\n✓ Fisica di guida coerente con i dati del veicolo.');
process.exit(ko ? 1 : 0);
