// Salin kosakata model (ml/artifacts/label_map.json + model_info.json) ke src/data/vocabulary.ts.
// Dipakai tokenizer teks (src/services/textMatch.ts). Jalankan ulang bila model diganti:
//   ML_DIR=../AOL-BackendModel/ml node scripts/sync-vocabulary.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function resolveMlDir() {
  if (process.env.ML_DIR) return resolve(process.env.ML_DIR);
  const candidates = [
    resolve(root, '..', 'AOL-BackendModel', 'ml'),
    resolve(root, '..', 'AOL-AI-Backend-Model-Group3', 'ml'),
    resolve(root, '..', 'AOL-AI-BackendModel-Group3', 'ml'),
    resolve(root, '..', 'Backend + Modeling', 'ml'),
  ];
  return candidates.find((p) => existsSync(join(p, 'artifacts', 'label_map.json'))) ?? candidates[0];
}

const mlDir = resolveMlDir();
const art = resolve(mlDir, 'artifacts');
if (!existsSync(join(art, 'label_map.json'))) {
  console.error(`[sync-vocabulary] Artefak model tidak ditemukan di: ${art}`);
  console.error('  Set env ML_DIR=<path/ke/AOL-BackendModel/ml> lalu jalankan ulang.');
  process.exit(1);
}
const labelMap = JSON.parse(readFileSync(join(art, 'label_map.json'), 'utf8'));
const info = JSON.parse(readFileSync(join(art, 'model_info.json'), 'utf8'));
const version = JSON.parse(readFileSync(join(art, 'version.json'), 'utf8')).version;

const rows = info.known_labels.map((l) => {
  const e = labelMap[String(l)];
  return { phraseId: e.phraseId, text: e.text, aliases: e.aliases ?? [] };
});

const body = `/**
 * Kosakata model (${rows.length} kata), artefak ${version}. JANGAN diedit manual:
 * dibuat oleh scripts/sync-vocabulary.mjs dari ml/artifacts/label_map.json.
 */
export type VocabEntry = { phraseId: string; text: string; aliases: string[] };

export const VOCABULARY: VocabEntry[] = ${JSON.stringify(rows, null, 2)};
`;
writeFileSync(join(root, 'src', 'data', 'vocabulary.ts'), body);
console.log(`ok ${rows.length} kata (${version})`);
