import { storage } from '../lib/storage';
import {
  addUnassigned,
  planInputsKey,
  removeLocation,
  removePerson,
  type Plan,
} from '../lib/plan';
import type { Group, Level, Location, LocationConfig, Moderator, Participant } from '../types';

export type Step = 0 | 1 | 2;

/** Everything undo can restore. Saved libraries (moderators / locations) are not part of it. */
export interface Snapshot {
  csvParticipants: Participant[];
  markedModeratorIds: string[];
  extraModerators: Moderator[];
  locationConfigs: LocationConfig[];
  groups: Group[];
  unassigned: string[];
  planGenerated: boolean;
  /** Fingerprint of generator inputs at the time the plan was last generated / edited on the plan step. */
  planInputsKey: string | null;
}

export interface AppState extends Snapshot {
  step: Step;
  savedModerators: Moderator[];
  savedLocations: Location[];
  past: Snapshot[];
}

export type Action =
  | { type: 'SET_STEP'; step: Step }
  | { type: 'LOAD_CSV'; participants: Participant[]; autoMarked: string[] }
  | { type: 'ADD_PARTICIPANT'; participant: Participant; asModerator?: boolean }
  | { type: 'UPDATE_PARTICIPANT'; participant: Participant }
  | { type: 'REMOVE_PARTICIPANT'; id: string }
  | { type: 'TOGGLE_MODERATOR'; id: string }
  | { type: 'ADD_EXTRA_MODERATOR'; moderator: Moderator; save?: boolean }
  | { type: 'ADD_LOCATION'; location: Location; levels?: Level[]; maxGroupSize?: number }
  | { type: 'UPDATE_LOCATION_CONFIG'; config: LocationConfig }
  | { type: 'REMOVE_LOCATION'; locationId: string }
  | { type: 'UPDATE_SAVED_LOCATION'; location: Location }
  | { type: 'DELETE_SAVED_LOCATION'; id: string }
  | { type: 'SET_PLAN'; plan: Plan; generated?: boolean }
  | { type: 'CLEAR_ALL' }
  | { type: 'UNDO' };

const HISTORY_LIMIT = 50;

/** Actions that change the session and can be undone. */
const UNDOABLE = new Set<Action['type']>([
  'LOAD_CSV',
  'ADD_PARTICIPANT',
  'UPDATE_PARTICIPANT',
  'REMOVE_PARTICIPANT',
  'TOGGLE_MODERATOR',
  'ADD_EXTRA_MODERATOR',
  'ADD_LOCATION',
  'UPDATE_LOCATION_CONFIG',
  'REMOVE_LOCATION',
  'SET_PLAN',
  'CLEAR_ALL',
]);

const EMPTY_SNAPSHOT: Snapshot = {
  csvParticipants: [],
  markedModeratorIds: [],
  extraModerators: [],
  locationConfigs: [],
  groups: [],
  unassigned: [],
  planGenerated: false,
  planInputsKey: null,
};

// ─── Derived data ────────────────────────────────────────────────────────────

export function selectSessionModerators(s: Snapshot): Moderator[] {
  const marked = new Set(s.markedModeratorIds);
  const fromCsv = s.csvParticipants.filter(p => marked.has(p.id));
  const fromCsvIds = new Set(fromCsv.map(m => m.id));
  return [...fromCsv, ...s.extraModerators.filter(m => !fromCsvIds.has(m.id))];
}

export function selectSessionParticipants(s: Snapshot): Participant[] {
  const marked = new Set(s.markedModeratorIds);
  return s.csvParticipants.filter(p => !marked.has(p.id));
}

export function currentInputsKey(s: Snapshot): string {
  return planInputsKey(selectSessionParticipants(s), selectSessionModerators(s), s.locationConfigs);
}

export function isPlanStale(s: Snapshot): boolean {
  return s.planGenerated && s.planInputsKey !== currentInputsKey(s);
}

// ─── Init ────────────────────────────────────────────────────────────────────

export function initState(): AppState {
  const session = storage.getSession();
  const snapshot: Snapshot = { ...EMPTY_SNAPSHOT };
  if (session) {
    snapshot.csvParticipants = session.csvParticipants ?? [];
    snapshot.markedModeratorIds = session.markedModeratorIds ?? [];
    snapshot.extraModerators = session.extraModerators ?? [];
    snapshot.locationConfigs = session.locationConfigs ?? [];
    snapshot.groups = session.groups ?? [];
    snapshot.unassigned = session.unassigned ?? [];
    snapshot.planGenerated = session.planGenerated ?? false;
    // Sessions saved before this field existed: treat the stored plan as up to date.
    snapshot.planInputsKey =
      session.planInputsKey ?? (snapshot.planGenerated ? currentInputsKey(snapshot) : null);
  }
  return {
    ...snapshot,
    step: session?.step ?? 0,
    savedModerators: storage.getModerators(),
    savedLocations: storage.getLocations(),
    past: [],
  };
}

export function toSnapshot(s: Snapshot): Snapshot {
  return {
    csvParticipants: s.csvParticipants,
    markedModeratorIds: s.markedModeratorIds,
    extraModerators: s.extraModerators,
    locationConfigs: s.locationConfigs,
    groups: s.groups,
    unassigned: s.unassigned,
    planGenerated: s.planGenerated,
    planInputsKey: s.planInputsKey,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const sameName = (a: string, b: string) => a.toLowerCase().trim() === b.toLowerCase().trim();

function saveModerator(saved: Moderator[], mod: Moderator): Moderator[] {
  return saved.some(m => sameName(m.name, mod.name)) ? saved : [...saved, mod];
}

function stripModeratorFromConfigs(configs: LocationConfig[], id: string): LocationConfig[] {
  return configs.map(c =>
    c.moderatorIds.includes(id) ? { ...c, moderatorIds: c.moderatorIds.filter(m => m !== id) } : c,
  );
}

/** Apply a plan patch only when a plan exists. */
function patchPlan(s: AppState, fn: (p: Plan) => Plan): Pick<AppState, 'groups' | 'unassigned'> {
  if (!s.planGenerated) return { groups: s.groups, unassigned: s.unassigned };
  return fn({ groups: s.groups, unassigned: s.unassigned });
}

// ─── Reducer ─────────────────────────────────────────────────────────────────

function core(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'SET_STEP':
      return { ...s, step: a.step };

    case 'LOAD_CSV': {
      // New roster: old plan is meaningless, start over.
      const ids = new Set(a.participants.map(p => p.id));
      return {
        ...s,
        csvParticipants: a.participants,
        markedModeratorIds: a.autoMarked,
        extraModerators: [],
        locationConfigs: s.locationConfigs.map(c => ({
          ...c,
          moderatorIds: c.moderatorIds.filter(id => ids.has(id)),
        })),
        groups: [],
        unassigned: [],
        planGenerated: false,
        planInputsKey: null,
      };
    }

    case 'ADD_PARTICIPANT': {
      const p = a.participant;
      if (a.asModerator) {
        return {
          ...s,
          csvParticipants: [...s.csvParticipants, p],
          markedModeratorIds: [...s.markedModeratorIds, p.id],
          savedModerators: saveModerator(s.savedModerators, p),
        };
      }
      return {
        ...s,
        csvParticipants: [...s.csvParticipants, p],
        ...patchPlan(s, plan => addUnassigned(plan, p.id)),
      };
    }

    case 'UPDATE_PARTICIPANT': {
      const p = a.participant;
      // Seat is kept even if the level changed; the plan view flags level mismatches.
      return {
        ...s,
        csvParticipants: s.csvParticipants.map(x => (x.id === p.id ? p : x)),
        extraModerators: s.extraModerators.map(x => (x.id === p.id ? p : x)),
      };
    }

    case 'REMOVE_PARTICIPANT':
      return {
        ...s,
        csvParticipants: s.csvParticipants.filter(x => x.id !== a.id),
        markedModeratorIds: s.markedModeratorIds.filter(x => x !== a.id),
        extraModerators: s.extraModerators.filter(x => x.id !== a.id),
        locationConfigs: stripModeratorFromConfigs(s.locationConfigs, a.id),
        ...patchPlan(s, plan => removePerson(plan, a.id)),
      };

    case 'TOGGLE_MODERATOR': {
      const inCsv = s.csvParticipants.find(p => p.id === a.id);
      const extra = s.extraModerators.find(m => m.id === a.id);

      // Extra (non-CSV) moderator demoted: becomes a regular participant.
      if (!inCsv && extra) {
        return {
          ...s,
          extraModerators: s.extraModerators.filter(m => m.id !== a.id),
          csvParticipants: [...s.csvParticipants, extra],
          locationConfigs: stripModeratorFromConfigs(s.locationConfigs, a.id),
          ...patchPlan(s, plan => addUnassigned(removePerson(plan, a.id), a.id)),
        };
      }
      if (!inCsv) return s;

      if (s.markedModeratorIds.includes(a.id)) {
        return {
          ...s,
          markedModeratorIds: s.markedModeratorIds.filter(x => x !== a.id),
          locationConfigs: stripModeratorFromConfigs(s.locationConfigs, a.id),
          ...patchPlan(s, plan => addUnassigned(removePerson(plan, a.id), a.id)),
        };
      }
      return {
        ...s,
        markedModeratorIds: [...s.markedModeratorIds, a.id],
        savedModerators: saveModerator(s.savedModerators, inCsv),
        ...patchPlan(s, plan => removePerson(plan, a.id)),
      };
    }

    case 'ADD_EXTRA_MODERATOR': {
      const exists =
        s.extraModerators.some(m => m.id === a.moderator.id) ||
        s.csvParticipants.some(p => p.id === a.moderator.id);
      if (exists) return s;
      return {
        ...s,
        extraModerators: [...s.extraModerators, a.moderator],
        savedModerators: a.save ? saveModerator(s.savedModerators, a.moderator) : s.savedModerators,
      };
    }

    case 'ADD_LOCATION': {
      if (s.locationConfigs.some(c => c.locationId === a.location.id)) return s;
      return {
        ...s,
        savedLocations: s.savedLocations.some(l => l.id === a.location.id)
          ? s.savedLocations
          : [...s.savedLocations, a.location],
        locationConfigs: [
          ...s.locationConfigs,
          {
            locationId: a.location.id,
            levels: a.levels ?? [],
            moderatorIds: [],
            maxGroupSize: a.maxGroupSize ?? 5,
          },
        ],
      };
    }

    case 'UPDATE_LOCATION_CONFIG':
      return {
        ...s,
        locationConfigs: s.locationConfigs.map(c =>
          c.locationId === a.config.locationId ? a.config : c,
        ),
      };

    case 'REMOVE_LOCATION':
      return {
        ...s,
        locationConfigs: s.locationConfigs.filter(c => c.locationId !== a.locationId),
        ...patchPlan(s, plan => removeLocation(plan, a.locationId)),
      };

    case 'UPDATE_SAVED_LOCATION':
      return {
        ...s,
        savedLocations: s.savedLocations.map(l => (l.id === a.location.id ? a.location : l)),
      };

    case 'DELETE_SAVED_LOCATION':
      // A location used by the session can't be deleted — its plan section would vanish.
      if (s.locationConfigs.some(c => c.locationId === a.id)) return s;
      return { ...s, savedLocations: s.savedLocations.filter(l => l.id !== a.id) };

    case 'SET_PLAN': {
      const next: AppState = {
        ...s,
        groups: a.plan.groups,
        unassigned: a.plan.unassigned,
        planGenerated: s.planGenerated || !!a.generated,
      };
      return a.generated ? { ...next, planInputsKey: currentInputsKey(next) } : next;
    }

    case 'CLEAR_ALL':
      return { ...s, ...EMPTY_SNAPSHOT, step: 0 };

    case 'UNDO': {
      const prev = s.past[s.past.length - 1];
      if (!prev) return s;
      return { ...s, ...prev, past: s.past.slice(0, -1) };
    }
  }
}

export function reducer(state: AppState, action: Action): AppState {
  let next = core(state, action);
  if (next === state) return state;

  // Edits made while looking at the plan are deliberate: keep the plan "fresh".
  if (next.step === 2 && next.planGenerated && action.type !== 'SET_STEP' && action.type !== 'UNDO') {
    next = { ...next, planInputsKey: currentInputsKey(next) };
  }

  if (UNDOABLE.has(action.type)) {
    next = { ...next, past: [...state.past, toSnapshot(state)].slice(-HISTORY_LIMIT) };
  }
  return next;
}
