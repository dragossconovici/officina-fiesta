// Script una tantum: componenti, schema e stato di ogni sistema.
import { readFileSync, writeFileSync } from 'node:fs';
const S = {
  motore: { componenti: ['testata-valvole', 'cinghia-distribuzione', 'olio-motore', 'filtro-olio', 'filtro-aria'], svg: 'motore.svg', stato: 'completo' },
  'impianto-gpl': { componenti: ['serbatoio-gpl', 'filtri-gpl', 'riduttore-gpl', 'iniettori-gpl', 'centralina-gpl', 'commutatore-gpl'], svg: 'impianto-gpl.svg', stato: 'completo' },
  raffreddamento: { componenti: ['radiatore', 'termostato', 'pompa-acqua', 'ventola-radiatore', 'vaschetta-espansione', 'sensore-ect'], svg: 'raffreddamento.svg', stato: 'completo', avvisi: ['liquido-caldo'] },
  'avviamento-ricarica': { componenti: ['batteria', 'motorino-avviamento', 'alternatore', 'cinghia-servizi'], svg: 'avviamento-ricarica.svg', stato: 'completo' },
  'frizione-cambio': { componenti: ['pompa-frizione', 'cilindretto-frizione', 'disco-frizione', 'cambio-ib5'], svg: 'frizione-cambio.svg', stato: 'completo', avvisi: ['auto-sollevata'] },
  freni: { componenti: ['pompa-freni', 'pinza-anteriore', 'pastiglie', 'disco-anteriore', 'freni-posteriori'], svg: 'freni.svg', stato: 'completo', avvisi: ['impianto-frenante', 'auto-sollevata'] },
  'sospensioni-sterzo': { componenti: ['montante-anteriore', 'supporto-montante', 'biellette', 'barra-stabilizzatrice', 'braccio-inferiore', 'cuscinetto-anteriore', 'sterzo-epas', 'ponte-posteriore', 'ammortizzatore-posteriore', 'mozzo-posteriore'], svg: 'sospensioni-sterzo.svg', stato: 'completo', avvisi: ['auto-sollevata', 'molle-compresse', 'airbag'] },
  scarico: { componenti: ['collettore-scarico', 'sonda-lambda', 'catalizzatore', 'silenziatore'], svg: 'scarico.svg', stato: 'completo' },
};
for (const [id, v] of Object.entries(S)) {
  const file = new URL(`../../content/sistemi/${id}.json`, import.meta.url);
  const s = JSON.parse(readFileSync(file, 'utf8'));
  Object.assign(s, v);
  writeFileSync(file, JSON.stringify(s, null, 2) + '\n');
}
console.log('ok');
