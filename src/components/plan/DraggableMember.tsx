import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { GripVerticalIcon } from 'lucide-react';
import { LevelBadge } from '../LevelBadge';
import type { Participant } from '../../types';
import { cn } from 'cn';

interface Props {
  participant: Participant;
  sourceId: string; // groupId or 'unassigned'
  disabled?: boolean;
}

export function DraggableMember({ participant, sourceId, disabled }: Props) {
  const { setNodeRef, attributes, listeners, transform, isDragging } = useDraggable({
    id: `member::${participant.id}`,
    data: { memberId: participant.id, sourceId },
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        'flex items-center gap-2 rounded-md border border-gray-100 bg-white px-2.5 py-1.5 text-sm shadow-sm',
        isDragging ? 'opacity-40' : 'hover:border-gray-300',
        disabled ? 'cursor-default' : 'cursor-grab active:cursor-grabbing',
      )}
      {...attributes}
      {...listeners}
    >
      {!disabled && <GripVerticalIcon className="size-3.5 shrink-0 text-gray-300" />}
      <span className="flex-1 font-medium text-gray-900">{participant.name}</span>
      <LevelBadge level={participant.level} />
    </div>
  );
}

export function MemberCardOverlay({ participant }: { participant: Participant }) {
  return (
    <div className="flex cursor-grabbing items-center gap-2 rounded-md border border-blue-300 bg-white px-2.5 py-1.5 text-sm shadow-lg">
      <GripVerticalIcon className="size-3.5 shrink-0 text-gray-300" />
      <span className="flex-1 font-medium text-gray-900">{participant.name}</span>
      <LevelBadge level={participant.level} />
    </div>
  );
}
