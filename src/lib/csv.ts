import Papa from 'papaparse';
import type { ColumnMapping, Level, Participant } from '../types';

export const EMPTY_MAPPING: ColumnMapping = { name: null, level: null, gender: null, age: null };

const MIN_AGE = 5;
const MAX_AGE = 100;

export function normalizeLevel(raw: string | undefined): Level | null {
  const l = (raw ?? '').toLowerCase().trim();
  return ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'].includes(l) ? (l as Level) : null;
}

/** Returns undefined for empty input, null for invalid input. */
export function normalizeAge(raw: string | undefined): number | null | undefined {
  const s = (raw ?? '').trim();
  if (!s) return undefined;
  if (!/^\d+$/.test(s)) return null;
  const n = parseInt(s, 10);
  return n >= MIN_AGE && n <= MAX_AGE ? n : null;
}

export function normalizeGender(raw: string | undefined): string | undefined {
  const s = (raw ?? '').trim();
  return s || undefined;
}

function makeId(name: string, level: Level): string {
  const key = `${name.toLowerCase().trim()}::${level}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (Math.imul(31, hash) + key.charCodeAt(i)) | 0;
  }
  return `p_${(hash >>> 0).toString(36)}`;
}

export interface RawCSV {
  headers: string[];
  rows: string[][];
  /** 1-based line number in the file of rows[0] */
  firstRowLine: number;
}

export function readCSV(text: string, hasHeader: boolean): RawCSV {
  const result = Papa.parse<string[]>(text, { header: false, skipEmptyLines: 'greedy' });
  const all = result.data;
  const columnCount = all.reduce((max, r) => Math.max(max, r.length), 0);

  if (hasHeader && all.length > 0) {
    const headerRow = all[0];
    const headers = Array.from({ length: columnCount }, (_, i) => {
      const h = (headerRow[i] ?? '').trim();
      return h || `Column ${i + 1}`;
    });
    return { headers, rows: all.slice(1), firstRowLine: 2 };
  }

  return {
    headers: Array.from({ length: columnCount }, (_, i) => `Column ${i + 1}`),
    rows: all,
    firstRowLine: 1,
  };
}

function cell(row: string[], index: number | null): string | undefined {
  return index === null ? undefined : row[index]?.trim();
}

export function buildParticipants(
  raw: RawCSV,
  mapping: ColumnMapping,
): { participants: Participant[]; errors: string[] } {
  const errors: string[] = [];
  const participants: Participant[] = [];
  const seen = new Set<string>();

  raw.rows.forEach((row, i) => {
    const line = raw.firstRowLine + i;
    const name = cell(row, mapping.name);
    const rawLevel = cell(row, mapping.level);
    const level = normalizeLevel(rawLevel);

    if (!name) {
      errors.push(`Row ${line}: missing name`);
      return;
    }
    if (!level) {
      errors.push(`Row ${line}: invalid level "${rawLevel ?? ''}" for "${name}"`);
      return;
    }

    const id = makeId(name, level);
    if (seen.has(id)) return;
    seen.add(id);

    const p: Participant = { id, name, level };

    const gender = normalizeGender(cell(row, mapping.gender));
    if (gender) p.gender = gender;

    const rawAge = cell(row, mapping.age);
    const age = normalizeAge(rawAge);
    if (age === null) {
      errors.push(`Row ${line}: invalid age "${rawAge}" for "${name}" (ignored)`);
    } else if (age !== undefined) {
      p.age = age;
    }

    participants.push(p);
  });

  return { participants, errors };
}
