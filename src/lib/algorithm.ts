import type { Group, LocationConfig, Moderator, Participant } from '../types';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface PlanResult {
  groups: Group[];
  unassigned: Participant[];
}

export function generateGroups(
  participants: Participant[],
  moderators: Moderator[],
  locationConfigs: LocationConfig[],
): PlanResult {
  const modIds = new Set(moderators.map(m => m.id));
  const nonMods = participants.filter(p => !modIds.has(p.id));
  const groups: Group[] = [];
  const assignedIds = new Set<string>();

  for (const config of locationConfigs) {
    // Each participant goes to the first location whose level set includes theirs
    const pool = shuffle(
      nonMods.filter(p => {
        const first = locationConfigs.find(c => c.levels.includes(p.level));
        return first?.locationId === config.locationId;
      }),
    );

    pool.forEach(p => assignedIds.add(p.id));

    const mods = shuffle(
      config.moderatorIds
        .map(id => moderators.find(m => m.id === id))
        .filter(Boolean) as Moderator[],
    );

    if (pool.length === 0 && mods.length === 0) continue;

    const groupCount = Math.max(
      mods.length > 0 ? 1 : 0,
      pool.length > 0 ? Math.ceil(pool.length / config.maxGroupSize) : 0,
    );

    if (groupCount === 0) continue;

    const buckets: string[][] = Array.from({ length: groupCount }, () => []);
    pool.forEach((p, i) => buckets[i % groupCount].push(p.id));

    buckets.forEach((memberIds, i) => {
      groups.push({
        id: crypto.randomUUID(),
        locationId: config.locationId,
        number: i + 1,
        moderatorId: mods[i]?.id ?? null,
        memberIds,
      });
    });
  }

  const unassigned = nonMods.filter(p => !assignedIds.has(p.id));

  return { groups, unassigned };
}
