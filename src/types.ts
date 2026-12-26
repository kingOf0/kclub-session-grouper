export type Level = 'a1' | 'a2' | 'b1' | 'b2' | 'c1' | 'c2';

export const LEVELS: Level[] = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

export const LEVEL_DISPLAY: Record<Level, string> = {
  a1: 'A1', a2: 'A2', b1: 'B1', b2: 'B2', c1: 'C1', c2: 'C2',
};

export const LEVEL_COLORS: Record<Level, string> = {
  a1: 'bg-emerald-100 text-emerald-800',
  a2: 'bg-green-100 text-green-800',
  b1: 'bg-blue-100 text-blue-800',
  b2: 'bg-indigo-100 text-indigo-800',
  c1: 'bg-purple-100 text-purple-800',
  c2: 'bg-violet-100 text-violet-800',
};

export interface Participant {
  id: string;
  name: string;
  level: Level;
  gender?: string;
  /** Free text, so ranges like "18-25" are allowed. */
  age?: string;
}

export type CsvField = 'name' | 'level' | 'gender' | 'age';

/** CSV field -> column index (null = not mapped) */
export type ColumnMapping = Record<CsvField, number | null>;

export type Moderator = Participant;

export interface Location {
  id: string;
  name: string;
  mapsUrl?: string;
}

export interface LocationConfig {
  locationId: string;
  levels: Level[];
  moderatorIds: string[];
  maxGroupSize: number;
}

export interface Group {
  id: string;
  locationId: string;
  number: number;
  moderatorId: string | null;
  memberIds: string[];
}
