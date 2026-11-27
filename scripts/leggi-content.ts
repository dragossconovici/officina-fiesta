import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const radice = fileURLToPath(new URL('..', import.meta.url));

/** Legge tutti i JSON in /content come mappa percorso -> dato (stesso formato di import.meta.glob). */
export function leggiContent(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const visita = (dir: string) => {
    for (const nome of readdirSync(dir)) {
      const p = join(dir, nome);
      if (statSync(p).isDirectory()) visita(p);
      else if (nome.endsWith('.json')) {
        const rel = '/' + relative(radice, p).replace(/\\/g, '/');
        try {
          out[rel] = JSON.parse(readFileSync(p, 'utf8'));
        } catch (e) {
          throw new Error(`${rel}: JSON non valido (${(e as Error).message})`);
        }
      }
    }
  };
  visita(join(radice, 'content'));
  return out;
}
