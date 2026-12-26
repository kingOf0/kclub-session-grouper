import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { AlertTriangleIcon, GripVerticalIcon, UserCogIcon } from 'lucide-react';
import { LevelBadge } from '../LevelBadge';
import { PersonDetails } from './PersonDetails';
import type { Participant } from '../../types';
import { cn } from 'cn';

export type DragData =
  | { kind: 'member'; memberId: string; sourceId: string }
  | { kind: 'moderator'; moderatorId: string };

interface Props {
  participant: Participant;
  sourceId: string; // groupId or 'unassigned'
  disabled?: boolean;
  /** Level not served by the location this member sits in. */
  levelMismatch?: boolean;
}

export function DraggableMember({ participant, sourceId, disabled, levelMismatch }: Props) {
  const data: DragData = { kind: 'member', memberId: participant.id, sourceId };
  const { setNodeRef, attributes, listeners, transform, isDragging } = useDraggable({
    id: `member::${participant.id}`,
    data,
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        'flex items-center gap-2 rounded-md border bg-white px-2.5 py-1.5 text-sm shadow-sm',
        levelMismatch ? 'border-amber-300' : 'border-gray-100',
        isDragging ? 'opacity-40' : 'hover:border-gray-300',
        disabled ? 'cursor-default' : 'cursor-grab active:cursor-grabbing',
      )}
      {...attributes}
      {...listeners}
    >
      {!disabled && <GripVerticalIcon className="size-3.5 shrink-0 text-gray-300" />}
      <span className="flex-1 font-medium text-gray-900">{participant.name}</span>
      {levelMismatch && (
        <span title="Level not assigned to this location">
          <AlertTriangleIcon className="size-3.5 text-amber-500" />
        </span>
      )}
      <PersonDetails person={participant} />
      <LevelBadge level={participant.level} />
    </div>
  );
}

/** A free moderator chip that can be dropped onto a group to take its moderator slot. */
export function DraggableModerator({ moderator }: { moderator: Participant }) {
  const data: DragData = { kind: 'moderator', moderatorId: moderator.id };
  const { setNodeRef, attributes, listeners, transform, isDragging } = useDraggable({
    id: `moderator::${moderator.id}`,
    data,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        'flex cursor-grab items-center gap-1.5 rounded-full border border-blue-200 bg-white px-2.5 py-1 text-sm shadow-sm active:cursor-grabbing',
        isDragging ? 'opacity-40' : 'hover:border-blue-400',
      )}
      {...attributes}
      {...listeners}
    >
      <UserCogIcon className="size-3.5 text-blue-500" />
      <span className="font-medium text-gray-900">{moderator.name}</span>
      <PersonDetails person={moderator} />
      <LevelBadge level={moderator.level} />
    </div>
  );
}

export function MemberCardOverlay({ participant, moderator }: { participant: Participant; moderator?: boolean }) {
  return (
    <div className="flex cursor-grabbing items-center gap-2 rounded-md border border-blue-300 bg-white px-2.5 py-1.5 text-sm shadow-lg">
      {moderator ? (
        <UserCogIcon className="size-3.5 shrink-0 text-blue-500" />
      ) : (
        <GripVerticalIcon className="size-3.5 shrink-0 text-gray-300" />
      )}
      <span className="flex-1 font-medium text-gray-900">{participant.name}</span>
      <PersonDetails person={participant} />
      <LevelBadge level={participant.level} />
    </div>
  );
}
