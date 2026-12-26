import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { UserCogIcon, ChevronDownIcon, PlusCircleIcon, Trash2Icon } from 'lucide-react';
import { LevelBadge } from '../LevelBadge';
import { DraggableMember } from './DraggableMember';
import { PersonDetails } from './PersonDetails';
import type { Group, Level, Moderator, Participant } from '../../types';
import { cn } from 'cn';

interface Props {
  group: Group;
  locationName: string;
  /** Levels assigned to this group's location (for mismatch warnings). */
  levels: Level[];
  participants: Participant[];
  moderators: Moderator[];
  allSessionModerators: Moderator[];
  onModeratorChange: (groupId: string, moderatorId: string | null) => void;
  onDelete: (groupId: string) => void;
}

export function GroupCard({
  group,
  locationName,
  levels,
  participants,
  moderators,
  allSessionModerators,
  onModeratorChange,
  onDelete,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: group.id });
  const [modPickerOpen, setModPickerOpen] = useState(false);

  const moderator = group.moderatorId
    ? allSessionModerators.find(m => m.id === group.moderatorId)
    : null;

  const members = group.memberIds
    .map(id => participants.find(p => p.id === id))
    .filter(Boolean) as Participant[];

  // Moderators not currently assigned as moderator in any group (available to swap in)
  const usedModIds = new Set(moderators.filter(m => m.id !== group.moderatorId).map(m => m.id));
  const availableMods = allSessionModerators.filter(m => !usedModIds.has(m.id));

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'relative flex min-h-32 flex-col rounded-xl border bg-white transition-all',
        isOver ? 'border-blue-400 bg-blue-50 shadow-md' : 'border-gray-200 shadow-sm',
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b border-gray-100 px-4 py-3">
        <div>
          <p className="text-xs font-medium text-gray-500">{locationName}</p>
          <p className="font-semibold text-gray-900">
            Grup {group.number}
            <span className="ml-1.5 text-sm font-normal text-gray-400">
              — {members.length} kişi
            </span>
          </p>
        </div>
        <button
          onClick={() => onDelete(group.id)}
          className="text-gray-300 transition-colors hover:text-red-400"
          title="Delete group"
        >
          <Trash2Icon className="size-3.5" />
        </button>
      </div>

      {/* Moderator */}
      <div className="relative border-b border-gray-100 px-4 py-2">
        <button
          onClick={() => setModPickerOpen(o => !o)}
          className={cn(
            'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors',
            moderator ? 'hover:bg-gray-50' : 'hover:bg-orange-50',
          )}
        >
          <UserCogIcon
            className={cn('size-3.5 shrink-0', moderator ? 'text-blue-500' : 'text-orange-400')}
          />
          {moderator ? (
            <>
              <span className="font-medium text-gray-900">{moderator.name}</span>
              <PersonDetails person={moderator} />
              <LevelBadge level={moderator.level} />
              <span className="ml-auto text-xs text-gray-400">Moderatör</span>
            </>
          ) : (
            <span className="text-orange-500">No moderator assigned</span>
          )}
          <ChevronDownIcon className="ml-auto size-3 text-gray-400" />
        </button>

        {modPickerOpen && (
          <div className="absolute left-0 right-0 top-full z-20 mx-3 mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
            <div className="max-h-48 overflow-y-auto">
              <button
                onClick={() => {
                  onModeratorChange(group.id, null);
                  setModPickerOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-500 hover:bg-gray-50"
              >
                <span className="text-gray-400">✕</span> No moderator
              </button>
              {availableMods.map(m => (
                <button
                  key={m.id}
                  onClick={() => {
                    onModeratorChange(group.id, m.id);
                    setModPickerOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 px-3 py-2 text-sm transition-colors hover:bg-gray-50',
                    m.id === group.moderatorId && 'bg-blue-50',
                  )}
                >
                  <span className="font-medium text-gray-900">{m.name}</span>
                  <PersonDetails person={m} />
                  <LevelBadge level={m.level} />
                  {m.id === group.moderatorId && (
                    <span className="ml-auto text-xs text-blue-600">current</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Members */}
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        {members.map(p => (
          <DraggableMember
            key={p.id}
            participant={p}
            sourceId={group.id}
            levelMismatch={!levels.includes(p.level)}
          />
        ))}
        {members.length === 0 && (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-gray-200 p-4 text-xs text-gray-400">
            Drop members here
          </div>
        )}
      </div>

      {/* Drop highlight overlay */}
      {isOver && (
        <div className="pointer-events-none absolute inset-0 rounded-xl border-2 border-blue-400" />
      )}
    </div>
  );
}

interface UnassignedPoolProps {
  memberIds: string[];
  participants: Participant[];
}

export function UnassignedPool({ memberIds, participants }: UnassignedPoolProps) {
  const { setNodeRef, isOver } = useDroppable({ id: 'unassigned' });

  const members = memberIds
    .map(id => participants.find(p => p.id === id))
    .filter(Boolean) as Participant[];

  if (members.length === 0) return null;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'rounded-xl border-2 border-dashed p-4 transition-all',
        isOver ? 'border-orange-400 bg-orange-50' : 'border-orange-200 bg-orange-50/50',
      )}
    >
      <div className="mb-2 flex items-center gap-2">
        <PlusCircleIcon className="size-4 text-orange-500" />
        <span className="text-sm font-semibold text-orange-700">
          Unassigned ({members.length})
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {members.map(p => (
          <DraggableMember key={p.id} participant={p} sourceId="unassigned" />
        ))}
      </div>
    </div>
  );
}
