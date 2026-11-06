import { useState } from 'react';
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import { RefreshCwIcon, PrinterIcon, PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GroupCard, UnassignedPool } from './GroupCard';
import { MemberCardOverlay } from './DraggableMember';
import { LevelBadge } from '../LevelBadge';
import type { Group, Location, LocationConfig, Moderator, Participant } from '../../types';
import { cn } from 'cn';

interface Props {
  groups: Group[];
  unassigned: string[];
  locationConfigs: LocationConfig[];
  savedLocations: Location[];
  participants: Participant[];
  sessionModerators: Moderator[];
  onGroupsChange: (groups: Group[]) => void;
  onUnassignedChange: (ids: string[]) => void;
  onRegenerate: () => void;
  onPrint: () => void;
}

interface DragData {
  memberId: string;
  sourceId: string;
}

export function PlanView({
  groups,
  unassigned,
  locationConfigs,
  savedLocations,
  participants,
  sessionModerators,
  onGroupsChange,
  onUnassignedChange,
  onRegenerate,
  onPrint,
}: Props) {
  const [activeDragData, setActiveDragData] = useState<DragData | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  function handleDragStart({ active }: DragStartEvent) {
    setActiveDragData(active.data.current as DragData);
  }

  function handleDragEnd({ over }: DragEndEvent) {
    if (!activeDragData || !over) {
      setActiveDragData(null);
      return;
    }

    const { memberId, sourceId } = activeDragData;
    const targetId = over.id as string;

    if (sourceId === targetId) {
      setActiveDragData(null);
      return;
    }

    const newGroups = groups.map(g => {
      if (g.id === sourceId) {
        return { ...g, memberIds: g.memberIds.filter(id => id !== memberId) };
      }
      if (g.id === targetId) {
        return { ...g, memberIds: [...g.memberIds, memberId] };
      }
      return g;
    });

    let newUnassigned = [...unassigned];

    if (sourceId === 'unassigned') {
      newUnassigned = newUnassigned.filter(id => id !== memberId);
    }
    if (targetId === 'unassigned') {
      newUnassigned = [...newUnassigned, memberId];
    }

    onGroupsChange(newGroups);
    onUnassignedChange(newUnassigned);
    setActiveDragData(null);
  }

  function handleModeratorChange(groupId: string, moderatorId: string | null) {
    onGroupsChange(
      groups.map(g => {
        if (g.id === groupId) return { ...g, moderatorId };
        // If this moderator was in another group, remove them
        if (moderatorId && g.moderatorId === moderatorId) return { ...g, moderatorId: null };
        return g;
      }),
    );
  }

  function handleDeleteGroup(groupId: string) {
    const group = groups.find(g => g.id === groupId);
    if (!group) return;
    onUnassignedChange([...unassigned, ...group.memberIds]);
    onGroupsChange(groups.filter(g => g.id !== groupId));
  }

  function handleAddGroup(locationId: string) {
    const locationGroups = groups.filter(g => g.locationId === locationId);
    const maxNum = locationGroups.reduce((max, g) => Math.max(max, g.number), 0);
    onGroupsChange([
      ...groups,
      { id: crypto.randomUUID(), locationId, number: maxNum + 1, moderatorId: null, memberIds: [] },
    ]);
  }

  const activeMember = activeDragData
    ? participants.find(p => p.id === activeDragData.memberId)
    : null;

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="space-y-6">
        {/* Toolbar */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">
            Session Plan
            <span className="ml-2 text-sm font-normal text-gray-500">
              {groups.length} groups · {participants.length - unassigned.length} placed
            </span>
          </h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onRegenerate}>
              <RefreshCwIcon className="size-3.5" />
              Regenerate
            </Button>
            <Button size="sm" onClick={onPrint}>
              <PrinterIcon className="size-3.5" />
              Print
            </Button>
          </div>
        </div>

        {/* Unassigned pool */}
        {unassigned.length > 0 && (
          <UnassignedPool memberIds={unassigned} participants={participants} />
        )}

        {/* Location sections */}
        {locationConfigs.map((config, idx) => {
          const loc = savedLocations.find(l => l.id === config.locationId);
          if (!loc) return null;
          const locationGroups = groups
            .filter(g => g.locationId === config.locationId)
            .sort((a, b) => a.number - b.number);

          return (
            <div key={config.locationId} className="space-y-3">
              <div className="flex items-center justify-between border-l-4 border-blue-500 pl-3">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {idx + 1}. {loc.name.toUpperCase()}
                  </h3>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {config.levels
                      .slice()
                      .sort()
                      .map(l => (
                        <LevelBadge key={l} level={l} />
                      ))}
                  </div>
                  {(() => {
                    const assignedModIds = new Set(locationGroups.map(g => g.moderatorId).filter(Boolean));
                    const unassignedMods = config.moderatorIds
                      .map(id => sessionModerators.find(m => m.id === id))
                      .filter((m): m is Moderator => !!m)
                      .filter(m => !assignedModIds.has(m.id));
                    if (!unassignedMods.length) return null;
                    return (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-gray-400">Unassigned:</span>
                        {unassignedMods.map(m => (
                          <span
                            key={m.id}
                            className="flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700"
                          >
                            {m.name}
                            <LevelBadge level={m.level} />
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleAddGroup(config.locationId)}
                >
                  <PlusIcon className="size-3.5" />
                  Add Group
                </Button>
              </div>

              {locationGroups.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-400">
                  No groups yet — click "Add Group" or regenerate the plan.
                </div>
              ) : (
                <div className={cn('grid gap-3', locationGroups.length > 1 ? 'md:grid-cols-2 lg:grid-cols-3' : 'max-w-sm')}>
                  {locationGroups.map(group => (
                    <GroupCard
                      key={group.id}
                      group={group}
                      locationName={loc.name}
                      participants={participants}
                      moderators={groups
                        .filter(g => g.moderatorId)
                        .map(g => sessionModerators.find(m => m.id === g.moderatorId)!)
                        .filter(Boolean)}
                      allSessionModerators={sessionModerators}
                      onModeratorChange={handleModeratorChange}
                      onDelete={handleDeleteGroup}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeMember ? <MemberCardOverlay participant={activeMember} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
