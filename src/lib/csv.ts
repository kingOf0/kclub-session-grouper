import Papa from 'papaparse';
import type { Level, Participant } from '../types';

function normalizeLevel(raw: string): Level | null {
  const l = raw.toLowerCase().trim();
  return ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'].includes(l) ? (l as Level) : null;
}

function makeId(name: string, level: Level): string {
  const key = `${name.toLowerCase().trim()}::${level}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (Math.imul(31, hash) + key.charCodeAt(i)) | 0;
  }
  return `p_${(hash >>> 0).toString(36)}`;
}

type Row = Record<string, string>;

export function parseCSV(text: string): { participants: Participant[]; errors: string[] } {
  const result = Papa.parse<Row>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h: string) => h.toLowerCase().trim().replace(/[\s\-]+/g, '_'),
  });

  const errors: string[] = [];
  const participants: Participant[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < result.data.length; i++) {
    const row = Object.values(result.data[i]);

    const name = row[0]
    const rawLevel = row[1];

    const level = normalizeLevel(rawLevel);

    if (!name) {
      errors.push(`Row ${i + 2}: missing name`);
      continue;
    }
    if (!level) {
      errors.push(`Row ${i + 2}: invalid level "${rawLevel}" for "${name}"`);
      continue;
    }

    const id = makeId(name, level);
    if (seen.has(id)) continue;
    seen.add(id);

    participants.push({ id, name, level });
  }

  return { participants, errors };
}
