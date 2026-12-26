import type { Level, Participant } from '../types';

/** Form-friendly shape of a participant (optional fields as empty strings). */
export interface PersonDraft {
  name: string;
  level: Level;
  gender: string;
  age: string;
}

export const EMPTY_DRAFT: PersonDraft = { name: '', level: 'b1', gender: '', age: '' };

export function draftFromPerson(p: Participant): PersonDraft {
  // String(): sessions saved by older versions hold numeric ages.
  return { name: p.name, level: p.level, gender: p.gender ?? '', age: String(p.age ?? '') };
}

/** "Female · 25" style summary; empty string when neither field is set. */
export function personDetails(p: Participant): string {
  return [p.gender, p.age].filter(Boolean).join(' · ');
}

/** Returns null when the draft is invalid (empty name). */
export function personFromDraft(d: PersonDraft, id: string): Participant | null {
  const name = d.name.trim();
  if (!name) return null;
  const p: Participant = { id, name, level: d.level };
  if (d.gender.trim()) p.gender = d.gender.trim();
  if (d.age.trim()) p.age = d.age.trim();
  return p;
}
