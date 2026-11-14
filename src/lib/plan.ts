import type { Group, LocationConfig, Moderator, Participant } from '../types';

/**
 * Pure helpers that patch an existing plan in place of regenerating it,
 * so manual drag-and-drop edits survive roster / location changes.
 */

export interface Plan {
  groups: Group[];
  unassigned: string[];
}

/** Remove a person from every member list, the unassigned pool and any moderator slot. */
export function removePerson(plan: Plan, id: string): Plan {
  return {
    groups: plan.groups.map(g => ({
      ...g,
      memberIds: g.memberIds.filter(m => m !== id),
      moderatorId: g.moderatorId === id ? null : g.moderatorId,
    })),
    unassigned: plan.unassigned.filter(u => u !== id),
  };
}

/** Put a participant into the unassigned pool (no-op if already placed anywhere). */
export function addUnassigned(plan: Plan, id: string): Plan {
  const placed =
    plan.unassigned.includes(id) || plan.groups.some(g => g.memberIds.includes(id));
  return placed ? plan : { ...plan, unassigned: [...plan.unassigned, id] };
}

/** Drop a location's groups; their members go to the unassigned pool, moderators are freed. */
export function removeLocation(plan: Plan, locationId: string): Plan {
  const removed = plan.groups.filter(g => g.locationId === locationId);
  const freed = removed.flatMap(g => g.memberIds);
  return {
    groups: plan.groups.filter(g => g.locationId !== locationId),
    unassigned: [...plan.unassigned, ...freed.filter(id => !plan.unassigned.includes(id))],
  };
}

/** Counts shown before confirming a location removal. */
export function locationImpact(plan: Plan, locationId: string) {
  const groups = plan.groups.filter(g => g.locationId === locationId);
  return {
    groups: groups.length,
    members: groups.reduce((n, g) => n + g.memberIds.length, 0),
    moderators: groups.filter(g => g.moderatorId).length,
  };
}

/** Assign a moderator to a group, clearing them from any other group's slot. */
export function setGroupModerator(plan: Plan, groupId: string, moderatorId: string | null): Plan {
  return {
    ...plan,
    groups: plan.groups.map(g => {
      if (g.id === groupId) return { ...g, moderatorId };
      if (moderatorId && g.moderatorId === moderatorId) return { ...g, moderatorId: null };
      return g;
    }),
  };
}

/** Move a member between groups / the unassigned pool ('unassigned' is the pool id). */
export function moveMember(plan: Plan, memberId: string, sourceId: string, targetId: string): Plan {
  if (sourceId === targetId) return plan;
  return {
    groups: plan.groups.map(g => {
      if (g.id === sourceId) return { ...g, memberIds: g.memberIds.filter(id => id !== memberId) };
      if (g.id === targetId) return { ...g, memberIds: [...g.memberIds, memberId] };
      return g;
    }),
    unassigned:
      targetId === 'unassigned'
        ? [...plan.unassigned.filter(id => id !== memberId), memberId]
        : sourceId === 'unassigned'
          ? plan.unassigned.filter(id => id !== memberId)
          : plan.unassigned,
  };
}

export function deleteGroup(plan: Plan, groupId: string): Plan {
  const group = plan.groups.find(g => g.id === groupId);
  if (!group) return plan;
  return {
    groups: plan.groups.filter(g => g.id !== groupId),
    unassigned: [...plan.unassigned, ...group.memberIds],
  };
}

export function addGroup(plan: Plan, locationId: string, id: string): Plan {
  const maxNum = plan.groups
    .filter(g => g.locationId === locationId)
    .reduce((max, g) => Math.max(max, g.number), 0);
  return {
    ...plan,
    groups: [...plan.groups, { id, locationId, number: maxNum + 1, moderatorId: null, memberIds: [] }],
  };
}

/**
 * Fingerprint of everything the generator reads. If it differs from the one
 * stored at generation time, the plan may be out of date.
 */
export function planInputsKey(
  participants: Participant[],
  moderators: Moderator[],
  configs: LocationConfig[],
): string {
  return JSON.stringify([
    participants.map(p => `${p.id}:${p.level}`).sort(),
    moderators.map(m => m.id).sort(),
    configs.map(c => [c.locationId, [...c.levels].sort(), [...c.moderatorIds].sort(), c.maxGroupSize]),
  ]);
}
