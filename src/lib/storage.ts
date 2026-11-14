import type { ColumnMapping, Group, Location, LocationConfig, Moderator, Participant } from '../types';

function safeGet<T>(key: string, def: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : def;
  } catch {
    return def;
  }
}

export interface SessionData {
  csvParticipants: Participant[];
  markedModeratorIds: string[];
  extraModerators: Moderator[];
  locationConfigs: LocationConfig[];
  groups: Group[];
  unassigned: string[];
  step: 0 | 1 | 2;
  planGenerated: boolean;
  planInputsKey?: string | null;
}

export interface SavedCsvMapping {
  headers: string[];
  hasHeader: boolean;
  mapping: ColumnMapping;
}

export const storage = {
  getModerators: (): Moderator[] => safeGet('sg:moderators', []),
  setModerators: (v: Moderator[]): void =>
    localStorage.setItem('sg:moderators', JSON.stringify(v)),
  getLocations: (): Location[] => safeGet('sg:locations', []),
  setLocations: (v: Location[]): void =>
    localStorage.setItem('sg:locations', JSON.stringify(v)),
  getSession: (): SessionData | null => safeGet('sg:session', null),
  setSession: (v: SessionData): void =>
    localStorage.setItem('sg:session', JSON.stringify(v)),
  clearSession: (): void => localStorage.removeItem('sg:session'),
  getCsvMapping: (): SavedCsvMapping | null => safeGet('sg:csvMapping', null),
  setCsvMapping: (v: SavedCsvMapping): void =>
    localStorage.setItem('sg:csvMapping', JSON.stringify(v)),
};
