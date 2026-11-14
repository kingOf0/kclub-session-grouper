import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  AlertTriangleIcon,
  MapPinIcon,
  PlusIcon,
  PrinterIcon,
  RefreshCwIcon,
  Undo2Icon,
  UserCogIcon,
  UsersIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GroupCard, UnassignedPool } from './GroupCard';
import { DraggableModerator, MemberCardOverlay, type DragData } from './DraggableMember';
import { LevelBadge } from '../LevelBadge';
import { addGroup, deleteGroup, moveMember, setGroupModerator, type Plan } from '../../lib/plan';
import type { Group, Location, LocationConfig, Moderator, Participant } from '../../types';
import { cn } from 'cn';

interface Props {
  groups: Group[];
  unassigned: string[];
  locationConfigs: LocationConfig[];
  savedLocations: Location[];
  participants: Participant[];
  sessionModerators: Moderator[];
  /** Inputs changed (in steps 1–2) since the plan was generated. */
  stale: boolean;
  canUndo: boolean;
  onPlanChange: (plan: Plan) => void;
  onRegenerate: () => void;
  onUndo: () => void;
  onPrint: () => void;
  onManagePeople: () => void;
  onManageLocations: () => void;
}

export function PlanView({
  groups,
  unassigned,
  locationConfigs,
  savedLocations,
  participants,
  sessionModerators,
  stale,
  canUndo,
  onPlanChange,
  onRegenerate,
  onUndo,
  onPrint,
  onManagePeople,
  onManageLocations,
}: Props) {
  const [activeDrag, setActiveDrag] = useState<DragData | null>(null);
  const plan: Plan = { groups, unassigned };

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function handleDragStart({ active }: DragStartEvent) {
    setActiveDrag(active.data.current as DragData);
  }

  function handleDragEnd({ over }: DragEndEvent) {
    const drag = activeDrag;
    setActiveDrag(null);
    if (!drag || !over) return;
    const targetId = over.id as string;

    if (drag.kind === 'moderator') {
      if (groups.some(g => g.id === targetId)) {
        onPlanChange(setGroupModerator(plan, targetId, drag.moderatorId));
      }
      return;
    }
    if (drag.sourceId !== targetId) {
      onPlanChange(moveMember(plan, drag.memberId, drag.sourceId, targetId));
    }
  }

  const assignedModIds = new Set(groups.map(g => g.moderatorId).filter(Boolean));
  const freeModerators = sessionModerators.filter(m => !assignedModIds.has(m.id));
  const groupModerators = groups
    .map(g => sessionModerators.find(m => m.id === g.moderatorId))
    .filter((m): m is Moderator => !!m);

  const activePerson = activeDrag
    ? activeDrag.kind === 'member'
      ? participants.find(p => p.id === activeDrag.memberId)
      : sessionModerators.find(m => m.id === activeDrag.moderatorId)
    : null;

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="space-y-6">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-gray-900">
            Session Plan
            <span className="ml-2 text-sm font-normal text-gray-500">
              {groups.length} groups · {participants.length - unassigned.length} placed
            </span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={onManagePeople}>
              <UsersIcon className="size-3.5" />
              People
            </Button>
            <Button variant="outline" size="sm" onClick={onManageLocations}>
              <MapPinIcon className="size-3.5" />
              Locations
            </Button>
            <Button variant="outline" size="sm" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
              <Undo2Icon className="size-3.5" />
              Undo
            </Button>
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

        {stale && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            <AlertTriangleIcon className="size-4 shrink-0" />
            <span className="flex-1">
              Participants or locations changed since this plan was generated. The plan was kept;
              regenerate to start fresh (undo is available).
            </span>
            <Button size="sm" variant="outline" onClick={onRegenerate}>
              <RefreshCwIcon className="size-3.5" />
              Regenerate
            </Button>
          </div>
        )}

        {/* Free moderators */}
        {freeModerators.length > 0 && (
          <div className="rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/50 p-4">
            <div className="mb-2 flex items-center gap-2">
              <UserCogIcon className="size-4 text-blue-500" />
              <span className="text-sm font-semibold text-blue-700">
                Free moderators ({freeModerators.length})
              </span>
              <span className="text-xs text-blue-500">Drag onto a group to assign</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {freeModerators.map(m => (
                <DraggableModerator key={m.id} moderator={m} />
              ))}
            </div>
          </div>
        )}

        {/* Unassigned pool */}
        {unassigned.length > 0 && <UnassignedPool memberIds={unassigned} participants={participants} />}

        {locationConfigs.length === 0 && (
          <div className="rounded-xl border border-dashed border-gray-200 p-10 text-center text-sm text-gray-400">
            No locations. Use “Locations” to add one.
          </div>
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
                    {[...config.levels].sort().map(l => (
                      <LevelBadge key={l} level={l} />
                    ))}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPlanChange(addGroup(plan, config.locationId, crypto.randomUUID()))}
                >
                  <PlusIcon className="size-3.5" />
                  Add Group
                </Button>
              </div>

              {locationGroups.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-400">
                  No groups yet — click “Add Group” or regenerate the plan.
                </div>
              ) : (
                <div
                  className={cn(
                    'grid gap-3',
                    locationGroups.length > 1 ? 'md:grid-cols-2 lg:grid-cols-3' : 'max-w-sm',
                  )}
                >
                  {locationGroups.map(group => (
                    <GroupCard
                      key={group.id}
                      group={group}
                      locationName={loc.name}
                      levels={config.levels}
                      participants={participants}
                      moderators={groupModerators}
                      allSessionModerators={sessionModerators}
                      onModeratorChange={(gid, mid) => onPlanChange(setGroupModerator(plan, gid, mid))}
                      onDelete={gid => onPlanChange(deleteGroup(plan, gid))}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <DragOverlay dropAnimation={null}>
        {activePerson ? (
          <MemberCardOverlay participant={activePerson} moderator={activeDrag?.kind === 'moderator'} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
