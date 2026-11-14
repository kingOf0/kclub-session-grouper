import type { Level, Participant } from '../types';

/** Form-friendly shape of a participant (age kept as text while editing). */
export interface PersonDraft {
  name: string;
  level: Level;
  gender: string;
  age: string;
}

export const EMPTY_DRAFT: PersonDraft = { name: '', level: 'b1', gender: '', age: '' };

export function draftFromPerson(p: Participant): PersonDraft {
  return { name: p.name, level: p.level, gender: p.gender ?? '', age: p.age?.toString() ?? '' };
}

/** Returns null when the draft is invalid (empty name). */
export function personFromDraft(d: PersonDraft, id: string): Participant | null {
  const name = d.name.trim();
  if (!name) return null;
  const p: Participant = { id, name, level: d.level };
  if (d.gender.trim()) p.gender = d.gender.trim();
  const n = parseInt(d.age, 10);
  if (Number.isFinite(n) && n > 0) p.age = n;
  return p;
}
